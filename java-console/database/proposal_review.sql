USE utix;

-- Website and console submissions are in the same queue.
SELECT id,submission_source,owner_email,title,category,event_date,status,submitted_at
FROM event_proposals
WHERE status='PENDING'
ORDER BY submitted_at;

-- Install install_proposal_approval.sql once. Approve any proposal with:
-- CALL approve_utix_proposal(12);
-- Replace 12 with the selected ID. The procedure publishes the event too.

-- Reject a pending proposal with one query:
-- UPDATE event_proposals SET status='REJECTED',
--   reviewed_at=CURRENT_TIMESTAMP,reviewer_note='Reason'
-- WHERE id=12 AND status='PENDING';
