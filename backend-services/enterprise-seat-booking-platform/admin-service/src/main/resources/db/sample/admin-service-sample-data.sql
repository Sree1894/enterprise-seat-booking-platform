-- Admin Service development/demo data for MySQL 8.4.
-- Apply after Flyway migrations V1 and V2. Safe to run repeatedly.
-- UUID_TO_BIN(..., 0) matches the application's BINARY(16) UUID storage.

SET time_zone = '+00:00';
SET @sample_time = TIMESTAMP('2026-07-23 09:00:00.000000');

SET @org_acme       = UUID_TO_BIN('0198a000-0000-7000-8000-000000000001', 0);
SET @loc_chennai    = UUID_TO_BIN('0198a000-0000-7000-8000-000000000010', 0);
SET @loc_bengaluru  = UUID_TO_BIN('0198a000-0000-7000-8000-000000000011', 0);
SET @site_chennai   = UUID_TO_BIN('0198a000-0000-7000-8000-000000000020', 0);
SET @site_coworking = UUID_TO_BIN('0198a000-0000-7000-8000-000000000021', 0);
SET @site_bengaluru = UUID_TO_BIN('0198a000-0000-7000-8000-000000000022', 0);
SET @block_che_a    = UUID_TO_BIN('0198a000-0000-7000-8000-000000000030', 0);
SET @block_che_b    = UUID_TO_BIN('0198a000-0000-7000-8000-000000000031', 0);
SET @block_cowork   = UUID_TO_BIN('0198a000-0000-7000-8000-000000000032', 0);
SET @block_blr_a    = UUID_TO_BIN('0198a000-0000-7000-8000-000000000033', 0);
SET @floor_che_a5   = UUID_TO_BIN('0198a000-0000-7000-8000-000000000040', 0);
SET @floor_che_a6   = UUID_TO_BIN('0198a000-0000-7000-8000-000000000041', 0);
SET @floor_che_b2   = UUID_TO_BIN('0198a000-0000-7000-8000-000000000042', 0);
SET @floor_cowork_4 = UUID_TO_BIN('0198a000-0000-7000-8000-000000000043', 0);
SET @floor_blr_3    = UUID_TO_BIN('0198a000-0000-7000-8000-000000000044', 0);
SET @zone_general   = UUID_TO_BIN('0198a000-0000-7000-8000-000000000050', 0);
SET @zone_odc_a     = UUID_TO_BIN('0198a000-0000-7000-8000-000000000051', 0);
SET @zone_quiet     = UUID_TO_BIN('0198a000-0000-7000-8000-000000000052', 0);
SET @zone_access    = UUID_TO_BIN('0198a000-0000-7000-8000-000000000053', 0);
SET @zone_cowork    = UUID_TO_BIN('0198a000-0000-7000-8000-000000000054', 0);
SET @zone_blr_odc   = UUID_TO_BIN('0198a000-0000-7000-8000-000000000055', 0);
SET @zone_layout_odc01 = UUID_TO_BIN('0198a000-0000-7000-8000-000000000056', 0);
SET @project_citi   = UUID_TO_BIN('0198a000-0000-7000-8000-000000000060', 0);
SET @project_calibo = UUID_TO_BIN('0198a000-0000-7000-8000-000000000061', 0);
SET @allocation_citi_crest = UUID_TO_BIN('0198a000-0000-7000-8000-000000000070', 0);
SET @allocation_calibo_crest = UUID_TO_BIN('0198a000-0000-7000-8000-000000000071', 0);

START TRANSACTION;

INSERT IGNORE INTO seat_admin.organizations
    (id, organization_code, name, default_timezone, status, created_at, updated_at, version)
VALUES
    (@org_acme, 'ACME', 'ACME Technologies', 'Asia/Kolkata', 'ACTIVE', @sample_time, @sample_time, 0);

INSERT IGNORE INTO locations
    (id, organization_id, location_code, name, city, state, country_code, timezone, status, created_at, updated_at, version)
VALUES
    (@loc_chennai, @org_acme, 'CHE', 'Chennai', 'Chennai', 'Tamil Nadu', 'IN', 'Asia/Kolkata', 'ACTIVE', @sample_time, @sample_time, 0),
    (@loc_bengaluru, @org_acme, 'BLR', 'Bengaluru', 'Bengaluru', 'Karnataka', 'IN', 'Asia/Kolkata', 'ACTIVE', @sample_time, @sample_time, 0);

INSERT IGNORE INTO sites
    (id, organization_id, location_id, site_code, name, facility_type, provider_name, timezone,
     valid_from, valid_to, status, created_at, updated_at, version)
VALUES
    (@site_chennai, @org_acme, @loc_chennai, 'CHE-MAIN', 'Chennai Main Office', 'OWNED', NULL,
     'Asia/Kolkata', '2020-01-01', NULL, 'ACTIVE', @sample_time, @sample_time, 0),
    (@site_coworking, @org_acme, @loc_chennai, 'CREST', 'Crest', 'LEASED',
     'Altimetrik India', 'Asia/Kolkata', '2026-07-01', NULL, 'ACTIVE', @sample_time, @sample_time, 0),
    (@site_bengaluru, @org_acme, @loc_bengaluru, 'BLR-MAIN', 'Bengaluru Main Office', 'LEASED', NULL,
     'Asia/Kolkata', '2024-01-01', NULL, 'ACTIVE', @sample_time, @sample_time, 0);

INSERT IGNORE INTO blocks
    (id, site_id, block_code, name, building_name, status, created_at, updated_at, version)
VALUES
    (@block_che_a, @site_chennai, 'A', 'Block A', 'Chennai Technology Centre', 'ACTIVE', @sample_time, @sample_time, 0),
    (@block_che_b, @site_chennai, 'B', 'Block B', 'Chennai Technology Centre', 'ACTIVE', @sample_time, @sample_time, 0),
    (@block_cowork, @site_coworking, 'CREST', 'Crest Block', 'Crest', 'ACTIVE', @sample_time, @sample_time, 0),
    (@block_blr_a, @site_bengaluru, 'A', 'Block A', 'Whitefield Business Park', 'ACTIVE', @sample_time, @sample_time, 0);

INSERT IGNORE INTO floors
    (id, site_id, block_id, floor_code, name, floor_number, map_asset_uri, status, display_order,
     created_at, updated_at, version)
VALUES
    (@floor_che_a5, @site_chennai, @block_che_a, 'F05', '5th Floor', 5, '/maps/che-main-a-f05.svg', 'ACTIVE', 5, @sample_time, @sample_time, 0),
    (@floor_che_a6, @site_chennai, @block_che_a, 'F06', '6th Floor', 6, '/maps/che-main-a-f06.svg', 'ACTIVE', 6, @sample_time, @sample_time, 0),
    (@floor_che_b2, @site_chennai, @block_che_b, 'F02', '2nd Floor', 2, '/maps/che-main-b-f02.svg', 'ACTIVE', 2, @sample_time, @sample_time, 0),
    (@floor_cowork_4, @site_coworking, @block_cowork, 'F04', '4th Floor', 4, '/floor-plans/crest-4th-floor.jpg', 'ACTIVE', 4, @sample_time, @sample_time, 0),
    (@floor_blr_3, @site_bengaluru, @block_blr_a, 'F03', '3rd Floor', 3, '/maps/blr-main-a-f03.svg', 'ACTIVE', 3, @sample_time, @sample_time, 0);

INSERT IGNORE INTO zones
    (id, floor_id, zone_code, name, zone_type, status, created_at, updated_at, version)
VALUES
    (@zone_general, @floor_che_a5, 'GENERAL-A', 'General Work Area', 'GENERAL', 'ACTIVE', @sample_time, @sample_time, 0),
    (@zone_odc_a, @floor_che_a5, 'ODC-A', 'Banking ODC-A', 'ODC', 'ACTIVE', @sample_time, @sample_time, 0),
    (@zone_quiet, @floor_che_a6, 'QUIET-A', 'Quiet Work Area', 'QUIET', 'ACTIVE', @sample_time, @sample_time, 0),
    (@zone_access, @floor_che_b2, 'ACCESS-A', 'Accessible Work Area', 'ACCESSIBLE', 'ACTIVE', @sample_time, @sample_time, 0),
    (@zone_cowork, @floor_cowork_4, 'SHARED-A', 'Shared Workspace Area', 'GENERAL', 'ACTIVE', @sample_time, @sample_time, 0),
    (@zone_blr_odc, @floor_blr_3, 'ODC-BLR-A', 'Payments ODC', 'ODC', 'ACTIVE', @sample_time, @sample_time, 0);

UPDATE zones SET zone_code='ODC-01', name='ODC 01', zone_type='ODC', map_x=20, map_y=12,
    map_width=34, map_height=26, updated_at=@sample_time WHERE id=@zone_cowork;

INSERT INTO zone_layouts
    (id, zone_id, schema_version, coordinate_system, geometry_json, status, created_at, updated_at, version)
VALUES
    (@zone_layout_odc01, @zone_cowork, 1, 'NORMALIZED_100',
     '{"schemaVersion":1,"id":"odc-01","name":"ODC 01","context":{"organization":"ACME Technologies","building":"Crest","floor":"4th Floor"},"boundary":{"type":"polygon","points":[[3,4],[97,4],[97,96],[3,96]]},"entrances":[{"id":"entry-west","edge":"left","position":57},{"id":"entry-east-upper","edge":"right","position":24},{"id":"entry-east-middle","edge":"right","position":38},{"id":"entry-east-lower","edge":"right","position":52}],"features":[{"id":"planter-east","type":"planter","position":[64,6],"size":[4.2,46],"label":"PLANTED DIVIDER"},{"id":"collab-east","type":"collaboration","position":[69,6],"size":[17,46],"label":"ZOOM"}],"pods":[{"id":"pod-a1","label":"A1","position":[6,7.5],"size":[25,41.5],"orientation":"vertical","rows":6,"seatStart":1},{"id":"pod-a2","label":"A2","position":[32,7.5],"size":[25,41.5],"orientation":"vertical","rows":6,"seatStart":13},{"id":"pod-b","label":"B","position":[7,65],"size":[20,27],"orientation":"vertical","rows":4,"seatStart":25},{"id":"pod-c","label":"C","position":[29,65],"size":[20,27],"orientation":"vertical","rows":4,"seatStart":33},{"id":"pod-d","label":"D","position":[51,65],"size":[20,27],"orientation":"vertical","rows":4,"seatStart":41}]}',
     'ACTIVE', @sample_time, @sample_time, 0)
ON DUPLICATE KEY UPDATE schema_version=VALUES(schema_version), coordinate_system=VALUES(coordinate_system),
    geometry_json=VALUES(geometry_json), status='ACTIVE', updated_at=VALUES(updated_at);

INSERT IGNORE INTO seats
    (id, organization_id, site_id, floor_id, zone_id, seat_number, seat_code, qr_identifier,
     seat_type, x_coordinate, y_coordinate, status, bookable, created_at, updated_at, version)
VALUES
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000101',0), @org_acme, @site_chennai, @floor_che_a5, @zone_general, '1',  'CHE-MAIN-A-F05-001', 'QR-CHE-001', 'DESK', 10, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000102',0), @org_acme, @site_chennai, @floor_che_a5, @zone_general, '2',  'CHE-MAIN-A-F05-002', 'QR-CHE-002', 'DESK', 20, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000103',0), @org_acme, @site_chennai, @floor_che_a5, @zone_general, '3',  'CHE-MAIN-A-F05-003', 'QR-CHE-003', 'ACCESSIBLE', 30, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000104',0), @org_acme, @site_chennai, @floor_che_a5, @zone_odc_a,   '21', 'CHE-MAIN-A-F05-021', 'QR-CHE-021', 'DESK', 10, 30, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000105',0), @org_acme, @site_chennai, @floor_che_a5, @zone_odc_a,   '22', 'CHE-MAIN-A-F05-022', 'QR-CHE-022', 'DESK', 20, 30, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000106',0), @org_acme, @site_chennai, @floor_che_a5, @zone_odc_a,   '23', 'CHE-MAIN-A-F05-023', 'QR-CHE-023', 'DESK', 30, 30, 'MAINTENANCE', FALSE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000107',0), @org_acme, @site_chennai, @floor_che_a6, @zone_quiet,   '101','CHE-MAIN-A-F06-101', 'QR-CHE-101', 'DESK', 10, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000108',0), @org_acme, @site_chennai, @floor_che_b2, @zone_access,  '201','CHE-MAIN-B-F02-201', 'QR-CHE-201', 'ACCESSIBLE', 10, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000109',0), @org_acme, @site_coworking, @floor_cowork_4, @zone_cowork, 'C4-01','CREST-F04-001','QR-CREST-001','HOT_DESK', 24, 20, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-00000000010a',0), @org_acme, @site_coworking, @floor_cowork_4, @zone_cowork, 'C4-02','CREST-F04-002','QR-CREST-002','HOT_DESK', 34, 20, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-00000000010b',0), @org_acme, @site_bengaluru, @floor_blr_3, @zone_blr_odc, '1','BLR-MAIN-A-F03-001','QR-BLR-001','DESK', 10, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-00000000010c',0), @org_acme, @site_bengaluru, @floor_blr_3, @zone_blr_odc, '2','BLR-MAIN-A-F03-002','QR-BLR-002','DESK', 20, 10, 'INACTIVE', FALSE, @sample_time, @sample_time, 0);

-- Keep repeat runs aligned with the Crest floor-plan demo.
UPDATE sites SET site_code='CREST', name='Crest', facility_type='LEASED', provider_name='Altimetrik India',
    valid_to=NULL, updated_at=@sample_time WHERE id=@site_coworking;
UPDATE blocks SET block_code='CREST', name='Crest Block', building_name='Crest', updated_at=@sample_time
    WHERE id=@block_cowork;
UPDATE floors SET map_asset_uri='/floor-plans/crest-4th-floor.jpg', updated_at=@sample_time
    WHERE id=@floor_cowork_4;
UPDATE seats SET seat_number='C4-01', seat_code='CREST-F04-001', qr_identifier='QR-CREST-001',
    zone_id=@zone_cowork, x_coordinate=14.75, y_coordinate=14.07, rotation_degrees=90,
    seat_facing='LEFT', pod_code='A1', updated_at=@sample_time
    WHERE id=UUID_TO_BIN('0198a000-0000-7000-8000-000000000109',0);
UPDATE seats SET seat_number='C4-02', seat_code='CREST-F04-002', qr_identifier='QR-CREST-002',
    zone_id=@zone_cowork, x_coordinate=22.25, y_coordinate=14.07, rotation_degrees=270,
    seat_facing='RIGHT', pod_code='A1', updated_at=@sample_time
    WHERE id=UUID_TO_BIN('0198a000-0000-7000-8000-00000000010a',0);

DROP PROCEDURE IF EXISTS seed_odc01_seats;
DELIMITER //
CREATE PROCEDURE seed_odc01_seats()
BEGIN
    DECLARE n INT DEFAULT 3;
    DECLARE row_index INT;
    DECLARE pod VARCHAR(32);
    DECLARE seat_x DOUBLE;
    DECLARE seat_y DOUBLE;
    WHILE n <= 48 DO
        SET pod = CASE WHEN n <= 12 THEN 'A1' WHEN n <= 24 THEN 'A2'
                       WHEN n <= 32 THEN 'B' WHEN n <= 40 THEN 'C' ELSE 'D' END;
        SET row_index = CASE WHEN n <= 12 THEN FLOOR((n-1)/2)
                             WHEN n <= 24 THEN FLOOR((n-13)/2)
                             WHEN n <= 32 THEN FLOOR((n-25)/2)
                             WHEN n <= 40 THEN FLOOR((n-33)/2)
                             ELSE FLOOR((n-41)/2) END;
        SET seat_x = CASE pod
            WHEN 'A1' THEN IF(MOD(n,2)=1,14.75,22.25)
            WHEN 'A2' THEN IF(MOD(n,2)=1,40.75,48.25)
            WHEN 'B' THEN IF(MOD(n,2)=1,14,20)
            WHEN 'C' THEN IF(MOD(n,2)=1,36,42)
            ELSE IF(MOD(n,2)=1,58,64) END;
        SET seat_y = CASE WHEN n <= 24 THEN 11.235 + 5.6717*(row_index+0.5)
                          ELSE 67.43 + 5.535*(row_index+0.5) END;
        INSERT IGNORE INTO seats
            (id, organization_id, site_id, floor_id, zone_id, seat_number, seat_code, qr_identifier,
             seat_type, x_coordinate, y_coordinate, rotation_degrees, seat_facing, pod_code,
             status, bookable, created_at, updated_at, version)
        VALUES
            (UUID_TO_BIN(UUID(),0), @org_acme, @site_coworking, @floor_cowork_4, @zone_cowork,
             CONCAT('C4-',LPAD(n,2,'0')), CONCAT('CREST-F04-',LPAD(n,3,'0')), CONCAT('QR-CREST-',LPAD(n,3,'0')),
             'HOT_DESK', seat_x, seat_y, IF(MOD(n,2)=1,90,270), IF(MOD(n,2)=1,'LEFT','RIGHT'), pod,
             'ACTIVE', TRUE, @sample_time, @sample_time, 0);
        SET n = n + 1;
    END WHILE;
END//
DELIMITER ;
CALL seed_odc01_seats();
DROP PROCEDURE seed_odc01_seats;

INSERT IGNORE INTO projects
    (id, organization_id, project_code, name, cost_center, status, start_date, end_date,
     created_at, updated_at, version)
VALUES
    (@project_citi, @org_acme, 'CITI', 'Citi Banking', 'CC-CITI', 'ACTIVE', '2026-01-01', NULL,
     @sample_time, @sample_time, 0),
    (@project_calibo, @org_acme, 'CALIBO', 'Calibo', 'CC-CALIBO', 'ACTIVE', '2026-01-01', NULL,
     @sample_time, @sample_time, 0);

-- Reuse an administrator-created CITI project when this seed is applied to an existing database.
SET @project_citi = (SELECT id FROM projects WHERE organization_id=@org_acme AND project_code='CITI' LIMIT 1);
SET @project_calibo = (SELECT id FROM projects WHERE organization_id=@org_acme AND project_code='CALIBO' LIMIT 1);

-- CALIBO is intentionally created without a preassigned allocation so an administrator
-- can choose its Zone 2 seats through the Project Allocation page.
DELETE FROM project_allocation_seats WHERE allocation_id=@allocation_calibo_crest;
DELETE FROM project_allocations WHERE id=@allocation_calibo_crest;

INSERT IGNORE INTO project_allocations
    (id, project_id, site_id, allocation_type, total_seats, effective_from, effective_to, status,
     change_reason, created_by, created_at, updated_at, version)
VALUES
    (@allocation_citi_crest, @project_citi, @site_coworking, 'DEDICATED', 24, '2026-01-01', NULL,
     'ACTIVE', 'Crest floor-plan demo allocation', 'system', @sample_time, @sample_time, 0);

UPDATE project_allocations SET total_seats=24, updated_at=@sample_time WHERE id=@allocation_citi_crest;

DELETE FROM project_allocation_seats WHERE allocation_id=@allocation_citi_crest;

INSERT IGNORE INTO project_allocation_seats
    (allocation_id, seat_id, assigned_at, assigned_by, released_at, release_reason)
SELECT @allocation_citi_crest, s.id, @sample_time, 'system', NULL, NULL
FROM seats s WHERE s.zone_id=@zone_cowork ORDER BY s.seat_number LIMIT 24;

INSERT IGNORE INTO admin_jobs
    (id, job_type, status, requested_by, payload, result_json, error_message,
     created_at, started_at, completed_at, version)
VALUES
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000201',0), 'SEAT_IMPORT', 'COMPLETED', 'facility.admin@acme.example',
     '{"facilityCode":"CHE-MAIN","floorCode":"F05","records":150}',
     '{"created":150,"rejected":0}', NULL, @sample_time, @sample_time, TIMESTAMP('2026-07-23 09:00:03.000000'), 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000202',0), 'CAPACITY_EXPORT', 'QUEUED', 'facility.admin@acme.example',
     '{"locationCode":"CHE","groupBy":"ZONE"}', NULL, NULL, @sample_time, NULL, NULL, 0);

COMMIT;

-- Verification summary.
SELECT 'organizations' AS table_name, COUNT(*) AS row_count FROM seat_admin.organizations
UNION ALL SELECT 'locations', COUNT(*) FROM locations
UNION ALL SELECT 'sites', COUNT(*) FROM sites
UNION ALL SELECT 'blocks', COUNT(*) FROM blocks
UNION ALL SELECT 'floors', COUNT(*) FROM floors
UNION ALL SELECT 'zones', COUNT(*) FROM zones
UNION ALL SELECT 'seats', COUNT(*) FROM seats
UNION ALL SELECT 'projects', COUNT(*) FROM projects
UNION ALL SELECT 'project_allocations', COUNT(*) FROM project_allocations
UNION ALL SELECT 'admin_jobs', COUNT(*) FROM admin_jobs;
