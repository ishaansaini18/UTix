package utix;

import static utix.Main.*;
import static utix.ConsoleUI.*;
import static utix.AccountService.*;
import java.sql.Date;
import java.sql.*;
import java.util.*;

class OrganizerService {
    static void dashboard() throws SQLException {
        heading("ORGANIZER DASHBOARD - YOUR EVENTS AT A GLANCE");
        int total = proposalCount(null), pending = proposalCount(ProposalStatus.PENDING), approved = proposalCount(ProposalStatus.APPROVED), rejected = proposalCount(ProposalStatus.REJECTED);
        System.out.println("Organizer: " + paint(accountName, GREEN) + " | " + accountEmail);
        System.out.printf("  Total proposals : %-6d  Pending review : %-6d%n", total, pending);
        System.out.printf("  Approved        : %-6d  Rejected       : %-6d%n", approved, rejected);
        String sql = "SELECT id,title,category,event_date,event_time,venue,description,status,contact_name,contact_email,submission_source FROM event_proposals WHERE owner_email=? ORDER BY submitted_at DESC LIMIT 50";
        ArrayList<Long> proposalIds = new ArrayList<Long>();
        try (PreparedStatement p = db.prepareStatement(sql)) {
            p.setString(1, accountEmail); try (ResultSet r = p.executeQuery()) {
                int n = 0;
                while (r.next()) {
                    n++; proposalIds.add(r.getLong("id"));
                    ProposalStatus status = ProposalStatus.fromDatabase(r.getString("status"));
                    System.out.printf("%n%d. [%s] %s (%s)%n   %s %s | %s | contact %s, %s%n   %s%n", n, paint(status.label, status.color()), r.getString("title"), r.getString("category"), displayDate(r.getString("event_date")), r.getString("event_time"), r.getString("venue"), r.getString("contact_name"), r.getString("contact_email"), r.getString("description"));
                }
                if (n == 0) warning("No proposals yet. Use Submit event proposal to get started.");
                else if (proposalIds.size() == 50) info("Showing the 50 most recent proposals.");
            }
        }
        if (proposalIds.size() > 0) {
            String choice = ask("Enter a proposal number to remove unless approved, or M for menu");
            if (!"M".equalsIgnoreCase(choice)) {
                int index = number(choice);
                if (index < 1 || index > proposalIds.size()) error("No proposal has that number.");
                else if (confirm("Remove this proposal if it is still pending or rejected?")) {
                    try (PreparedStatement p = db.prepareStatement("DELETE FROM event_proposals WHERE id=? AND owner_email=? AND status IN ('PENDING','REJECTED')")) {
                        p.setLong(1, proposalIds.get(index - 1)); p.setString(2, accountEmail);
                        if (p.executeUpdate() == 1) success("Proposal removed.");
                        else error("Only pending or rejected proposals can be removed. Approved proposals are retained.");
                    }
                }
            }
        }
        info("Proposal status and reviewer notes are stored in the UTix database.");
    }
    static int proposalCount(ProposalStatus status) throws SQLException {
        String sql = status == null ? "SELECT COUNT(*) FROM event_proposals WHERE owner_email=?" : "SELECT COUNT(*) FROM event_proposals WHERE owner_email=? AND status=?";
        try (PreparedStatement p = db.prepareStatement(sql)) {
            p.setString(1, accountEmail); if (status != null) p.setString(2, status.name());
            try (ResultSet r = p.executeQuery()) { r.next(); return r.getInt(1); }
        }
    }
    static void proposal() throws SQLException {
        if (!(currentAccount instanceof ProposalSubmissionRole proposalRole) || !proposalRole.canSubmitProposals()) {
            error("Only an organizer account can submit a proposal."); return;
        }
        heading("SUBMIT EVENT PROPOSAL");
        info("Your proposal will remain pending until a database reviewer approves it.");
        String title = required("Event title");
        String category = chooseCategory();
        String date = dateInput("Event date (DD-MM-YYYY)");
        String time = timeInput("Event time (HH:MM, 24-hour)");
        String venue = required("Venue");
        String contactName = required("Organizer / contact name");
        String contactEmail = universityEmail();
        String description = required("Description");
        boolean oldAuto = db.getAutoCommit();
        try {
            db.setAutoCommit(false);
            String sql = "INSERT INTO event_proposals(owner_email,submission_source,title,category,event_date,event_time,venue,contact_name,contact_email,description,status) VALUES(?,'CONSOLE',?,?,?,?,?,?,?,?,'PENDING')";
            int proposalId;
            try (PreparedStatement p = db.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                p.setString(1, accountEmail); p.setString(2, title); p.setString(3, category); p.setDate(4, Date.valueOf(date));
                p.setString(5, time); p.setString(6, venue); p.setString(7, contactName); p.setString(8, contactEmail); p.setString(9, description);
                p.executeUpdate();
                try (ResultSet r = p.getGeneratedKeys()) {
                    if (!r.next()) throw new SQLException("Proposal reference could not be created.");
                    proposalId = r.getInt(1);
                }
            }
            db.commit();
            success("Proposal #" + proposalId + " was saved as PENDING for database review.");
        } catch (SQLException e) { db.rollback(); throw e; }
        finally { db.setAutoCommit(oldAuto); }
    }
}
