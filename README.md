# UTix Campus Events

UTix has a React/Vite website, a Java/MySQL backend, and a Java console client. Website and console event submissions now share one MySQL proposal table and approval flow. The student Events page reads published events from that same database.

## One-time update for the existing database

Run these scripts in MySQL Workbench, in this order:

1. `java-console/database/merge_proposals_reset_accounts.sql`
   - Clears student and organizer accounts, their linked bookings, and all old proposals.
   - Merges the old proposal storage into one `event_proposals` table.
   - Keeps existing events and contact messages, then adds 12 upcoming demo events.
2. `java-console/database/install_proposal_approval.sql`
   - Installs the database procedure used to approve any proposal with one query.

The website also clears old browser-stored accounts, sessions, bookings, and proposals the next time it loads. Everyone will need to create a new student or organizer account. Existing published events remain.

## Completed events and campus venues

For an existing database, run java-console/database/add_completed_events.sql and java-console/database/update_campus_venues.sql in MySQL Workbench, then rerun the feedback showcase seed so the new completed events have ratings and comments. This adds twelve October–November 2026 events. The venues use Chitkara's listed halls and campus areas. The event list has Upcoming, Completed, and All filters; completed cards are desaturated.

The venue names are based on Chitkara's [2025 common venues list](https://infraadmin.chitkara.edu.in/wp-content/uploads/2022/08/Annx-A-Venues-2.pdf) and [campus infrastructure information](https://www.chitkara.edu.in/overview/campus-infrastructure/). The list identifies Sun Hall in Turing; EsCoffier is identified as a block in campus material, not as a hall.

For an existing database, run java-console/database/connect_web_bookings.sql once. Student ticket bookings and cancellations from the website then use the MySQL bookings table; tickets are loaded by the signed-in student's email. Fresh databases already use this schema from utix_schema.sql.

## Public event feedback

For an older UTix database, run these once in MySQL Workbench, in order: java-console/database/event_feedback_migration.sql, java-console/database/event_feedback_showcase_migration.sql, then java-console/database/seed_event_feedback_showcase.sql. The first two add the feedback and metrics tables; the seed creates varied attendee counts for every published event and 20–30 generated reviews only for events whose date has passed. It does not create accounts or booking records. A new database created from utix_schema.sql already has the tables, so run only the seed script.

Select any event card to open details. Signed-in students can submit or update a one-to-five-star rating, department, and public comment only after the event date has passed. Upcoming events show booked ticket counts and can be saved to the Wishlist page. My Tickets reads from MySQL, and canceling a ticket updates its booking row. Organizers can browse every event insight, including a department percentage pie chart, from their dashboard. Branch percentages reflect submitted feedback.

After changing the Java API, stop any existing API process and restart java-console/run-api.cmd so it compiles and serves the new feedback routes.

## Start the website and API

Requirements: Node.js, JDK 21 or newer, MySQL 8.0.16+, and MySQL Connector/J in `java-console/lib`.

1. Set up `java-console/config.local.properties` from `config.example.properties` with your local MySQL connection.
2. Copy `.env.example` to `.env.local` in the project root. These URLs make the site read event data from MySQL.
3. Run `java-console/run-api.cmd` in a terminal and leave it open.
4. In another terminal at the React project root, run:

   ```bash
   npm install
   npm run dev
   ```

5. Create a fresh organizer account and submit a proposal. Both the React website and Java console save submissions as `PENDING` in `event_proposals`.

## Review a proposal

In MySQL Workbench, run the `SELECT` in `java-console/database/proposal_review.sql` to find a pending proposal ID. Approve it with one query:

```sql
CALL approve_utix_proposal(12);
```

Replace `12` with the proposal ID. The procedure changes its status and publishes the event in one transaction. Refresh the site’s Events page to see it. To reject instead, use the one-query rejection example in `proposal_review.sql`.

## What changed

- Search controls now stay aligned on desktop and stack cleanly on smaller screens. Focus and button states are clearer.
- Website and console proposals use `event_proposals`, distinguished by `submission_source` (`WEB` or `CONSOLE`).
- Approved proposals publish an event in MySQL; `GET /api/events` returns published events to students.
- Twelve varied demo events have been added for January–April 2027. The static fallback event list has the same additions.
- Tickets keep their standard booking references.
- Duplicate, unused root-level `src/EventUI.jsx` and `src/Layout.jsx` files have been removed; the active components are under `src/components/`.

## Files and data

```text
src/                         React/Vite application
  components/                Shared navigation and event search/cards
  context/                   Sign-in context and one-time browser data reset
  pages/                     Event pages and organizer dashboard
  store/                     Redux Toolkit event and ticket state
java-console/src/utix/ApiServer.java  REST API to MySQL
java-console/src/utix/OrganizerService.java  Console proposal workflow
java-console/database/       Schema, reset/merge, approval procedure and review query
public/events.json           Static fallback event list
```

Student/organizer demo sign-in and ticket bookings still use browser storage. Proposal records and published website events use MySQL. The API binds to loopback for local project use; a public deployment needs server-side authentication and authorization.
