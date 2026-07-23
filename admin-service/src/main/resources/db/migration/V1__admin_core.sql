CREATE TABLE organizations (
 id BINARY(16) PRIMARY KEY, organization_code VARCHAR(32) NOT NULL, name VARCHAR(200) NOT NULL,
 default_timezone VARCHAR(64) NOT NULL, status VARCHAR(16) NOT NULL, created_at TIMESTAMP(6) NOT NULL,
 updated_at TIMESTAMP(6) NOT NULL, version BIGINT NOT NULL DEFAULT 0, UNIQUE KEY uk_org_code(organization_code)
);
CREATE TABLE locations (
 id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, location_code VARCHAR(32) NOT NULL,
 name VARCHAR(200) NOT NULL, city VARCHAR(100) NOT NULL, state VARCHAR(100), country_code CHAR(2) NOT NULL,
 timezone VARCHAR(64) NOT NULL, status VARCHAR(16) NOT NULL, created_at TIMESTAMP(6) NOT NULL,
 updated_at TIMESTAMP(6) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
 UNIQUE KEY uk_location_code(organization_id,location_code), CONSTRAINT fk_location_org FOREIGN KEY(organization_id) REFERENCES organizations(id)
);
CREATE TABLE sites (
 id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, location_id BINARY(16) NOT NULL,
 site_code VARCHAR(32) NOT NULL, name VARCHAR(200) NOT NULL, facility_type VARCHAR(20) NOT NULL,
 provider_name VARCHAR(200), timezone VARCHAR(64) NOT NULL, valid_from DATE, valid_to DATE,
 status VARCHAR(16) NOT NULL, created_at TIMESTAMP(6) NOT NULL, updated_at TIMESTAMP(6) NOT NULL,
 version BIGINT NOT NULL DEFAULT 0, UNIQUE KEY uk_site_code(organization_id,site_code),
 KEY ix_sites_location(location_id,status), CONSTRAINT fk_site_org FOREIGN KEY(organization_id) REFERENCES organizations(id),
 CONSTRAINT fk_site_location FOREIGN KEY(location_id) REFERENCES locations(id)
);
CREATE TABLE blocks (
 id BINARY(16) PRIMARY KEY, site_id BINARY(16) NOT NULL, block_code VARCHAR(32) NOT NULL,
 name VARCHAR(100) NOT NULL, building_name VARCHAR(200), status VARCHAR(16) NOT NULL,
 created_at TIMESTAMP(6) NOT NULL, updated_at TIMESTAMP(6) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
 UNIQUE KEY uk_block_code(site_id,block_code), CONSTRAINT fk_block_site FOREIGN KEY(site_id) REFERENCES sites(id)
);
CREATE TABLE floors (
 id BINARY(16) PRIMARY KEY, site_id BINARY(16) NOT NULL, block_id BINARY(16) NOT NULL,
 floor_code VARCHAR(32) NOT NULL, name VARCHAR(100) NOT NULL, floor_number INT, map_asset_uri VARCHAR(1000),
 status VARCHAR(16) NOT NULL, display_order INT NOT NULL, created_at TIMESTAMP(6) NOT NULL,
 updated_at TIMESTAMP(6) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
 UNIQUE KEY uk_floor_code(block_id,floor_code), CONSTRAINT fk_floor_site FOREIGN KEY(site_id) REFERENCES sites(id),
 CONSTRAINT fk_floor_block FOREIGN KEY(block_id) REFERENCES blocks(id)
);
CREATE TABLE zones (
 id BINARY(16) PRIMARY KEY, floor_id BINARY(16) NOT NULL, zone_code VARCHAR(32) NOT NULL,
 name VARCHAR(100) NOT NULL, zone_type VARCHAR(24) NOT NULL, status VARCHAR(16) NOT NULL,
 created_at TIMESTAMP(6) NOT NULL, updated_at TIMESTAMP(6) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
 UNIQUE KEY uk_zone_code(floor_id,zone_code), CONSTRAINT fk_zone_floor FOREIGN KEY(floor_id) REFERENCES floors(id)
);
CREATE TABLE seats (
 id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, site_id BINARY(16) NOT NULL,
 floor_id BINARY(16) NOT NULL, zone_id BINARY(16), seat_number VARCHAR(64) NOT NULL,
 seat_code VARCHAR(128) NOT NULL, qr_identifier VARCHAR(128), seat_type VARCHAR(24) NOT NULL,
 x_coordinate DOUBLE, y_coordinate DOUBLE, status VARCHAR(20) NOT NULL, bookable BOOLEAN NOT NULL,
 created_at TIMESTAMP(6) NOT NULL, updated_at TIMESTAMP(6) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
 UNIQUE KEY uk_seat_number(site_id,seat_number), UNIQUE KEY uk_seat_code(organization_id,seat_code),
 UNIQUE KEY uk_seat_qr(organization_id,qr_identifier), KEY ix_seat_search(site_id,floor_id,zone_id,status,bookable),
 CONSTRAINT fk_seat_org FOREIGN KEY(organization_id) REFERENCES organizations(id),
 CONSTRAINT fk_seat_site FOREIGN KEY(site_id) REFERENCES sites(id), CONSTRAINT fk_seat_floor FOREIGN KEY(floor_id) REFERENCES floors(id),
 CONSTRAINT fk_seat_zone FOREIGN KEY(zone_id) REFERENCES zones(id)
);
