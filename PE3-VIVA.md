# UTix PE-III: Feature and Viva Guide

## Feature-to-syllabus map

| Project area | Topics shown | Viva importance |
| --- | --- | --- |
| Search and discovery | Search, filters, sorting, debounce, pagination, responsive CSS | High: clear JavaScript and React state work |
| Organizer workflows | Forms, REST calls, CRUD, status states, role-aware routes | High: complete user flow |
| Shared proposal database | Java HTTP server, JDBC, prepared statements, MySQL table design, transactions | High: connects both clients to one persistent workflow |
| API states | Loading, success, empty, errors, retry | High: demonstrates resilient async UI |
| Analytics | Derived data, aggregation, sorting | Medium: demonstrates data processing |

Marks are assigned by the course evaluation rubric, not individually per feature.

## How it works

### Event search

`src/pages/Pages.jsx` applies a 350 ms debounce, filters by title/category/date, sorts the result, and paginates it. `src/styles.css` keeps the search controls in one desktop row and stacks them at narrower widths.

**Viva answer:** “Debouncing waits until typing pauses before running the search. Then I filter and sort the events and render one page at a time. The controls reflow on small screens.”

### Shared organizer proposals

The React Host form calls `POST /api/proposals`; the Java console uses JDBC directly. Both write to the same `event_proposals` table, with `submission_source` identifying `WEB` or `CONSOLE`. The organizer dashboard loads statuses from the API.

**Viva answer:** “The two interfaces use one proposal table, so reviewers do not need to reconcile separate queues. The source column tells us which interface submitted each record.”

### Approval and event publishing

`install_proposal_approval.sql` creates `approve_utix_proposal(id)`. The procedure locks the pending row, marks it approved, and inserts a published event in the same transaction. `GET /api/events` reads published rows from `events`.

**Viva answer:** “Approval and publication are atomic. If publication fails, the transaction rolls back, so the proposal cannot be marked approved without creating the event.”

### REST API

`java-console/src/utix/ApiServer.java` provides event and proposal endpoints. It uses JDBC prepared statements, while the browser never connects directly to MySQL. The website represents loading, success, empty, and error states, with retry actions for failures.

**Viva answer:** “The Java API is the boundary between React and MySQL. It validates input, uses prepared SQL, and returns JSON. This keeps DB credentials out of the browser.”

### Search appearance

The search form uses five desktop columns, keeps the action button aligned, and becomes a two-column or single-column layout on smaller screens. Focus indication helps show which filter is active.

**Viva answer:** “CSS Grid lays out the filters. A breakpoint changes the columns so the search stays readable and usable on mobile.”

## Demonstrate it

1. Start MySQL and run the project’s schema/reset scripts, followed by `install_proposal_approval.sql` once.
2. Start `java-console/run-api.cmd`, then start the React site.
3. Create a fresh organizer account and submit a proposal.
4. Show the proposal in `event_proposals` and note its source and pending status.
5. Approve it with `CALL approve_utix_proposal(<id>);`.
6. Refresh Events and show the published event to a student.

## Data reset and limits

- The one-time update clears existing student/organizer accounts and linked bookings/proposals; the event catalogue and contact messages remain.
- Browser storage is cleared once when the updated site first loads. Re-register accounts after that.
- Tickets remain local browser demo data and use booking references.
- The local API is for this class project and does not authenticate website sessions. Production use needs server-side identity and authorization.
