USE utix;

-- Run once. Website and console proposals share event_proposals, so approve
-- either kind with one query: CALL approve_utix_proposal(12);
DROP PROCEDURE IF EXISTS approve_utix_proposal;
DELIMITER //
CREATE PROCEDURE approve_utix_proposal(IN p_id BIGINT)
SQL SECURITY INVOKER
BEGIN
    DECLARE v_found BOOLEAN DEFAULT TRUE;
    DECLARE v_source VARCHAR(16);
    DECLARE v_title VARCHAR(180);
    DECLARE v_category VARCHAR(30);
    DECLARE v_description TEXT;
    DECLARE v_date DATE;
    DECLARE v_time VARCHAR(30);
    DECLARE v_venue VARCHAR(180);
    DECLARE v_event_code VARCHAR(30);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_found = FALSE;

    START TRANSACTION;
    SET v_found = TRUE;
    SELECT submission_source,title,category,description,event_date,event_time,venue
    INTO v_source,v_title,v_category,v_description,v_date,v_time,v_venue
    FROM event_proposals WHERE id=p_id AND status='PENDING' FOR UPDATE;
    IF NOT v_found THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No pending proposal has that ID.';
    END IF;

    UPDATE event_proposals SET status='APPROVED',reviewed_at=CURRENT_TIMESTAMP,
        reviewer_note='Approved from MySQL Workbench'
    WHERE id=p_id AND status='PENDING';

    SET v_event_code=IF(v_source='CONSOLE',CONCAT('proposal-',p_id),CONCAT('web-proposal-',p_id));
    INSERT INTO events(event_code,title,category,description,event_date,event_time,
                       venue,price,capacity,proposal_code,is_published)
    VALUES(v_event_code,v_title,v_category,v_description,v_date,v_time,v_venue,
           0.00,NULL,v_event_code,1)
    ON DUPLICATE KEY UPDATE title=VALUES(title),category=VALUES(category),
        description=VALUES(description),event_date=VALUES(event_date),
        event_time=VALUES(event_time),venue=VALUES(venue),is_published=1;

    COMMIT;
    SELECT p_id AS proposal_id,v_source AS submitted_from,
           'APPROVED' AS status,v_event_code AS published_event;
END//
DELIMITER ;
