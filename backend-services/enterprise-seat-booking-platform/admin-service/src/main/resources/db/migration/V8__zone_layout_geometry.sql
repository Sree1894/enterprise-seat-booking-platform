CREATE TABLE zone_layouts (
    id BINARY(16) PRIMARY KEY,
    zone_id BINARY(16) NOT NULL,
    schema_version INT NOT NULL DEFAULT 1,
    coordinate_system VARCHAR(24) NOT NULL DEFAULT 'NORMALIZED_100',
    geometry_json JSON NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    UNIQUE KEY uk_zone_layout_zone(zone_id),
    CONSTRAINT fk_zone_layout_zone FOREIGN KEY(zone_id) REFERENCES zones(id)
);

ALTER TABLE seats
    ADD COLUMN rotation_degrees DOUBLE,
    ADD COLUMN seat_facing VARCHAR(16),
    ADD COLUMN pod_code VARCHAR(32);
