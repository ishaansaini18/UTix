USE utix;

-- Run once on the existing project database after event_feedback_migration.sql.
ALTER TABLE event_feedback
    ADD COLUMN is_demo TINYINT(1) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS event_demo_metrics (
    event_code VARCHAR(30) NOT NULL,
    attendee_count INT UNSIGNED NOT NULL,
    is_demo TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (event_code),
    CONSTRAINT fk_event_demo_metrics_event FOREIGN KEY (event_code) REFERENCES events(event_code) ON DELETE CASCADE,
    CONSTRAINT chk_event_demo_attendees CHECK (attendee_count >= 0)
) ENGINE=InnoDB;
