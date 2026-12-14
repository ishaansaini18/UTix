USE utix;

-- Refresh generated review rows and counts for the event showcase.
-- No student accounts or booking records are created by this script.
DELETE FROM event_feedback WHERE is_demo=1;

INSERT INTO event_demo_metrics(event_code,attendee_count,is_demo)
SELECT e.event_code, 76 + MOD(CRC32(e.event_code),425), 1
FROM events e
WHERE e.is_published=1
ON DUPLICATE KEY UPDATE attendee_count=VALUES(attendee_count),is_demo=1;

-- Generate 20 to 30 varied reviews for each completed event only.
INSERT INTO event_feedback(event_code,reviewer_email,reviewer_name,branch,rating,comment,is_demo,created_at)
SELECT e.event_code,
       CONCAT('feedback.',REPLACE(e.event_code,'-','_'),'.',r.n,'@chitkara.edu.in'),
       ELT(1+MOD(CRC32(CONCAT(e.event_code,'name',r.n)),30),
           'Aarav Sharma','Ananya Mehta','Vivaan Gupta','Diya Nair','Aditya Iyer',
           'Isha Kapoor','Arjun Malhotra','Kavya Reddy','Rohan Desai','Meera Joshi',
           'Kabir Bhatia','Saanvi Rao','Ishaan Verma','Anika Patel','Dev Khanna',
           'Tara Menon','Neil Chawla','Aditi Kulkarni','Reyansh Sethi','Myra Das',
           'Kunal Sinha','Priya Nair','Siddharth Bose','Nisha Jain','Yash Thakur',
           'Riya Banerjee','Atharv Mishra','Simran Kaur','Varun Pillai','Pooja Shah'),
       ELT(1+MOD(CRC32(CONCAT(e.event_code,'branch',r.n)),7),
           'CSE','AI & Data Science','IT','ECE','Mechanical','Civil','MBA'),
       3+MOD(CRC32(CONCAT(e.event_code,'rating',r.n)),3),
       ELT(1+MOD(CRC32(CONCAT(e.event_code,'comment',r.n)),30),
           'The event was well organized and easy to follow.',
           'The speakers explained the ideas clearly and kept us engaged.',
           'I enjoyed meeting students from other departments.',
           'The activities made the session interactive and memorable.',
           'The venue was comfortable and the schedule ran smoothly.',
           'A great opportunity to learn something beyond the classroom.',
           'The student performances brought excellent energy to the evening.',
           'The competition was exciting from the first round to the final.',
           'The mentors gave practical advice that I can use in my projects.',
           'The event had a welcoming atmosphere for first-time participants.',
           'I liked the balance between demonstrations and hands-on activities.',
           'The team managed the registrations and transitions efficiently.',
           'It was inspiring to see the work created by students on campus.',
           'The session was informative and gave me useful new perspectives.',
           'The crowd was enthusiastic and the program stayed on time.',
           'I would attend another event organized in this format.',
           'The examples were relevant and made the main topic easy to understand.',
           'A fun campus experience with plenty of chances to participate.',
           'The event connected students with similar interests across branches.',
           'The workshop activities helped turn the concepts into practice.',
           'The organizers were helpful and the event information was clear.',
           'The performances and sound quality made the evening enjoyable.',
           'The event was a good mix of competition, teamwork, and learning.',
           'I appreciated the friendly support from the student volunteers.',
           'The ideas shared here gave our group a useful starting point.',
           'The event felt inclusive and had something for different skill levels.',
           'The demonstrations were engaging and answered many of my questions.',
           'The venue setup made it easy to follow every part of the program.',
           'I learned useful tips and enjoyed spending time with the campus community.',
           'A thoughtful event with strong participation from several departments.'),
       1,
       DATE_ADD(e.event_date,INTERVAL 1 DAY)
FROM events e
CROSS JOIN (
    SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
    UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8
    UNION ALL SELECT 9 UNION ALL SELECT 10 UNION ALL SELECT 11 UNION ALL SELECT 12
    UNION ALL SELECT 13 UNION ALL SELECT 14 UNION ALL SELECT 15 UNION ALL SELECT 16
    UNION ALL SELECT 17 UNION ALL SELECT 18 UNION ALL SELECT 19 UNION ALL SELECT 20
    UNION ALL SELECT 21 UNION ALL SELECT 22 UNION ALL SELECT 23 UNION ALL SELECT 24
    UNION ALL SELECT 25 UNION ALL SELECT 26 UNION ALL SELECT 27 UNION ALL SELECT 28
    UNION ALL SELECT 29 UNION ALL SELECT 30
) r
WHERE e.is_published=1
  AND e.event_date<CURRENT_DATE()
  AND r.n <= 20 + MOD(CRC32(e.event_code),11);
