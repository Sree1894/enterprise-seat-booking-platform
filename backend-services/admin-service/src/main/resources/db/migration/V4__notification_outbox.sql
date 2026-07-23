CREATE TABLE project_members (
    project_id   BINARY(16)    NOT NULL,
    employee_id  VARCHAR(64)   NOT NULL,
    email         VARCHAR(320) NOT NULL,
    display_name  VARCHAR(200),
    status        VARCHAR(20)   NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMP(6) NOT NULL,
    updated_at    TIMESTAMP(6) NOT NULL,
    PRIMARY KEY (project_id, employee_id),
    CONSTRAINT uk_project_member_email UNIQUE (project_id, email),
    CONSTRAINT fk_project_member_project FOREIGN KEY (project_id) REFERENCES projects(id),
    INDEX ix_project_member_notification (project_id, status)
);

CREATE TABLE admin_outbox_events (
    id            BINARY(16)    NOT NULL,
    aggregate_id  BINARY(16)    NOT NULL,
    event_type    VARCHAR(100)  NOT NULL,
    payload       JSON          NOT NULL,
    created_at    TIMESTAMP(6)  NOT NULL,
    published_at  TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX ix_admin_outbox_unpublished (published_at, created_at)
);
