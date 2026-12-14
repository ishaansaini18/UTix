USE utix;

-- Replace non-campus demo venues with documented Chitkara Punjab campus locations.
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
