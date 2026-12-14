-- UTix Java Console schema. Target: MySQL 8.0.16+ / InnoDB.
CREATE DATABASE IF NOT EXISTS utix CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE utix;

CREATE TABLE IF NOT EXISTS students (
    id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password_salt CHAR(32) NOT NULL,
    password_hash CHAR(64) NOT NULL,
    password_iterations INT NOT NULL DEFAULT 600000,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_students_email (email),
    CONSTRAINT chk_students_email CHECK (email LIKE '%@chitkara.edu.in'),
    CONSTRAINT chk_students_password_iterations CHECK (password_iterations BETWEEN 100000 AND 2000000)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS organizers (
    id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL,
    organization VARCHAR(160) NOT NULL,
    password_salt CHAR(32) NOT NULL,
    password_hash CHAR(64) NOT NULL,
    password_iterations INT NOT NULL DEFAULT 600000,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_organizers_email (email),
    CONSTRAINT chk_organizers_email CHECK (email LIKE '%@chitkara.edu.in'),
    CONSTRAINT chk_organizers_password_iterations CHECK (password_iterations BETWEEN 100000 AND 2000000)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS events (
    id INT NOT NULL AUTO_INCREMENT,
    event_code VARCHAR(30) NOT NULL,
    title VARCHAR(180) NOT NULL,
    category ENUM('Technical','Cultural','Sports','Workshops') NOT NULL,
    description TEXT NOT NULL,
    event_date DATE NOT NULL,
    event_time VARCHAR(30) NOT NULL,
    venue VARCHAR(180) NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    capacity INT NULL,
    proposal_code VARCHAR(30) NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_events_code (event_code),
    UNIQUE KEY uq_events_proposal (proposal_code),
    KEY ix_events_category_date (category,event_date),
    KEY ix_events_published_date (is_published,event_date),
    CONSTRAINT chk_events_price CHECK (price >= 0),
    CONSTRAINT chk_events_capacity CHECK (capacity IS NULL OR capacity >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS event_feedback (
    id BIGINT NOT NULL AUTO_INCREMENT,
    event_code VARCHAR(30) NOT NULL,
    reviewer_email VARCHAR(254) NOT NULL,
    reviewer_name VARCHAR(120) NOT NULL,
    branch VARCHAR(80) NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    comment VARCHAR(1000) NOT NULL,
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_event_feedback_reviewer (event_code,reviewer_email),
    KEY ix_event_feedback_event_rating (event_code,rating),
    KEY ix_event_feedback_branch (event_code,branch),
    CONSTRAINT fk_event_feedback_event FOREIGN KEY (event_code) REFERENCES events(event_code) ON DELETE CASCADE,
    CONSTRAINT chk_event_feedback_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS event_demo_metrics (
    event_code VARCHAR(30) NOT NULL,
    attendee_count INT UNSIGNED NOT NULL,
    is_demo TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (event_code),
    CONSTRAINT fk_event_demo_metrics_event FOREIGN KEY (event_code) REFERENCES events(event_code) ON DELETE CASCADE,
    CONSTRAINT chk_event_demo_attendees CHECK (attendee_count >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
    id INT NOT NULL AUTO_INCREMENT,
    student_id INT NULL,
    student_email VARCHAR(254) NULL,
    event_id INT NOT NULL,
    ticket_ref VARCHAR(24) NULL,
    price_paid DECIMAL(10,2) NOT NULL,
    status ENUM('ACTIVE','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    active_student_id INT GENERATED ALWAYS AS (CASE WHEN status='ACTIVE' THEN student_id ELSE NULL END) STORED,
    active_student_email VARCHAR(254) GENERATED ALWAYS AS (CASE WHEN status='ACTIVE' THEN student_email ELSE NULL END) STORED,
    booked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cancelled_at TIMESTAMP NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bookings_ticket_ref (ticket_ref),
    UNIQUE KEY uq_bookings_active_student_event (active_student_id,event_id),
    UNIQUE KEY uq_bookings_active_email_event (active_student_email,event_id),
    KEY ix_bookings_event_status (event_id,status),
    CONSTRAINT fk_bookings_student FOREIGN KEY (student_id) REFERENCES students(id),
    CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES events(id),
    CONSTRAINT chk_bookings_price CHECK (price_paid >= 0),
    CONSTRAINT chk_booking_student_identity CHECK (student_id IS NOT NULL OR student_email IS NOT NULL)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS event_proposals (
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

CREATE TABLE IF NOT EXISTS contact_messages (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(40) NULL,
    enquiry_type VARCHAR(80) NOT NULL,
    subject VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_contact_submitted (submitted_at),
    CONSTRAINT chk_contact_email CHECK (email LIKE '%@chitkara.edu.in')
) ENGINE=InnoDB;

-- Sample events copied from UTix public/events.json. These are historic demo
-- records; they are not current event announcements. Capacity was not supplied.
INSERT IGNORE INTO events(event_code,title,category,description,event_date,event_time,venue,price,capacity,is_published) VALUES
('e1','TechX Hackathon 2026','Technical','A 24-hour coding challenge for builders, designers and innovators.','2026-08-22','9:00 AM','Exploretorium',199.00,NULL,1),
('e2','Rhythm Night','Cultural','Music, dance and live performances by Chitkara students.','2026-08-28','6:00 PM','Main Auditorium',149.00,NULL,1),
('e3','Campus Football Cup','Sports','Cheer for campus teams in the inter-department football finals.','2026-09-03','4:00 PM','University Ground',0.00,NULL,1),
('e4','UI/UX Design Sprint','Workshops','Learn research, wireframing and prototyping through a practical sprint.','2026-09-08','11:00 AM','Block C Lab 4',99.00,NULL,1),
('e5','Startup Pitch Arena','Technical','Student founders pitch ideas to mentors and an expert jury.','2026-09-14','2:00 PM','Einstein Hall',49.00,NULL,1),
('e6','Open Mic Evening','Cultural','Poetry, comedy, storytelling and acoustic performances.','2026-09-19','5:30 PM','Square One',79.00,NULL,1),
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

-- Completed campus events included for event-history browsing.
INSERT IGNORE INTO events(event_code,title,category,description,event_date,event_time,venue,price,capacity,is_published) VALUES
('e19','Inter-College Cricket Cup','Sports','Campus teams faced off in a full day of cricket and student cheering.','2026-10-03','3:00 PM','University Ground',0.00,NULL,1),
('e20','Data Visualization Workshop','Workshops','Students practiced turning raw datasets into clear stories and dashboards.','2026-10-10','11:00 AM','Block C Lab 3',49.00,NULL,1),
('e21','Navrang Garba Night','Cultural','A campus celebration with live music, traditional dance and food stalls.','2026-10-17','6:30 PM','Central Plaza',99.00,NULL,1),
('e22','48-Hour App Development Hackathon','Technical','Student teams designed, built and presented useful mobile app prototypes.','2026-10-24','9:00 AM','Innovation Hub',149.00,NULL,1),
('e23','Badminton Doubles Championship','Sports','A fast-paced doubles tournament brought departments together on court.','2026-10-31','10:00 AM','Indoor Sports Complex',0.00,NULL,1),
('e24','Product Design Jam','Workshops','Teams explored user needs and prototyped practical campus solutions.','2026-11-07','10:30 AM','Block C Lab 2',79.00,NULL,1),
('e25','Campus Literary Open Stage','Cultural','Students shared poetry, short stories, spoken word and acoustic sets.','2026-11-14','5:00 PM','Main Auditorium',0.00,NULL,1),
('e26','Cloud Computing Student Summit','Technical','Talks and demos introduced cloud architecture, deployment and security.','2026-11-18','9:30 AM','Einstein Hall',99.00,NULL,1),
('e27','Winter Flavours Food Festival','Cultural','Student clubs served regional favourites and hosted friendly food challenges.','2026-11-21','4:00 PM','Central Plaza',39.00,NULL,1),
('e28','Campus E-Sports Finals','Sports','Finalists competed in a multi-game campus tournament and live audience event.','2026-11-24','2:00 PM','Student Activity Centre',59.00,NULL,1),
('e29','FinTech Careers and Innovation Forum','Workshops','Students explored digital payments, financial technology and career paths.','2026-11-27','1:30 PM','Einstein Hall',0.00,NULL,1),
('e30','Campus Sustainability Action Day','Cultural','Volunteers joined campus clean-up, planting and practical sustainability sessions.','2026-11-30','8:30 AM','University Gardens',0.00,NULL,1);

UPDATE events
SET venue=CASE event_code
    WHEN 'e1' THEN 'Exploretorium (Auditorium)'
    WHEN 'e2' THEN 'Square One Open Area'
    WHEN 'e3' THEN 'Sports Arena'
    WHEN 'e4' THEN 'Faraday Hall (Edison)'
    WHEN 'e5' THEN 'Einstein Hall (Galileo)'
    WHEN 'e6' THEN 'Pulitzer Hall (Picasso)'
    WHEN 'e7' THEN 'Exploretorium (Auditorium)'
    WHEN 'e8' THEN 'Square One Open Area'
    WHEN 'e9' THEN 'Sports Arena'
    WHEN 'e10' THEN 'Warren Buffett Hall (Fleming)'
    WHEN 'e11' THEN 'Sun Hall (Turing)'
    WHEN 'e12' THEN 'Carnegie Hall (Rockefeller)'
    WHEN 'e13' THEN 'Alpha Zone Open Air Theater'
    WHEN 'e14' THEN 'Einstein Hall (Galileo)'
    WHEN 'e15' THEN 'Chitkara Woods Open Air Theater'
    WHEN 'e16' THEN 'Faraday Hall (Edison)'
    WHEN 'e17' THEN 'Beta Zone'
    WHEN 'e18' THEN 'Pierre Hall (Le Corbusier)'
    WHEN 'e19' THEN 'Sports Arena'
    WHEN 'e20' THEN 'Faraday Hall (Edison)'
    WHEN 'e21' THEN 'Square One Open Area'
    WHEN 'e22' THEN 'Exploretorium (Auditorium)'
    WHEN 'e23' THEN 'Sports Arena'
    WHEN 'e24' THEN 'Henry Ford Hall (Martin Luther)'
    WHEN 'e25' THEN 'Pulitzer Hall (Picasso)'
    WHEN 'e26' THEN 'Warren Buffett Hall (Fleming)'
    WHEN 'e27' THEN 'Square One Dining Area (2nd Floor)'
    WHEN 'e28' THEN 'Sun Hall (Turing)'
    WHEN 'e29' THEN 'Einstein Hall (Galileo)'
    WHEN 'e30' THEN 'Omega Zone Open Air Theater'
    WHEN 'proposal-5' THEN 'Exploretorium (Auditorium)'
    WHEN 'proposal-6' THEN 'Carnegie Hall (Rockefeller)'
    WHEN 'web-proposal-1' THEN 'Exploretorium (Auditorium)'
    WHEN 'web-proposal-2' THEN 'Square One Open Area'
    ELSE venue
END
WHERE event_code IN (
    'e1','e2','e3','e4','e5','e6','e7','e8','e9','e10',
    'e11','e12','e13','e14','e15','e16','e17','e18','e19','e20',
    'e21','e22','e23','e24','e25','e26','e27','e28','e29','e30',
    'proposal-5','proposal-6','web-proposal-1','web-proposal-2'
);
