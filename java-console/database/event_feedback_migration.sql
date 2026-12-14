USE utix;

-- Run once on an existing UTix database to enable public event feedback.
CREATE TABLE IF NOT EXISTS event_feedback (
    id BIGINT NOT NULL AUTO_INCREMENT,
    event_code VARCHAR(30) NOT NULL,
    reviewer_email VARCHAR(254) NOT NULL,
    reviewer_name VARCHAR(120) NOT NULL,
    branch VARCHAR(80) NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    comment VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_event_feedback_reviewer (event_code,reviewer_email),
    KEY ix_event_feedback_event_rating (event_code,rating),
    KEY ix_event_feedback_branch (event_code,branch),
    CONSTRAINT fk_event_feedback_event FOREIGN KEY (event_code) REFERENCES events(event_code) ON DELETE CASCADE,
    CONSTRAINT chk_event_feedback_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;
