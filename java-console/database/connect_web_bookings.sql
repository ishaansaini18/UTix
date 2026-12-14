USE utix;

-- Run once to let the website use the shared bookings table by student email.
ALTER TABLE bookings MODIFY student_id INT NULL;
ALTER TABLE bookings ADD COLUMN student_email VARCHAR(254) NULL AFTER student_id;
UPDATE bookings b
JOIN students s ON s.id=b.student_id
SET b.student_email=s.email
WHERE b.student_email IS NULL;
ALTER TABLE bookings
    ADD COLUMN active_student_email VARCHAR(254)
        GENERATED ALWAYS AS (CASE WHEN status='ACTIVE' THEN student_email ELSE NULL END) STORED;
ALTER TABLE bookings
    ADD UNIQUE KEY uq_bookings_active_email_event (active_student_email,event_id);
ALTER TABLE bookings
    ADD CONSTRAINT chk_booking_student_identity
    CHECK (student_id IS NOT NULL OR student_email IS NOT NULL);
