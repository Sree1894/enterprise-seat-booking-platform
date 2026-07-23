CREATE SCHEMA IF NOT EXISTS seat_notification DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE seat_notification;

CREATE TABLE notification_templates (
 id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, template_key VARCHAR(100) NOT NULL,
 channel ENUM('EMAIL','SMS','PUSH','TEAMS') NOT NULL, locale VARCHAR(16) NOT NULL DEFAULT 'en',
 subject_template VARCHAR(500), body_template MEDIUMTEXT NOT NULL, content_type ENUM('TEXT','HTML','MARKDOWN') NOT NULL,
 version INT NOT NULL, status ENUM('DRAFT','ACTIVE','RETIRED') NOT NULL,
 valid_from TIMESTAMP(6), valid_to TIMESTAMP(6), created_by VARCHAR(128) NOT NULL,
 created_at TIMESTAMP(6) NOT NULL, updated_at TIMESTAMP(6) NOT NULL,
 UNIQUE KEY uk_template_version(organization_id,template_key,channel,locale,version),
 KEY ix_template_active(organization_id,template_key,channel,locale,status)
);

CREATE TABLE notification_preferences (
 organization_id BINARY(16) NOT NULL, employee_id VARCHAR(64) NOT NULL,
 event_type VARCHAR(100) NOT NULL, channel ENUM('EMAIL','SMS','PUSH','TEAMS') NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE, locale VARCHAR(16), quiet_hours_start TIME, quiet_hours_end TIME,
 timezone VARCHAR(64), updated_at TIMESTAMP(6) NOT NULL,
 PRIMARY KEY(organization_id,employee_id,event_type,channel)
);

CREATE TABLE notification_jobs (
 id BINARY(16) PRIMARY KEY, event_id BINARY(16) NOT NULL, organization_id BINARY(16),
 event_type VARCHAR(100) NOT NULL, aggregate_type VARCHAR(64), aggregate_id VARCHAR(128),
 employee_id VARCHAR(64), recipient_address VARCHAR(500) NOT NULL,
 channel ENUM('EMAIL','SMS','PUSH','TEAMS') NOT NULL, template_key VARCHAR(100) NOT NULL,
 template_version INT, locale VARCHAR(16) NOT NULL DEFAULT 'en', payload JSON NOT NULL,
 status ENUM('QUEUED','PROCESSING','SENT','DELIVERED','FAILED','DEAD','SUPPRESSED') NOT NULL,
 priority SMALLINT NOT NULL DEFAULT 100, scheduled_at TIMESTAMP(6) NOT NULL,
 attempt_count INT NOT NULL DEFAULT 0, next_attempt_at TIMESTAMP(6),
 provider_message_id VARCHAR(256), suppression_reason VARCHAR(500), last_error_code VARCHAR(100),
 last_error VARCHAR(2000), created_at TIMESTAMP(6) NOT NULL, updated_at TIMESTAMP(6) NOT NULL,
 UNIQUE KEY uk_event_recipient_channel(event_id,recipient_address,channel),
 KEY ix_notification_worker(status,next_attempt_at,priority,scheduled_at),
 KEY ix_notification_employee(employee_id,created_at), KEY ix_provider_message(provider_message_id)
);

CREATE TABLE notification_attempts (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, notification_job_id BINARY(16) NOT NULL, attempt_number INT NOT NULL,
 provider VARCHAR(64) NOT NULL, provider_request_id VARCHAR(256), status ENUM('ACCEPTED','DELIVERED','BOUNCED','REJECTED','TIMEOUT','FAILED') NOT NULL,
 response_code VARCHAR(64), response_message VARCHAR(2000), started_at TIMESTAMP(6) NOT NULL,
 completed_at TIMESTAMP(6), duration_ms BIGINT,
 UNIQUE KEY uk_notification_attempt(notification_job_id,attempt_number),
 CONSTRAINT fk_attempt_job FOREIGN KEY(notification_job_id) REFERENCES notification_jobs(id)
);

CREATE TABLE provider_webhook_events (
 id BINARY(16) PRIMARY KEY, provider VARCHAR(64) NOT NULL, provider_event_id VARCHAR(256) NOT NULL,
 provider_message_id VARCHAR(256), event_type VARCHAR(100) NOT NULL, payload JSON NOT NULL,
 received_at TIMESTAMP(6) NOT NULL, processed_at TIMESTAMP(6), processing_error VARCHAR(2000),
 UNIQUE KEY uk_provider_event(provider,provider_event_id), KEY ix_webhook_message(provider_message_id)
);

CREATE TABLE contact_suppressions (
 id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, channel VARCHAR(32) NOT NULL,
 recipient_address VARCHAR(500) NOT NULL, reason ENUM('HARD_BOUNCE','COMPLAINT','UNSUBSCRIBED','ADMIN','INVALID') NOT NULL,
 source VARCHAR(64) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMP(6) NOT NULL, expires_at TIMESTAMP(6),
 KEY ix_active_suppression(organization_id,channel,recipient_address,active,expires_at)
);

CREATE TABLE inbox_events (
 event_id BINARY(16) PRIMARY KEY, source_service VARCHAR(64) NOT NULL, event_type VARCHAR(100) NOT NULL,
 event_version INT NOT NULL, payload JSON NOT NULL, received_at TIMESTAMP(6) NOT NULL,
 processed_at TIMESTAMP(6), status ENUM('RECEIVED','PROCESSED','FAILED','DEAD') NOT NULL,
 attempt_count INT NOT NULL DEFAULT 0, next_attempt_at TIMESTAMP(6), last_error VARCHAR(2000),
 KEY ix_notification_inbox(status,next_attempt_at,received_at)
);
