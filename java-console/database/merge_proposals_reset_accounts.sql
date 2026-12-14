USE utix;

-- This is a one-time reset requested for the demo data. It preserves events
-- and contact messages; it clears accounts, bookings, and all proposals.
START TRANSACTION;
DELETE FROM bookings;
COMMIT;

DROP PROCEDURE IF EXISTS approve_utix_proposal;
DROP TABLE IF EXISTS web_event_proposals;
DROP TABLE IF EXISTS event_proposals;

DELETE FROM organizers;
DELETE FROM students;
ALTER TABLE bookings AUTO_INCREMENT=1;
ALTER TABLE organizers AUTO_INCREMENT=1;
ALTER TABLE students AUTO_INCREMENT=1;

CREATE TABLE event_proposals (
    id BIGINT NOT NULL AUTO_INCREMENT,
    owner_email VARCHAR(254) NOT NULL,
    submission_source ENUM('WEB','CONSOLE') NOT NULL,
    title VARCHAR(180) NOT NULL,
    category ENUM('Technical','Cultural','Sports','Workshops') NOT NULL,
    event_date DATE NOT NULL,
    event_time VARCHAR(30) NOT NULL,
    venue VARCHAR(180) NOT NULL,
    contact_name VARCHAR(120) NOT NULL,
    contact_email VARCHAR(254) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP NULL,
    reviewer_note VARCHAR(500) NULL,
    PRIMARY KEY (id),
    KEY ix_proposals_owner_status (owner_email,status),
    KEY ix_proposals_review_queue (status,submitted_at),
    KEY ix_proposals_source (submission_source,status),
    CONSTRAINT chk_proposals_owner_email CHECK (owner_email LIKE '%@chitkara.edu.in'),
    CONSTRAINT chk_proposals_contact_email CHECK (contact_email LIKE '%@chitkara.edu.in')
) ENGINE=InnoDB;

-- Add upcoming demo events without duplicating rows on a rerun.
INSERT IGNORE INTO events(event_code,title,category,description,event_date,event_time,venue,price,capacity,is_published) VALUES
('e7','AI & Robotics Expo','Technical','Explore student-built robots, AI demos and emerging campus research.','2027-01-18','10:00 AM','Innovation Hub',99.00,NULL,1),
('e8','Winter Carnival','Cultural','An evening of food stalls, music, games and student performances.','2027-01-22','5:00 PM','Central Plaza',199.00,NULL,1),
('e9','Inter-College Basketball League','Sports','Support campus teams through the inter-college finals.','2027-01-29','3:00 PM','Indoor Sports Complex',0.00,NULL,1),
('e10','UX Portfolio Workshop','Workshops','Build a stronger design portfolio with practical feedback from mentors.','2027-02-05','11:00 AM','Block C Lab 4',149.00,NULL,1),
('e11','Cybersecurity Capture the Flag','Technical','Solve security puzzles and compete in a beginner-friendly CTF.','2027-02-12','9:30 AM','Exploretorium',79.00,NULL,1),
('e12','Battle of the Bands','Cultural','Student bands perform original music and campus favourites.','2027-02-20','6:00 PM','Main Auditorium',129.00,NULL,1),
('e13','Campus Fun Run','Sports','A friendly morning run open to students across campus.','2027-03-05','7:00 AM','University Ground',49.00,NULL,1),
('e14','Startup Finance Masterclass','Workshops','Learn budgeting, fundraising and financial planning for early-stage ideas.','2027-03-12','2:00 PM','Einstein Hall',0.00,NULL,1),
('e15','Golden Hour Photography Walk','Cultural','Practice composition and storytelling on a guided campus photo walk.','2027-03-18','4:30 PM','University Gardens',39.00,NULL,1),
('e16','Smart Campus IoT Challenge','Technical','Prototype connected devices that solve everyday campus problems.','2027-03-25','9:00 AM','Innovation Hub',99.00,NULL,1),
('e17','Inter-Department Volleyball Cup','Sports','Cheer for department teams in a one-day volleyball tournament.','2027-04-02','4:00 PM','Outdoor Courts',0.00,NULL,1),
('e18','Design Thinking Bootcamp','Workshops','Turn a real campus problem into a tested idea in a hands-on bootcamp.','2027-04-09','10:00 AM','Block C Lab 2',199.00,NULL,1);

-- Next, run install_proposal_approval.sql once.
