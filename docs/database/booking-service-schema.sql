CREATE SCHEMA IF NOT EXISTS seat_booking DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE seat_booking;

CREATE TABLE employee_projection (
 employee_id VARCHAR(64) PRIMARY KEY, organization_id BINARY(16) NOT NULL, email VARCHAR(320) NOT NULL,
 display_name VARCHAR(200) NOT NULL, status VARCHAR(32) NOT NULL, source_version VARCHAR(128),
 source_updated_at TIMESTAMP(6), projected_at TIMESTAMP(6) NOT NULL,
 KEY ix_employee_projection_org(organization_id,status)
);
CREATE TABLE project_membership_projection (
 project_id VARCHAR(64) NOT NULL, employee_id VARCHAR(64) NOT NULL, valid_from DATE NOT NULL, valid_to DATE,
 projected_at TIMESTAMP(6) NOT NULL, PRIMARY KEY(project_id,employee_id,valid_from),
 KEY ix_member_projection_employee(employee_id,valid_from,valid_to)
);
CREATE TABLE seat_inventory_projection (
 seat_id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, location_id VARCHAR(64) NOT NULL,
 site_id VARCHAR(64) NOT NULL, block_id VARCHAR(64), floor_id VARCHAR(64), zone_id VARCHAR(64),
 seat_number VARCHAR(64) NOT NULL, seat_code VARCHAR(128) NOT NULL, qr_identifier VARCHAR(128),
 seat_type VARCHAR(32) NOT NULL,
 delivery_center_id VARCHAR(64), odc_code VARCHAR(64), odc_name VARCHAR(200),
 project_id VARCHAR(64), allocation_id BINARY(16), allocation_type VARCHAR(32),
 active_from DATE, active_to DATE, bookable BOOLEAN NOT NULL, seat_status VARCHAR(32) NOT NULL,
 features JSON, source_version BIGINT NOT NULL, projected_at TIMESTAMP(6) NOT NULL,
 UNIQUE KEY uk_booking_seat_number(site_id,seat_number),
 KEY ix_inventory_lookup(site_id,project_id,bookable,seat_status,active_from,active_to)
);
CREATE TABLE policy_projection (
 policy_id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, site_id VARCHAR(64), project_id VARCHAR(64),
 advance_booking_days INT NOT NULL, min_notice_minutes INT NOT NULL, max_active_bookings INT,
 max_days_per_week INT, cancellation_cutoff_minutes INT NOT NULL, approval_required BOOLEAN NOT NULL,
 allow_waitlist BOOLEAN NOT NULL, allow_preferred_seat BOOLEAN NOT NULL, no_show_grace_minutes INT NOT NULL,
 valid_from DATE NOT NULL, valid_to DATE, source_version BIGINT NOT NULL, projected_at TIMESTAMP(6) NOT NULL,
 KEY ix_policy_projection(organization_id,site_id,project_id,valid_from,valid_to)
);

CREATE TABLE booking_requests (
 id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, employee_id VARCHAR(64) NOT NULL,
 project_id VARCHAR(64) NOT NULL, site_id VARCHAR(64) NOT NULL, booking_date DATE NOT NULL,
 requested_slot ENUM('FULL_DAY','MORNING','AFTERNOON') NOT NULL, preferred_seat_id BINARY(16),
 assigned_seat_id BINARY(16), assigned_seat_number VARCHAR(64),
 status ENUM('RECEIVED','PROCESSING','PENDING_APPROVAL','CONFIRMED','REJECTED','WAITLISTED','CANCELLED','EXPIRED','FAILED','CHECKED_IN','NO_SHOW') NOT NULL,
 status_reason_code VARCHAR(64), status_reason VARCHAR(500), source ENUM('PORTAL','MOBILE','ADMIN','API') NOT NULL DEFAULT 'PORTAL',
 idempotency_key VARCHAR(128) NOT NULL, request_hash CHAR(64) NOT NULL, correlation_id VARCHAR(128),
 attempt_count INT NOT NULL DEFAULT 0, next_attempt_at TIMESTAMP(6) NOT NULL,
 submitted_at TIMESTAMP(6) NOT NULL, processed_at TIMESTAMP(6), confirmed_at TIMESTAMP(6),
 cancelled_at TIMESTAMP(6), updated_at TIMESTAMP(6) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
 UNIQUE KEY uk_booking_idempotency(organization_id,employee_id,idempotency_key),
 KEY ix_booking_worker(status,next_attempt_at,submitted_at),
 KEY ix_booking_employee(employee_id,booking_date,status), KEY ix_booking_project(project_id,booking_date,status),
 CHECK(processed_at IS NULL OR processed_at >= submitted_at)
);

CREATE TABLE booking_reservation_units (
 id BINARY(16) PRIMARY KEY, booking_id BINARY(16) NOT NULL, employee_id VARCHAR(64) NOT NULL,
 seat_id BINARY(16) NOT NULL, booking_date DATE NOT NULL, unit ENUM('MORNING','AFTERNOON') NOT NULL,
 reservation_status ENUM('HELD','CONFIRMED') NOT NULL, hold_expires_at TIMESTAMP(6), created_at TIMESTAMP(6) NOT NULL,
 UNIQUE KEY uk_reserved_seat_unit(seat_id,booking_date,unit),
 UNIQUE KEY uk_employee_unit(employee_id,booking_date,unit), KEY ix_reservation_booking(booking_id),
 CONSTRAINT fk_reservation_booking_v2 FOREIGN KEY(booking_id) REFERENCES booking_requests(id)
);

CREATE TABLE booking_approvals (
 id BINARY(16) PRIMARY KEY, booking_id BINARY(16) NOT NULL, approval_level INT NOT NULL DEFAULT 1,
 approver_id VARCHAR(64) NOT NULL, status ENUM('PENDING','APPROVED','REJECTED','EXPIRED','CANCELLED') NOT NULL,
 decision_comment VARCHAR(1000), requested_at TIMESTAMP(6) NOT NULL, decided_at TIMESTAMP(6), expires_at TIMESTAMP(6),
 UNIQUE KEY uk_booking_approval_level(booking_id,approval_level), KEY ix_approver_work(approver_id,status,requested_at),
 CONSTRAINT fk_approval_booking FOREIGN KEY(booking_id) REFERENCES booking_requests(id)
);

CREATE TABLE booking_waitlist (
 id BINARY(16) PRIMARY KEY, booking_id BINARY(16) NOT NULL, site_id VARCHAR(64) NOT NULL,
 project_id VARCHAR(64) NOT NULL, booking_date DATE NOT NULL, requested_slot VARCHAR(16) NOT NULL,
 priority INT NOT NULL DEFAULT 100, status ENUM('WAITING','PROMOTED','EXPIRED','CANCELLED') NOT NULL,
 joined_at TIMESTAMP(6) NOT NULL, promoted_at TIMESTAMP(6), expires_at TIMESTAMP(6) NOT NULL,
 UNIQUE KEY uk_waitlist_booking(booking_id), KEY ix_waitlist_promotion(site_id,project_id,booking_date,requested_slot,status,priority,joined_at),
 CONSTRAINT fk_waitlist_booking FOREIGN KEY(booking_id) REFERENCES booking_requests(id)
);

CREATE TABLE booking_status_history (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, booking_id BINARY(16) NOT NULL, from_status VARCHAR(32),
 to_status VARCHAR(32) NOT NULL, reason_code VARCHAR(64), reason VARCHAR(500), changed_by VARCHAR(128) NOT NULL,
 correlation_id VARCHAR(128), changed_at TIMESTAMP(6) NOT NULL,
 KEY ix_booking_history(booking_id,changed_at), CONSTRAINT fk_history_booking FOREIGN KEY(booking_id) REFERENCES booking_requests(id)
);
CREATE TABLE booking_check_ins (
 id BINARY(16) PRIMARY KEY, booking_id BINARY(16) NOT NULL, method ENUM('QR','BADGE','MANUAL','API') NOT NULL,
 checked_in_by VARCHAR(128) NOT NULL, checked_in_at TIMESTAMP(6) NOT NULL,
 UNIQUE KEY uk_checkin_booking(booking_id), CONSTRAINT fk_checkin_booking FOREIGN KEY(booking_id) REFERENCES booking_requests(id)
);

CREATE TABLE inbox_events (
 event_id BINARY(16) PRIMARY KEY, source_service VARCHAR(64) NOT NULL, event_type VARCHAR(100) NOT NULL,
 event_version INT NOT NULL, payload JSON NOT NULL, received_at TIMESTAMP(6) NOT NULL,
 processed_at TIMESTAMP(6), status ENUM('RECEIVED','PROCESSED','FAILED','DEAD') NOT NULL,
 attempt_count INT NOT NULL DEFAULT 0, next_attempt_at TIMESTAMP(6), last_error VARCHAR(2000),
 KEY ix_booking_inbox(status,next_attempt_at,received_at)
);
CREATE TABLE outbox_events (
 id BINARY(16) PRIMARY KEY, aggregate_type VARCHAR(64) NOT NULL, aggregate_id BINARY(16) NOT NULL,
 event_type VARCHAR(100) NOT NULL, event_version INT NOT NULL DEFAULT 1, payload JSON NOT NULL,
 correlation_id VARCHAR(128), created_at TIMESTAMP(6) NOT NULL, published_at TIMESTAMP(6),
 publish_attempts INT NOT NULL DEFAULT 0, next_attempt_at TIMESTAMP(6), last_error VARCHAR(2000),
 KEY ix_booking_outbox(published_at,next_attempt_at,created_at)
);
