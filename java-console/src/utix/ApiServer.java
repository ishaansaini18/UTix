package utix;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.sql.*;
import java.util.*;

/** Local REST bridge between the React site and the UTix MySQL database. */
public class ApiServer {
    private static String dbUrl = "jdbc:mysql://localhost:3306/utix?useSSL=false&serverTimezone=UTC";
    private static String dbUser;
    private static String dbPassword;

    public static void main(String[] args) throws Exception {
        loadConfig();
        if (dbUser == null || dbPassword == null) throw new IllegalStateException("Set UTIX_DB_USER and UTIX_DB_PASSWORD in config.local.properties.");
        HttpServer server;
        try {
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 8765), 0);
        } catch (BindException alreadyRunning) {
            System.out.println("UTix API could not start because port 8765 is already in use.");
            System.out.println("If UTix is already open, keep using it and close this extra launcher window.");
            System.out.println("Otherwise, close the program using port 8765 and run run-api.cmd again.");
            return;
        }
        server.createContext("/api", ApiServer::handle);
        server.start();
        System.out.println("UTix API listening at http://127.0.0.1:8765/api");
        System.out.println("Keep this terminal open while using the React site.");
    }

    private static void loadConfig() throws IOException {
        Properties properties = new Properties();
        try (Reader reader = new FileReader("config.local.properties")) { properties.load(reader); }
        dbUrl = properties.getProperty("UTIX_DB_URL", dbUrl);
        dbUser = properties.getProperty("UTIX_DB_USER");
        dbPassword = properties.getProperty("UTIX_DB_PASSWORD");
    }

    private static void handle(HttpExchange exchange) throws IOException {
        cors(exchange);
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) { exchange.sendResponseHeaders(204, -1); return; }
        try {
            String path = exchange.getRequestURI().getPath();
            if ("GET".equalsIgnoreCase(exchange.getRequestMethod()) && "/api/events".equals(path)) getEvents(exchange);
            else if ("GET".equalsIgnoreCase(exchange.getRequestMethod()) && "/api/feedback".equals(path)) getFeedback(exchange);
            else if ("POST".equalsIgnoreCase(exchange.getRequestMethod()) && "/api/feedback".equals(path)) saveFeedback(exchange);
            else if ("GET".equalsIgnoreCase(exchange.getRequestMethod()) && "/api/bookings".equals(path)) getBookings(exchange);
            else if ("POST".equalsIgnoreCase(exchange.getRequestMethod()) && "/api/bookings".equals(path)) createBooking(exchange);
            else if ("DELETE".equalsIgnoreCase(exchange.getRequestMethod()) && path.matches("/api/bookings/[0-9]+")) cancelBooking(exchange, Integer.parseInt(path.substring(path.lastIndexOf('/') + 1)));
            else if ("GET".equalsIgnoreCase(exchange.getRequestMethod()) && "/api/proposals".equals(path)) getProposals(exchange);
            else if ("POST".equalsIgnoreCase(exchange.getRequestMethod()) && "/api/proposals".equals(path)) createProposal(exchange);
            else if ("PUT".equalsIgnoreCase(exchange.getRequestMethod()) && path.matches("/api/proposals/[0-9]+")) updateProposal(exchange, Long.parseLong(path.substring(path.lastIndexOf('/') + 1)));
            else if ("DELETE".equalsIgnoreCase(exchange.getRequestMethod()) && path.matches("/api/proposals/[0-9]+")) deleteProposal(exchange, Long.parseLong(path.substring(path.lastIndexOf('/') + 1)));
            else send(exchange, 404, "{\"error\":\"Route not found\"}");
        } catch (IllegalArgumentException e) {
            send(exchange, 400, jsonObject("error", e.getMessage()));
        } catch (SQLException e) {
            if ("23000".equals(e.getSQLState())) send(exchange, 409, "{\"error\":\"You already have an active ticket for this event.\"}");
            else send(exchange, 500, "{\"error\":\"Database request failed. Check the UTix schema and database connection.\"}");
            System.err.println("UTix API database error: " + e.getMessage());
        } catch (Exception e) {
            send(exchange, 500, "{\"error\":\"The request could not be completed.\"}");
            e.printStackTrace();
        }
    }

    private static void getBookings(HttpExchange exchange) throws SQLException, IOException {
        String email = queryValue(exchange.getRequestURI().getRawQuery(), "email").toLowerCase(Locale.ROOT);
        validateEmail(email);
        ArrayList<String> rows = new ArrayList<>();
        String sql = "SELECT b.id,b.ticket_ref,b.student_email,b.price_paid,e.event_code,e.title,e.event_date,e.event_time,e.venue FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.student_email=? AND b.status='ACTIVE' ORDER BY b.booked_at DESC";
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword); PreparedStatement statement = db.prepareStatement(sql)) {
            statement.setString(1, email);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) rows.add("{\"bookingRowId\":" + result.getInt("id") + "," +
                    field("id", result.getString("event_code")) + "," +
                    field("bookingId", result.getString("ticket_ref")) + "," +
                    field("attendeeEmail", result.getString("student_email")) + "," +
                    field("title", result.getString("title")) + "," +
                    field("date", result.getString("event_date")) + "," +
                    field("time", result.getString("event_time")) + "," +
                    field("venue", result.getString("venue")) + "," +
                    "\"price\":" + result.getBigDecimal("price_paid").stripTrailingZeros().toPlainString() + "}");
            }
        }
        send(exchange, 200, "[" + String.join(",", rows) + "]");
    }

    private static void createBooking(HttpExchange exchange) throws SQLException, IOException {
        Map<String, String> values = form(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
        String eventCode = required(values, "eventId");
        String email = required(values, "studentEmail").toLowerCase(Locale.ROOT);
        validateEmail(email);
        boolean oldAutoCommit;
        int bookingId;
        String ticketRef = "UTX" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase(Locale.ROOT);
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword)) {
            oldAutoCommit = db.getAutoCommit();
            db.setAutoCommit(false);
            try {
                int eventId;
                int capacity;
                boolean hasCapacity;
                java.math.BigDecimal price;
                try (PreparedStatement event = db.prepareStatement("SELECT id,price,capacity FROM events WHERE event_code=? AND is_published=1 AND event_date>=CURRENT_DATE() FOR UPDATE")) {
                    event.setString(1, eventCode);
                    try (ResultSet result = event.executeQuery()) {
                        if (!result.next()) throw new IllegalArgumentException("Only published upcoming events can be booked.");
                        eventId = result.getInt("id");
                        price = result.getBigDecimal("price");
                        capacity = result.getInt("capacity");
                        hasCapacity = !result.wasNull();
                    }
                }
                if (hasCapacity) {
                    try (PreparedStatement count = db.prepareStatement("SELECT COUNT(*) FROM bookings WHERE event_id=? AND status='ACTIVE'")) {
                        count.setInt(1, eventId);
                        try (ResultSet result = count.executeQuery()) {
                            result.next();
                            if (result.getInt(1) >= capacity) throw new IllegalArgumentException("This event has reached capacity.");
                        }
                    }
                }
                try (PreparedStatement insert = db.prepareStatement("INSERT INTO bookings(student_id,student_email,event_id,ticket_ref,price_paid,status) VALUES(NULL,?,?,?,?, 'ACTIVE')", Statement.RETURN_GENERATED_KEYS)) {
                    insert.setString(1, email);
                    insert.setInt(2, eventId);
                    insert.setString(3, ticketRef);
                    insert.setBigDecimal(4, price);
                    insert.executeUpdate();
                    try (ResultSet keys = insert.getGeneratedKeys()) {
                        if (!keys.next()) throw new SQLException("Booking could not be saved.");
                        bookingId = keys.getInt(1);
                    }
                }
                db.commit();
            } catch (Exception e) {
                db.rollback();
                if (e instanceof SQLException sqlException) throw sqlException;
                if (e instanceof IllegalArgumentException argumentException) throw argumentException;
                throw new SQLException("Booking could not be saved.", e);
            } finally {
                db.setAutoCommit(oldAutoCommit);
            }
        }
        send(exchange, 201, "{\"bookingRowId\":" + bookingId + "," + field("bookingId", ticketRef) + ",\"message\":\"Ticket saved to MySQL bookings.\"}");
    }

    private static void cancelBooking(HttpExchange exchange, int bookingId) throws SQLException, IOException {
        String email = queryValue(exchange.getRequestURI().getRawQuery(), "email").toLowerCase(Locale.ROOT);
        validateEmail(email);
        String sql = "UPDATE bookings SET status='CANCELLED',cancelled_at=CURRENT_TIMESTAMP WHERE id=? AND student_email=? AND status='ACTIVE'";
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword); PreparedStatement statement = db.prepareStatement(sql)) {
            statement.setInt(1, bookingId);
            statement.setString(2, email);
            if (statement.executeUpdate() != 1) {
                send(exchange, 409, "{\"error\":\"This active ticket could not be found for your account.\"}");
                return;
            }
        }
        send(exchange, 200, "{\"cancelled\":true}");
    }

    private static void getFeedback(HttpExchange exchange) throws SQLException, IOException {
        String eventId = queryValue(exchange.getRequestURI().getRawQuery(), "eventId");
        if (eventId.isBlank()) throw new IllegalArgumentException("An event ID is required.");
        ArrayList<String> rows = new ArrayList<>();
        String sql = "SELECT f.id,f.reviewer_name,f.branch,f.rating,f.comment,f.created_at,f.is_demo FROM event_feedback f JOIN events e ON e.event_code=f.event_code WHERE f.event_code=? AND e.is_published=1 AND e.event_date<CURRENT_DATE() ORDER BY f.created_at DESC";
        long attendeeCount = 0;
        boolean attendeeCountIsDemo = false;
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword); PreparedStatement statement = db.prepareStatement(sql)) {
            try (PreparedStatement bookings = db.prepareStatement("SELECT COUNT(*) FROM bookings b JOIN events e ON e.id=b.event_id WHERE e.event_code=? AND b.status='ACTIVE'")) {
                bookings.setString(1, eventId);
                try (ResultSet count = bookings.executeQuery()) { if (count.next()) attendeeCount = count.getLong(1); }
            }
            statement.setString(1, eventId);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) rows.add("{\"id\":" + result.getLong("id") + "," +
                    field("reviewerName", result.getString("reviewer_name")) + "," +
                    field("branch", result.getString("branch")) + "," +
                    "\"rating\":" + result.getInt("rating") + "," +
                    field("comment", result.getString("comment")) + "," +
                    field("createdAt", result.getTimestamp("created_at").toLocalDateTime().toLocalDate().toString()) + "," +
                    "\"isDemo\":" + result.getBoolean("is_demo") + "}");
            }
            try (PreparedStatement metrics = db.prepareStatement("SELECT attendee_count,is_demo FROM event_demo_metrics WHERE event_code=?")) {
                metrics.setString(1, eventId);
                try (ResultSet result = metrics.executeQuery()) {
                    if (result.next()) {
                        attendeeCount += result.getLong("attendee_count");
                        attendeeCountIsDemo = result.getBoolean("is_demo");
                    }
                }
            }
        }
        send(exchange, 200, "{\"reviews\":[" + String.join(",", rows) + "],\"attendeeCount\":" + attendeeCount + ",\"attendeeCountIsDemo\":" + attendeeCountIsDemo + "}");
    }

    private static void saveFeedback(HttpExchange exchange) throws SQLException, IOException {
        Map<String, String> values = form(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
        String eventId = required(values, "eventId");
        String reviewerName = required(values, "reviewerName");
        String reviewerEmail = required(values, "reviewerEmail").toLowerCase(Locale.ROOT);
        String branch = required(values, "branch");
        String comment = required(values, "comment");
        validateEmail(reviewerEmail);
        if (reviewerName.length() > 120 || branch.length() > 80 || comment.length() > 1000) throw new IllegalArgumentException("Name, branch, or comment is too long.");
        int rating;
        try { rating = Integer.parseInt(required(values, "rating")); }
        catch (NumberFormatException e) { throw new IllegalArgumentException("Choose a rating from 1 to 5 stars."); }
        if (rating < 1 || rating > 5) throw new IllegalArgumentException("Choose a rating from 1 to 5 stars.");
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword)) {
            try (PreparedStatement exists = db.prepareStatement("SELECT 1 FROM events WHERE event_code=? AND is_published=1 AND event_date<CURRENT_DATE()")) {
                exists.setString(1, eventId);
                try (ResultSet result = exists.executeQuery()) { if (!result.next()) throw new IllegalArgumentException("Feedback opens after the event date has passed."); }
            }
            String sql = "INSERT INTO event_feedback(event_code,reviewer_email,reviewer_name,branch,rating,comment) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE reviewer_name=VALUES(reviewer_name),branch=VALUES(branch),rating=VALUES(rating),comment=VALUES(comment),created_at=CURRENT_TIMESTAMP";
            try (PreparedStatement statement = db.prepareStatement(sql)) {
                statement.setString(1, eventId); statement.setString(2, reviewerEmail); statement.setString(3, reviewerName); statement.setString(4, branch); statement.setInt(5, rating); statement.setString(6, comment);
                statement.executeUpdate();
            }
        }
        send(exchange, 201, "{\"saved\":true,\"message\":\"Feedback published.\"}");
    }

    private static void getEvents(HttpExchange exchange) throws SQLException, IOException {
        String sql = "SELECT event_code,title,category,event_date,event_time,venue,price,description FROM events WHERE is_published=1 ORDER BY event_date,event_time";
        ArrayList<String> rows = new ArrayList<>();
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword);
             PreparedStatement statement = db.prepareStatement(sql); ResultSet result = statement.executeQuery()) {
            while (result.next()) rows.add("{" +
                field("id", result.getString("event_code")) + "," +
                field("title", result.getString("title")) + "," +
                field("category", result.getString("category")) + "," +
                field("date", result.getString("event_date")) + "," +
                field("time", result.getString("event_time")) + "," +
                field("venue", result.getString("venue")) + "," +
                "\"price\":" + result.getBigDecimal("price").stripTrailingZeros().toPlainString() + "," +
                field("description", result.getString("description")) + ",\"icon\":\"🎟️\",\"class\":\"\"}");
        }
        send(exchange, 200, "[" + String.join(",", rows) + "]");
    }

    private static void getProposals(HttpExchange exchange) throws SQLException, IOException {
        String email = queryValue(exchange.getRequestURI().getRawQuery(), "email").toLowerCase(Locale.ROOT);
        if (email.isBlank()) throw new IllegalArgumentException("An organizer email is required.");
        ArrayList<String> rows = new ArrayList<>();
        String sql = "SELECT id,owner_email,submission_source,title,category,event_date,event_time,venue,contact_name,description,status,submitted_at,reviewer_note FROM event_proposals WHERE owner_email=? ORDER BY submitted_at DESC";
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword); PreparedStatement statement = db.prepareStatement(sql)) {
            statement.setString(1, email);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) rows.add("{" +
                    "\"id\":" + result.getLong("id") + "," + field("eventId", eventCode(result.getString("submission_source"), result.getLong("id"))) + "," + field("source", result.getString("submission_source")) + "," + field("ownerEmail", result.getString("owner_email")) + "," +
                    field("title", result.getString("title")) + "," + field("category", result.getString("category")) + "," +
                    field("date", result.getString("event_date")) + "," + field("time", result.getString("event_time")) + "," +
                    field("venue", result.getString("venue")) + "," + field("organizer", result.getString("contact_name")) + "," +
                    field("description", result.getString("description")) + "," + field("status", result.getString("status")) + "," +
                    field("submittedAt", result.getString("submitted_at")) + "," + field("reviewerNote", result.getString("reviewer_note")) + "}");
            }
        }
        send(exchange, 200, "[" + String.join(",", rows) + "]");
    }

    private static void createProposal(HttpExchange exchange) throws SQLException, IOException {
        String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        Map<String, String> values = form(body);
        String ownerEmail = required(values, "ownerEmail").toLowerCase(Locale.ROOT);
        if (!ownerEmail.matches("^[^@\\s]+@chitkara\\.edu\\.in$")) throw new IllegalArgumentException("Use a valid @chitkara.edu.in email address.");
        String title = required(values, "title");
        String category = required(values, "category");
        if (!Set.of("Technical", "Cultural", "Sports", "Workshops").contains(category)) throw new IllegalArgumentException("Choose a valid event category.");
        String date = required(values, "date");
        java.sql.Date.valueOf(date);
        String time = required(values, "time");
        String venue = required(values, "venue");
        String contactName = required(values, "organizer");
        String description = required(values, "description");
        String sql = "INSERT INTO event_proposals(owner_email,submission_source,title,category,event_date,event_time,venue,contact_name,contact_email,description,status) VALUES(?,'WEB',?,?,?,?,?,?,?,?,'PENDING')";
        long id;
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword); PreparedStatement statement = db.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setString(1, ownerEmail); statement.setString(2, title); statement.setString(3, category); statement.setDate(4, java.sql.Date.valueOf(date));
            statement.setString(5, time); statement.setString(6, venue); statement.setString(7, contactName); statement.setString(8, ownerEmail); statement.setString(9, description);
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) { if (!keys.next()) throw new SQLException("Could not create proposal."); id = keys.getLong(1); }
        }
        send(exchange, 201, "{\"id\":" + id + ",\"status\":\"PENDING\",\"message\":\"Proposal saved for database review.\"}");
    }

    private static void updateProposal(HttpExchange exchange, long id) throws SQLException, IOException {
        Map<String, String> values = form(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
        String ownerEmail = required(values, "ownerEmail").toLowerCase(Locale.ROOT);
        validateEmail(ownerEmail);
        String title = required(values, "title");
        String category = required(values, "category");
        validateCategory(category);
        String date = required(values, "date");
        java.sql.Date.valueOf(date);
        String sql = "UPDATE event_proposals SET title=?,category=?,event_date=?,event_time=?,venue=?,contact_name=?,description=?,status='PENDING',reviewed_at=NULL,reviewer_note=NULL WHERE id=? AND owner_email=? AND submission_source='WEB' AND status IN ('PENDING','REJECTED')";
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword); PreparedStatement statement = db.prepareStatement(sql)) {
            statement.setString(1, title); statement.setString(2, category); statement.setDate(3, java.sql.Date.valueOf(date));
            statement.setString(4, required(values, "time")); statement.setString(5, required(values, "venue"));
            statement.setString(6, required(values, "organizer")); statement.setString(7, required(values, "description"));
            statement.setLong(8, id); statement.setString(9, ownerEmail);
            if (statement.executeUpdate() != 1) { send(exchange, 409, "{\"error\":\"Only your pending or rejected proposals can be edited.\"}"); return; }
        }
        send(exchange, 200, "{\"id\":" + id + ",\"status\":\"PENDING\"}");
    }

    private static void deleteProposal(HttpExchange exchange, long id) throws SQLException, IOException {
        Map<String, String> values = form(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
        String ownerEmail = required(values, "ownerEmail").toLowerCase(Locale.ROOT);
        validateEmail(ownerEmail);
        try (Connection db = DriverManager.getConnection(dbUrl, dbUser, dbPassword); PreparedStatement statement = db.prepareStatement("DELETE FROM event_proposals WHERE id=? AND owner_email=? AND submission_source='WEB' AND status IN ('PENDING','REJECTED')")) {
            statement.setLong(1, id); statement.setString(2, ownerEmail);
            if (statement.executeUpdate() != 1) { send(exchange, 409, "{\"error\":\"Only your pending or rejected proposals can be removed.\"}"); return; }
        }
        send(exchange, 200, "{\"deleted\":true}");
    }

    private static void validateEmail(String email) {
        if (!email.matches("^[^@\\s]+@chitkara\\.edu\\.in$")) throw new IllegalArgumentException("Use a valid @chitkara.edu.in email address.");
    }
    private static void validateCategory(String category) {
        if (!Set.of("Technical", "Cultural", "Sports", "Workshops").contains(category)) throw new IllegalArgumentException("Choose a valid event category.");
    }

    private static Map<String, String> form(String body) {
        Map<String, String> values = new HashMap<>();
        for (String part : body.split("&")) {
            String[] pair = part.split("=", 2);
            if (pair.length == 2) values.put(URLDecoder.decode(pair[0], StandardCharsets.UTF_8), URLDecoder.decode(pair[1], StandardCharsets.UTF_8));
        }
        return values;
    }
    private static String required(Map<String, String> values, String key) {
        String value = values.getOrDefault(key, "").trim();
        if (value.isEmpty()) throw new IllegalArgumentException("Missing required field: " + key);
        return value;
    }
    private static String queryValue(String query, String name) {
        if (query == null) return "";
        for (String part : query.split("&")) { String[] pair = part.split("=", 2); if (pair.length == 2 && name.equals(pair[0])) return URLDecoder.decode(pair[1], StandardCharsets.UTF_8); }
        return "";
    }
    private static String field(String name, String value) { return quote(name) + ":" + quote(value == null ? "" : value); }
    private static String eventCode(String source, long proposalId) { return ("CONSOLE".equals(source) ? "proposal-" : "web-proposal-") + proposalId; }
    private static String jsonObject(String name, String value) { return "{" + field(name, value) + "}"; }
    private static String quote(String value) {
        StringBuilder escaped = new StringBuilder("\"");
        for (char c : value.toCharArray()) { switch (c) { case '"' -> escaped.append("\\\""); case '\\' -> escaped.append("\\\\"); case '\n' -> escaped.append("\\n"); case '\r' -> escaped.append("\\r"); case '\t' -> escaped.append("\\t"); default -> { if (c < 0x20) escaped.append(String.format("\\u%04x", (int)c)); else escaped.append(c); } } }
        return escaped.append('"').toString();
    }
    private static void cors(HttpExchange exchange) {
        String origin = exchange.getRequestHeaders().getFirst("Origin");
        if (origin != null && origin.matches("^https?://(localhost|127\\.0\\.0\\.1)(:\\d{1,5})?$")) exchange.getResponseHeaders().set("Access-Control-Allow-Origin", origin);
        exchange.getResponseHeaders().set("Vary", "Origin");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Accept");
    }
    private static void send(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream output = exchange.getResponseBody()) { output.write(bytes); }
    }
}
