-- Run this script after V8__zone_layout_geometry.sql.
-- It targets an existing zone whose name/code is Zone 1, Zone-1, or ZONE1.
USE seat_admin;

SET @zone_1_id = (
    SELECT id
    FROM zones
    WHERE LOWER(name) IN ('zone 1', 'zone-1', 'zone1')
       OR LOWER(zone_code) IN ('zone 1', 'zone-1', 'zone1')
    ORDER BY updated_at DESC
    LIMIT 1
);

INSERT INTO zone_layouts
    (id, zone_id, schema_version, coordinate_system, geometry_json, status, created_at, updated_at, version)
SELECT
    UUID_TO_BIN(UUID(), 0),
    @zone_1_id,
    1,
    'NORMALIZED_1',
    '{"schemaVersion":1,"id":"zone-1","name":"Zone 1","context":{"organization":"Enterprise Seat Booking","building":"Mapped facility","floor":"Mapped floor"},"boundary":{"type":"polygon","points":[[0.01,0.01],[0.99,0.01],[0.99,0.98],[0.01,0.98]]},"entrances":[{"id":"entry-east-upper","edge":"right","position":0.04},{"id":"entry-east-middle","edge":"right","position":0.47},{"id":"entry-east-lower","edge":"right","position":0.86}],"features":[{"id":"planter-northwest","type":"planter","position":[0.01,0.01],"size":[0.24,0.035],"label":"PLANTER"},{"id":"discussion-room","type":"discussion-room","position":[0.84,0.04],"size":[0.14,0.34],"label":"DISCUSSION ROOM"},{"id":"planter-discussion","type":"planter","position":[0.84,0.37],"size":[0.14,0.03],"label":"PLANTER"},{"id":"server-room","type":"server-room","position":[0.75,0.44],"size":[0.23,0.51],"label":"SERVER ROOM"},{"id":"column-west","type":"column","position":[0.01,0.52],"size":[0.035,0.06],"label":"COLUMN"},{"id":"column-center","type":"column","position":[0.53,0.61],"size":[0.04,0.06],"label":"COLUMN"}],"pods":[{"id":"odc03-a","label":"ODC03-A","position":[0.01,0.07],"size":[0.25,0.12],"orientation":"horizontal","rows":4,"seatStart":1},{"id":"odc03-b","label":"ODC03-B","position":[0.01,0.25],"size":[0.25,0.12],"orientation":"horizontal","rows":4,"seatStart":9},{"id":"odc03-c","label":"ODC03-C","position":[0.01,0.43],"size":[0.25,0.12],"orientation":"horizontal","rows":4,"seatStart":17},{"id":"odc03-d","label":"ODC03-D","position":[0.01,0.64],"size":[0.25,0.12],"orientation":"horizontal","rows":4,"seatStart":25},{"id":"odc04-a","label":"ODC04-A","position":[0.31,0.10],"size":[0.105,0.30],"orientation":"vertical","rows":4,"seatStart":33},{"id":"odc04-b","label":"ODC04-B","position":[0.445,0.10],"size":[0.105,0.30],"orientation":"vertical","rows":4,"seatStart":41},{"id":"odc04-c","label":"ODC04-C","position":[0.58,0.10],"size":[0.105,0.30],"orientation":"vertical","rows":4,"seatStart":49},{"id":"odc04-d","label":"ODC04-D","position":[0.715,0.13],"size":[0.09,0.22],"orientation":"vertical","rows":3,"seatSides":["left"],"seatStart":57},{"id":"odc04-e","label":"ODC04-E","position":[0.31,0.57],"size":[0.105,0.34],"orientation":"vertical","rows":4,"seatStart":60},{"id":"odc04-f","label":"ODC04-F","position":[0.455,0.57],"size":[0.105,0.34],"orientation":"vertical","rows":4,"seatStart":68},{"id":"odc04-g","label":"ODC04-G","position":[0.60,0.57],"size":[0.105,0.34],"orientation":"vertical","rows":4,"seatStart":76}]}',
    'ACTIVE',
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6),
    0
FROM DUAL
WHERE @zone_1_id IS NOT NULL
ON DUPLICATE KEY UPDATE
    schema_version = VALUES(schema_version),
    coordinate_system = VALUES(coordinate_system),
    geometry_json = VALUES(geometry_json),
    status = 'ACTIVE',
    updated_at = VALUES(updated_at);

-- Correct the non-uniform pod capacities visible in the source floor plan.
UPDATE zone_layouts
SET geometry_json = JSON_SET(
        geometry_json,
        '$.pods[1].size', JSON_ARRAY(0.22, 0.12),
        '$.pods[1].rows', 3,
        '$.pods[2].seatStart', 15,
        '$.pods[3].position', JSON_ARRAY(0.01, 0.70),
        '$.pods[3].size', JSON_ARRAY(0.22, 0.08),
        '$.pods[3].rows', 3,
        '$.pods[3].seatSides', JSON_ARRAY('bottom'),
        '$.pods[3].seatStart', 23,
        '$.pods[4].seatStart', 26,
        '$.pods[5].seatStart', 34,
        '$.pods[6].seatStart', 42,
        '$.pods[7].seatStart', 50,
        '$.pods[8].seatStart', 53,
        '$.pods[9].position', JSON_ARRAY(0.455, 0.59),
        '$.pods[9].size', JSON_ARRAY(0.105, 0.28),
        '$.pods[9].rows', 3,
        '$.pods[9].seatStart', 61,
        '$.pods[10].seatStart', 67
    ),
    updated_at = CURRENT_TIMESTAMP(6)
WHERE zone_id = @zone_1_id;

SELECT
    CASE
        WHEN @zone_1_id IS NULL THEN 'Zone 1 was not found; no layout was changed.'
        ELSE 'Zone 1 geometry is installed.'
    END AS result,
    BIN_TO_UUID(@zone_1_id, 0) AS zone_id;
