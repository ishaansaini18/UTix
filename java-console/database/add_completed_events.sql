USE utix;

-- Adds completed events for browsing without changing existing event rows.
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

UPDATE events SET venue=CASE event_code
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
    ELSE venue
END
WHERE event_code IN ('e19','e20','e21','e22','e23','e24','e25','e26','e27','e28','e29','e30');
