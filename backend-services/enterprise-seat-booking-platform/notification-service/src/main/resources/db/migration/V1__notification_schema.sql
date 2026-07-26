CREATE TABLE notification_jobs (
    id              BINARY(16)    NOT NULL,
    event_id        BINARY(16)    NOT NULL,
    event_type      VARCHAR(100)  NOT NULL,
    channel         VARCHAR(20)   NOT NULL,
    recipient       VARCHAR(320)  NOT NULL,
    payload         JSON          NOT NULL,
    status          VARCHAR(20)   NOT NULL,
    attempt_count   INT           NOT NULL DEFAULT 0,
    next_attempt_at TIMESTAMP(6)  NOT NULL,
    last_error      VARCHAR(1000),
    sent_at         TIMESTAMP(6),
    created_at      TIMESTAMP(6)  NOT NULL,
    updated_at      TIMESTAMP(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_notification_delivery UNIQUE (event_id, channel, recipient),
    INDEX ix_notification_dispatch (status, next_attempt_at, created_at)
);
