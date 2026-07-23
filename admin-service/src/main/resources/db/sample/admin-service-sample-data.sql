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

START TRANSACTION;

INSERT IGNORE INTO organizations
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
    (@site_coworking, @org_acme, @loc_chennai, 'CHE-COWORK', 'Chennai Temporary Coworking', 'COWORKING',
     'Example Workspace Provider', 'Asia/Kolkata', '2026-07-01', '2027-06-30', 'ACTIVE', @sample_time, @sample_time, 0),
    (@site_bengaluru, @org_acme, @loc_bengaluru, 'BLR-MAIN', 'Bengaluru Main Office', 'LEASED', NULL,
     'Asia/Kolkata', '2024-01-01', NULL, 'ACTIVE', @sample_time, @sample_time, 0);

INSERT IGNORE INTO blocks
    (id, site_id, block_code, name, building_name, status, created_at, updated_at, version)
VALUES
    (@block_che_a, @site_chennai, 'A', 'Block A', 'Chennai Technology Centre', 'ACTIVE', @sample_time, @sample_time, 0),
    (@block_che_b, @site_chennai, 'B', 'Block B', 'Chennai Technology Centre', 'ACTIVE', @sample_time, @sample_time, 0),
    (@block_cowork, @site_coworking, 'CW', 'Coworking Block', 'Example Workspace OMR', 'ACTIVE', @sample_time, @sample_time, 0),
    (@block_blr_a, @site_bengaluru, 'A', 'Block A', 'Whitefield Business Park', 'ACTIVE', @sample_time, @sample_time, 0);

INSERT IGNORE INTO floors
    (id, site_id, block_id, floor_code, name, floor_number, map_asset_uri, status, display_order,
     created_at, updated_at, version)
VALUES
    (@floor_che_a5, @site_chennai, @block_che_a, 'F05', '5th Floor', 5, '/maps/che-main-a-f05.svg', 'ACTIVE', 5, @sample_time, @sample_time, 0),
    (@floor_che_a6, @site_chennai, @block_che_a, 'F06', '6th Floor', 6, '/maps/che-main-a-f06.svg', 'ACTIVE', 6, @sample_time, @sample_time, 0),
    (@floor_che_b2, @site_chennai, @block_che_b, 'F02', '2nd Floor', 2, '/maps/che-main-b-f02.svg', 'ACTIVE', 2, @sample_time, @sample_time, 0),
    (@floor_cowork_4, @site_coworking, @block_cowork, 'F04', '4th Floor', 4, NULL, 'ACTIVE', 4, @sample_time, @sample_time, 0),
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
    (UUID_TO_BIN('0198a000-0000-7000-8000-000000000109',0), @org_acme, @site_coworking, @floor_cowork_4, @zone_cowork, 'CW-1','CHE-COWORK-CW-F04-001','QR-CW-001','HOT_DESK', 10, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-00000000010a',0), @org_acme, @site_coworking, @floor_cowork_4, @zone_cowork, 'CW-2','CHE-COWORK-CW-F04-002','QR-CW-002','HOT_DESK', 20, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-00000000010b',0), @org_acme, @site_bengaluru, @floor_blr_3, @zone_blr_odc, '1','BLR-MAIN-A-F03-001','QR-BLR-001','DESK', 10, 10, 'ACTIVE', TRUE, @sample_time, @sample_time, 0),
    (UUID_TO_BIN('0198a000-0000-7000-8000-00000000010c',0), @org_acme, @site_bengaluru, @floor_blr_3, @zone_blr_odc, '2','BLR-MAIN-A-F03-002','QR-BLR-002','DESK', 20, 10, 'INACTIVE', FALSE, @sample_time, @sample_time, 0);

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
SELECT 'organizations' AS table_name, COUNT(*) AS row_count FROM organizations
UNION ALL SELECT 'locations', COUNT(*) FROM locations
UNION ALL SELECT 'sites', COUNT(*) FROM sites
UNION ALL SELECT 'blocks', COUNT(*) FROM blocks
UNION ALL SELECT 'floors', COUNT(*) FROM floors
UNION ALL SELECT 'zones', COUNT(*) FROM zones
UNION ALL SELECT 'seats', COUNT(*) FROM seats
UNION ALL SELECT 'admin_jobs', COUNT(*) FROM admin_jobs;
