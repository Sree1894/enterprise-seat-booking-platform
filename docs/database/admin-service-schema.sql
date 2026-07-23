CREATE SCHEMA IF NOT EXISTS seat_admin DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE
seat_admin;

CREATE TABLE organizations
(
    id                BINARY(16) PRIMARY KEY,
    organization_code VARCHAR(32)  NOT NULL,
    name              VARCHAR(200) NOT NULL,
    default_timezone  VARCHAR(64)  NOT NULL,
    status            ENUM('ACTIVE','SUSPENDED','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at        TIMESTAMP(6) NOT NULL,
    updated_at        TIMESTAMP(6) NOT NULL,
    version           BIGINT       NOT NULL DEFAULT 0,
    UNIQUE KEY uk_organization_code(organization_code)
);

CREATE TABLE locations
(
    id              BINARY(16) PRIMARY KEY,
    organization_id BINARY(16) NOT NULL,
    location_code   VARCHAR(32)  NOT NULL,
    name            VARCHAR(200) NOT NULL,
    city            VARCHAR(100) NOT NULL,
    state           VARCHAR(100),
    country_code    CHAR(2)      NOT NULL,
    timezone        VARCHAR(64)  NOT NULL,
    status          ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMP(6) NOT NULL,
    updated_at      TIMESTAMP(6) NOT NULL,
    version         BIGINT       NOT NULL DEFAULT 0,
    UNIQUE KEY uk_location_code(organization_id,location_code),
    CONSTRAINT fk_location_org FOREIGN KEY (organization_id) REFERENCES organizations (id)
);

CREATE TABLE sites
(
    id              BINARY(16) PRIMARY KEY,
    organization_id BINARY(16) NOT NULL,
    location_id     BINARY(16) NOT NULL,
    site_code       VARCHAR(32)  NOT NULL,
    name            VARCHAR(200) NOT NULL,
    facility_type   ENUM('OWNED','LEASED','COWORKING','TEMPORARY') NOT NULL,
    provider_name   VARCHAR(200),
    timezone        VARCHAR(64)  NOT NULL,
    address_json    JSON,
    valid_from      DATE,
    valid_to        DATE,
    status          ENUM('PLANNED','ACTIVE','INACTIVE','CLOSED') NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMP(6) NOT NULL,
    updated_at      TIMESTAMP(6) NOT NULL,
    version         BIGINT       NOT NULL DEFAULT 0,
    UNIQUE KEY uk_site_code(organization_id,site_code),
    KEY             ix_sites_location(location_id,status,valid_from,valid_to),
    CONSTRAINT fk_site_org FOREIGN KEY (organization_id) REFERENCES organizations (id),
    CONSTRAINT fk_site_location FOREIGN KEY (location_id) REFERENCES locations (id),
    CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from)
);

CREATE TABLE blocks
(
    id            BINARY(16) PRIMARY KEY,
    site_id       BINARY(16) NOT NULL,
    block_code    VARCHAR(32)  NOT NULL,
    name          VARCHAR(100) NOT NULL,
    building_name VARCHAR(200),
    status        ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMP(6) NOT NULL,
    updated_at    TIMESTAMP(6) NOT NULL,
    UNIQUE KEY uk_block_code(site_id,block_code),
    CONSTRAINT fk_block_site FOREIGN KEY (site_id) REFERENCES sites (id)
);

CREATE TABLE floors
(
    id            BINARY(16) PRIMARY KEY,
    site_id       BINARY(16) NOT NULL,
    block_id      BINARY(16) NOT NULL,
    floor_code    VARCHAR(32)  NOT NULL,
    name          VARCHAR(100) NOT NULL,
    floor_number  INT,
    map_asset_uri VARCHAR(1000),
    status        ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    display_order INT          NOT NULL DEFAULT 0,
    created_at    TIMESTAMP(6) NOT NULL,
    updated_at    TIMESTAMP(6) NOT NULL,
    UNIQUE KEY uk_floor_code(block_id,floor_code),
    KEY             ix_floor_site(site_id,status),
    CONSTRAINT fk_floor_site FOREIGN KEY (site_id) REFERENCES sites (id),
    CONSTRAINT fk_floor_block FOREIGN KEY (block_id) REFERENCES blocks (id)
);

CREATE TABLE zones
(
    id         BINARY(16) PRIMARY KEY,
    floor_id   BINARY(16) NOT NULL,
    zone_code  VARCHAR(32)  NOT NULL,
    name       VARCHAR(100) NOT NULL,
    zone_type  ENUM('GENERAL','QUIET','COLLABORATION','SECURE','ACCESSIBLE','ODC','OTHER') NOT NULL,
    status     ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    UNIQUE KEY uk_zone_code(floor_id,zone_code),
    CONSTRAINT fk_zone_floor FOREIGN KEY (floor_id) REFERENCES floors (id)
);

CREATE TABLE seats
(
    id              BINARY(16) PRIMARY KEY,
    organization_id BINARY(16) NOT NULL,
    site_id         BINARY(16) NOT NULL,
    floor_id        BINARY(16) NOT NULL,
    zone_id         BINARY(16),
    seat_number     VARCHAR(64)  NOT NULL,
    seat_code       VARCHAR(128) NOT NULL,
    qr_identifier   VARCHAR(128),
    seat_type       ENUM('DESK','CABIN','HOT_DESK','ACCESSIBLE','OTHER') NOT NULL DEFAULT 'DESK',
    x_coordinate    DECIMAL(10, 4),
    y_coordinate    DECIMAL(10, 4),
    status          ENUM('ACTIVE','INACTIVE','MAINTENANCE','RETIRED') NOT NULL DEFAULT 'ACTIVE',
    bookable        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP(6) NOT NULL,
    updated_at      TIMESTAMP(6) NOT NULL,
    retired_at      TIMESTAMP(6),
    version         BIGINT       NOT NULL DEFAULT 0,
    UNIQUE KEY uk_seat_number(site_id,seat_number),
    UNIQUE KEY uk_seat_code(organization_id,seat_code),
    UNIQUE KEY uk_seat_qr(organization_id,qr_identifier),
    KEY             ix_seat_search(site_id,floor_id,zone_id,status,bookable),
    CONSTRAINT fk_seat_org FOREIGN KEY (organization_id) REFERENCES organizations (id),
    CONSTRAINT fk_seat_site FOREIGN KEY (site_id) REFERENCES sites (id),
    CONSTRAINT fk_seat_floor FOREIGN KEY (floor_id) REFERENCES floors (id),
    CONSTRAINT fk_seat_zone FOREIGN KEY (zone_id) REFERENCES zones (id)
);

CREATE TABLE features
(
    id              BINARY(16) PRIMARY KEY,
    organization_id BINARY(16) NOT NULL,
    feature_code    VARCHAR(32)  NOT NULL,
    name            VARCHAR(100) NOT NULL,
    category        VARCHAR(50),
    UNIQUE KEY uk_feature_code(organization_id,feature_code),
    CONSTRAINT fk_feature_org FOREIGN KEY (organization_id) REFERENCES organizations (id)
);
CREATE TABLE seat_features
(
    seat_id    BINARY(16) NOT NULL,
    feature_id BINARY(16) NOT NULL,
    PRIMARY KEY (seat_id, feature_id),
    CONSTRAINT fk_sf_seat FOREIGN KEY (seat_id) REFERENCES seats (id),
    CONSTRAINT fk_sf_feature FOREIGN KEY (feature_id) REFERENCES features (id)
);

CREATE TABLE projects
(
    id                  BINARY(16) PRIMARY KEY,
    organization_id     BINARY(16) NOT NULL,
    project_code        VARCHAR(64)  NOT NULL,
    name                VARCHAR(200) NOT NULL,
    cost_center         VARCHAR(64),
    manager_employee_id VARCHAR(64),
    status              ENUM('PLANNED','ACTIVE','ON_HOLD','CLOSED') NOT NULL DEFAULT 'ACTIVE',
    start_date          DATE,
    end_date            DATE,
    created_at          TIMESTAMP(6) NOT NULL,
    updated_at          TIMESTAMP(6) NOT NULL,
    version             BIGINT       NOT NULL DEFAULT 0,
    UNIQUE KEY uk_project_code(organization_id,project_code),
    CONSTRAINT fk_project_org FOREIGN KEY (organization_id) REFERENCES organizations (id),
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE delivery_centers
(
    id                      BINARY(16) PRIMARY KEY,
    organization_id         BINARY(16) NOT NULL,
    location_id             BINARY(16) NOT NULL,
    project_id              BINARY(16),
    odc_code                VARCHAR(64)  NOT NULL,
    odc_name                VARCHAR(200) NOT NULL,
    security_classification VARCHAR(64),
    status                  ENUM('PLANNED','ACTIVE','INACTIVE','MERGED','CLOSED') NOT NULL DEFAULT 'ACTIVE',
    created_at              TIMESTAMP(6) NOT NULL,
    updated_at              TIMESTAMP(6) NOT NULL,
    version                 BIGINT       NOT NULL DEFAULT 0,
    UNIQUE KEY uk_odc_code(organization_id,odc_code),
    KEY                     ix_odc_location(location_id,status),
    CONSTRAINT fk_odc_org FOREIGN KEY (organization_id) REFERENCES organizations (id),
    CONSTRAINT fk_odc_location FOREIGN KEY (location_id) REFERENCES locations (id),
    CONSTRAINT fk_odc_project FOREIGN KEY (project_id) REFERENCES projects (id)
);

CREATE TABLE seat_delivery_center_assignments
(
    id                 BINARY(16) PRIMARY KEY,
    seat_id            BINARY(16) NOT NULL,
    delivery_center_id BINARY(16) NOT NULL,
    effective_from     DATE         NOT NULL,
    effective_to       DATE,
    assigned_by        VARCHAR(128) NOT NULL,
    created_at         TIMESTAMP(6) NOT NULL,
    released_at        TIMESTAMP(6),
    UNIQUE KEY uk_seat_odc_period(seat_id,effective_from),
    KEY                ix_active_seat_odc(seat_id,effective_from,effective_to),
    KEY                ix_odc_seats(delivery_center_id,effective_from,effective_to),
    CONSTRAINT fk_sodc_seat FOREIGN KEY (seat_id) REFERENCES seats (id),
    CONSTRAINT fk_sodc_odc FOREIGN KEY (delivery_center_id) REFERENCES delivery_centers (id),
    CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE TABLE delivery_center_merges
(
    id                        BINARY(16) PRIMARY KEY,
    organization_id           BINARY(16) NOT NULL,
    location_id               BINARY(16) NOT NULL,
    target_delivery_center_id BINARY(16) NOT NULL,
    effective_on              DATE         NOT NULL,
    status                    ENUM('DRAFT','PENDING_APPROVAL','APPROVED','SCHEDULED','PROCESSING','COMPLETED','CANCELLED','FAILED') NOT NULL DEFAULT 'DRAFT',
    merge_reason              VARCHAR(1000) NOT NULL,
    expected_seat_count       INT,
    actual_seat_count         INT,
    requested_by              VARCHAR(128) NOT NULL,
    approved_by               VARCHAR(128),
    requested_at              TIMESTAMP(6) NOT NULL,
    approved_at               TIMESTAMP(6),
    completed_at              TIMESTAMP(6),
    failure_reason            VARCHAR(2000),
    created_at                TIMESTAMP(6) NOT NULL,
    updated_at                TIMESTAMP(6) NOT NULL,
    version                   BIGINT       NOT NULL DEFAULT 0,
    KEY                       ix_odc_merge_work(status,effective_on),
    KEY                       ix_odc_merge_target(target_delivery_center_id,effective_on),
    CONSTRAINT fk_merge_org FOREIGN KEY (organization_id) REFERENCES organizations (id),
    CONSTRAINT fk_merge_location FOREIGN KEY (location_id) REFERENCES locations (id),
    CONSTRAINT fk_merge_target FOREIGN KEY (target_delivery_center_id) REFERENCES delivery_centers (id),
    CHECK (expected_seat_count IS NULL OR expected_seat_count >= 0),
    CHECK (actual_seat_count IS NULL OR actual_seat_count >= 0)
);

CREATE TABLE delivery_center_merge_sources
(
    merge_id                 BINARY(16) NOT NULL,
    source_delivery_center_id BINARY(16) NOT NULL,
    source_seat_count         INT NOT NULL DEFAULT 0,
    PRIMARY KEY (merge_id, source_delivery_center_id),
    KEY                       ix_merge_source(source_delivery_center_id),
    CONSTRAINT fk_merge_source_header FOREIGN KEY (merge_id) REFERENCES delivery_center_merges (id),
    CONSTRAINT fk_merge_source_odc FOREIGN KEY (source_delivery_center_id) REFERENCES delivery_centers (id),
    CHECK (source_seat_count >= 0)
);

CREATE TABLE employees
(
    id                      BINARY(16) PRIMARY KEY,
    organization_id         BINARY(16) NOT NULL,
    employee_number         VARCHAR(64)  NOT NULL,
    email                   VARCHAR(320) NOT NULL,
    first_name              VARCHAR(100),
    last_name               VARCHAR(100),
    display_name            VARCHAR(200) NOT NULL,
    manager_employee_number VARCHAR(64),
    department_code         VARCHAR(64),
    cost_center             VARCHAR(64),
    home_site_id            BINARY(16),
    employment_type         VARCHAR(32),
    status                  ENUM('ACTIVE','ON_LEAVE','INACTIVE','TERMINATED') NOT NULL,
    source_system           VARCHAR(50)  NOT NULL,
    source_version          VARCHAR(128),
    source_updated_at       TIMESTAMP(6),
    last_synced_at          TIMESTAMP(6) NOT NULL,
    stale_after             TIMESTAMP(6),
    created_at              TIMESTAMP(6) NOT NULL,
    updated_at              TIMESTAMP(6) NOT NULL,
    version                 BIGINT       NOT NULL DEFAULT 0,
    UNIQUE KEY uk_employee_number(organization_id,employee_number),
    UNIQUE KEY uk_employee_email(organization_id,email),
    KEY                     ix_employee_project_lookup(status,employee_number),
    CONSTRAINT fk_employee_org FOREIGN KEY (organization_id) REFERENCES organizations (id),
    CONSTRAINT fk_employee_home_site FOREIGN KEY (home_site_id) REFERENCES sites (id)
);

CREATE TABLE project_memberships
(
    id                    BINARY(16) PRIMARY KEY,
    project_id            BINARY(16) NOT NULL,
    employee_id           BINARY(16) NOT NULL,
    role_code             VARCHAR(50),
    valid_from            DATE         NOT NULL,
    valid_to              DATE,
    allocation_percentage DECIMAL(5, 2),
    source_system         VARCHAR(50)  NOT NULL,
    created_at            TIMESTAMP(6) NOT NULL,
    updated_at            TIMESTAMP(6) NOT NULL,
    UNIQUE KEY uk_project_member_period(project_id,employee_id,valid_from),
    KEY                   ix_membership_employee(employee_id,valid_from,valid_to),
    CONSTRAINT fk_membership_project FOREIGN KEY (project_id) REFERENCES projects (id),
    CONSTRAINT fk_membership_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
    CHECK (valid_to IS NULL OR valid_to >= valid_from),
    CHECK (allocation_percentage IS NULL OR allocation_percentage BETWEEN 0 AND 100)
);

CREATE TABLE project_allocations
(
    id              BINARY(16) PRIMARY KEY,
    project_id      BINARY(16) NOT NULL,
    site_id         BINARY(16) NOT NULL,
    allocation_type ENUM('DEDICATED','SHARED_POOL','UNASSIGNED_COUNT') NOT NULL,
    total_seats     INT          NOT NULL,
    effective_from  DATE         NOT NULL,
    effective_to    DATE,
    status          ENUM('DRAFT','ACTIVE','SUPERSEDED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
    change_reason   VARCHAR(500),
    created_by      VARCHAR(128) NOT NULL,
    approved_by     VARCHAR(128),
    approved_at     TIMESTAMP(6),
    created_at      TIMESTAMP(6) NOT NULL,
    updated_at      TIMESTAMP(6) NOT NULL,
    version         BIGINT       NOT NULL DEFAULT 0,
    KEY             ix_allocation_active(project_id,site_id,status,effective_from,effective_to),
    CONSTRAINT fk_allocation_project FOREIGN KEY (project_id) REFERENCES projects (id),
    CONSTRAINT fk_allocation_site FOREIGN KEY (site_id) REFERENCES sites (id),
    CHECK (total_seats >= 0),
    CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE TABLE project_allocation_seats
(
    allocation_id  BINARY(16) NOT NULL,
    seat_id        BINARY(16) NOT NULL,
    assigned_at    TIMESTAMP(6) NOT NULL,
    assigned_by    VARCHAR(128) NOT NULL,
    released_at    TIMESTAMP(6),
    release_reason VARCHAR(500),
    PRIMARY KEY (allocation_id, seat_id),
    KEY            ix_allocation_seat_period(seat_id,released_at),
    CONSTRAINT fk_pas_allocation FOREIGN KEY (allocation_id) REFERENCES project_allocations (id),
    CONSTRAINT fk_pas_seat FOREIGN KEY (seat_id) REFERENCES seats (id)
);

CREATE TABLE booking_policies
(
    id                          BINARY(16) PRIMARY KEY,
    organization_id             BINARY(16) NOT NULL,
    site_id                     BINARY(16),
    project_id                  BINARY(16),
    name                        VARCHAR(100) NOT NULL,
    advance_booking_days        INT          NOT NULL DEFAULT 30,
    min_notice_minutes          INT          NOT NULL DEFAULT 0,
    max_active_bookings         INT,
    max_days_per_week           INT,
    cancellation_cutoff_minutes INT          NOT NULL DEFAULT 0,
    approval_required           BOOLEAN      NOT NULL DEFAULT FALSE,
    allow_waitlist              BOOLEAN      NOT NULL DEFAULT TRUE,
    allow_preferred_seat        BOOLEAN      NOT NULL DEFAULT TRUE,
    no_show_grace_minutes       INT          NOT NULL DEFAULT 60,
    valid_from                  DATE         NOT NULL,
    valid_to                    DATE,
    status                      ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at                  TIMESTAMP(6) NOT NULL,
    updated_at                  TIMESTAMP(6) NOT NULL,
    version                     BIGINT       NOT NULL DEFAULT 0,
    KEY                         ix_policy_resolution(organization_id,site_id,project_id,status,valid_from,valid_to),
    CONSTRAINT fk_policy_org FOREIGN KEY (organization_id) REFERENCES organizations (id),
    CONSTRAINT fk_policy_site FOREIGN KEY (site_id) REFERENCES sites (id),
    CONSTRAINT fk_policy_project FOREIGN KEY (project_id) REFERENCES projects (id),
    CHECK (advance_booking_days >= 0),
    CHECK (valid_to IS NULL OR valid_to >= valid_from)
);

CREATE TABLE site_closures
(
    id           BINARY(16) PRIMARY KEY,
    site_id      BINARY(16) NOT NULL,
    closure_date DATE         NOT NULL,
    scope        ENUM('SITE','FLOOR','ZONE','SEAT') NOT NULL,
    scope_id     BINARY(16),
    reason       VARCHAR(300) NOT NULL,
    created_at   TIMESTAMP(6) NOT NULL,
    UNIQUE KEY uk_closure(site_id,closure_date, scope,scope_id),
    CONSTRAINT fk_closure_site FOREIGN KEY (site_id) REFERENCES sites (id)
);

CREATE TABLE seat_maintenance_windows
(
    id         BINARY(16) PRIMARY KEY,
    seat_id    BINARY(16) NOT NULL,
    starts_at  TIMESTAMP(6) NOT NULL,
    ends_at    TIMESTAMP(6) NOT NULL,
    reason     VARCHAR(500) NOT NULL,
    status     ENUM('SCHEDULED','ACTIVE','COMPLETED','CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    created_by VARCHAR(128) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    KEY        ix_seat_maintenance(seat_id,status,starts_at,ends_at),
    CONSTRAINT fk_maintenance_seat FOREIGN KEY (seat_id) REFERENCES seats (id),
    CHECK (ends_at > starts_at)
);

CREATE TABLE admin_role_assignments
(
    id              BINARY(16) PRIMARY KEY,
    organization_id BINARY(16) NOT NULL,
    principal_id    VARCHAR(128) NOT NULL,
    role_code       ENUM('PROJECT_ADMIN','FACILITY_ADMIN','SYSTEM_ADMIN','AUDITOR') NOT NULL,
    scope_type      ENUM('ORGANIZATION','LOCATION','SITE','PROJECT') NOT NULL,
    scope_id        BINARY(16) NOT NULL,
    valid_from      TIMESTAMP(6) NOT NULL,
    valid_to        TIMESTAMP(6),
    granted_by      VARCHAR(128) NOT NULL,
    created_at      TIMESTAMP(6) NOT NULL,
    revoked_at      TIMESTAMP(6),
    UNIQUE KEY uk_role_grant(principal_id,role_code,scope_type,scope_id,valid_from),
    KEY             ix_active_roles(principal_id,valid_from,valid_to,revoked_at),
    CONSTRAINT fk_role_org FOREIGN KEY (organization_id) REFERENCES organizations (id),
    CHECK (valid_to IS NULL OR valid_to > valid_from)
);

CREATE TABLE employee_sync_runs
(
    id               BINARY(16) PRIMARY KEY,
    source_type      ENUM('REST','DATABASE','FILE') NOT NULL,
    source_reference VARCHAR(1000),
    status           ENUM('STARTED','COMPLETED','PARTIAL','FAILED') NOT NULL,
    started_at       TIMESTAMP(6) NOT NULL,
    completed_at     TIMESTAMP(6),
    records_read     BIGINT       NOT NULL DEFAULT 0,
    records_created  BIGINT       NOT NULL DEFAULT 0,
    records_updated  BIGINT       NOT NULL DEFAULT 0,
    records_rejected BIGINT       NOT NULL DEFAULT 0,
    error_summary    VARCHAR(2000)
);
CREATE TABLE employee_sync_errors
(
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    sync_run_id   BINARY(16) NOT NULL,
    source_key    VARCHAR(256),
    error_code    VARCHAR(64)   NOT NULL,
    error_message VARCHAR(2000) NOT NULL,
    payload       JSON,
    created_at    TIMESTAMP(6)  NOT NULL,
    KEY           ix_sync_error_run(sync_run_id),
    CONSTRAINT fk_sync_error_run FOREIGN KEY (sync_run_id) REFERENCES employee_sync_runs (id)
);

CREATE TABLE audit_log
(
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    organization_id BINARY(16),
    actor_id        VARCHAR(128) NOT NULL,
    actor_type      ENUM('EMPLOYEE','ADMIN','SYSTEM') NOT NULL,
    action          VARCHAR(100) NOT NULL,
    entity_type     VARCHAR(100) NOT NULL,
    entity_id       VARCHAR(128) NOT NULL,
    before_json     JSON,
    after_json      JSON,
    correlation_id  VARCHAR(128),
    ip_address      VARCHAR(45),
    occurred_at     TIMESTAMP(6) NOT NULL,
    KEY             ix_audit_entity(entity_type,entity_id,occurred_at),
    KEY             ix_audit_actor(actor_id,occurred_at)
);

CREATE TABLE outbox_events
(
    id               BINARY(16) PRIMARY KEY,
    aggregate_type   VARCHAR(64)  NOT NULL,
    aggregate_id     VARCHAR(128) NOT NULL,
    event_type       VARCHAR(100) NOT NULL,
    event_version    INT          NOT NULL DEFAULT 1,
    payload          JSON         NOT NULL,
    correlation_id   VARCHAR(128),
    created_at       TIMESTAMP(6) NOT NULL,
    published_at     TIMESTAMP(6),
    publish_attempts INT          NOT NULL DEFAULT 0,
    next_attempt_at  TIMESTAMP(6),
    last_error       VARCHAR(2000),
    KEY              ix_admin_outbox(published_at,next_attempt_at,created_at)
);

CREATE OR REPLACE VIEW current_seat_classification AS
SELECT s.id AS seat_id,
       s.organization_id,
       l.id AS location_id,
       l.name AS location_name,
       st.id AS site_id,
       st.name AS site_name,
       b.id AS block_id,
       b.name AS block_name,
       f.id AS floor_id,
       f.name AS floor_name,
       z.id AS zone_id,
       z.name AS zone_name,
       z.zone_type,
       s.seat_number,
       s.seat_code,
       s.qr_identifier,
       s.status AS seat_status,
       s.bookable,
       dc.id AS delivery_center_id,
       dc.odc_code,
       dc.odc_name,
       pa.project_id,
       p.project_code,
       p.name AS project_name,
       pa.id AS allocation_id
FROM seats s
JOIN sites st ON st.id = s.site_id
JOIN locations l ON l.id = st.location_id
JOIN floors f ON f.id = s.floor_id
JOIN blocks b ON b.id = f.block_id
LEFT JOIN zones z ON z.id = s.zone_id
LEFT JOIN seat_delivery_center_assignments sodc
       ON sodc.seat_id = s.id
      AND sodc.effective_from <= CURRENT_DATE
      AND (sodc.effective_to IS NULL OR sodc.effective_to >= CURRENT_DATE)
LEFT JOIN delivery_centers dc ON dc.id = sodc.delivery_center_id
LEFT JOIN (project_allocation_seats pas
           JOIN project_allocations pa
             ON pa.id = pas.allocation_id
            AND pa.status = 'ACTIVE'
            AND pa.effective_from <= CURRENT_DATE
            AND (pa.effective_to IS NULL OR pa.effective_to >= CURRENT_DATE))
       ON pas.seat_id = s.id AND pas.released_at IS NULL
LEFT JOIN projects p ON p.id = pa.project_id;
