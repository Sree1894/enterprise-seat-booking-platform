CREATE TABLE bookings
(
    id                BINARY(16) NOT NULL,
    employee_id       VARCHAR(64)  NOT NULL,
    project_id        VARCHAR(64)  NOT NULL,
    site_id           VARCHAR(64)  NOT NULL,
    booking_date      DATE         NOT NULL,
    slot              VARCHAR(16)  NOT NULL,
    preferred_seat_id BINARY(16),
    seat_id           BINARY(16),
    seat_number       VARCHAR(64),
    status            VARCHAR(16)  NOT NULL,
    idempotency_key   VARCHAR(128) NOT NULL,
    failure_reason    VARCHAR(500),
    attempt_count     INT          NOT NULL DEFAULT 0,
    next_attempt_at   TIMESTAMP(6) NOT NULL,
    created_at        TIMESTAMP(6) NOT NULL,
    updated_at        TIMESTAMP(6) NOT NULL,
    processed_at      TIMESTAMP(6),
    version           BIGINT       NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT uk_booking_idempotency UNIQUE (employee_id, idempotency_key),
    INDEX             ix_booking_work(status,next_attempt_at,created_at)
);
CREATE TABLE seat_inventory
(
    id          BINARY(16) NOT NULL,
    seat_number VARCHAR(64) NOT NULL,
    site_id     VARCHAR(64) NOT NULL,
    project_id  VARCHAR(64) NOT NULL,
    active      BOOLEAN     NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT uk_seat_number_site UNIQUE (site_id, seat_number),
    INDEX       ix_seat_candidate(site_id,project_id,active)
);
CREATE TABLE seat_reservations
(
    id           BINARY(16) NOT NULL,
    booking_id   BINARY(16) NOT NULL,
    employee_id  VARCHAR(64)  NOT NULL,
    seat_id      BINARY(16) NOT NULL,
    booking_date DATE         NOT NULL,
    slot         VARCHAR(16)  NOT NULL,
    created_at   TIMESTAMP(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_seat_slot UNIQUE (seat_id, booking_date, slot),
    CONSTRAINT uk_employee_slot UNIQUE (employee_id, booking_date, slot),
    INDEX        ix_reservation_booking(booking_id),
    CONSTRAINT fk_reservation_booking FOREIGN KEY (booking_id) REFERENCES bookings (id),
    CONSTRAINT fk_reservation_seat FOREIGN KEY (seat_id) REFERENCES seat_inventory (id)
);
CREATE TABLE outbox_events
(
    id           BINARY(16) NOT NULL,
    aggregate_id BINARY(16) NOT NULL,
    event_type   VARCHAR(64)  NOT NULL,
    payload      TEXT         NOT NULL,
    created_at   TIMESTAMP(6) NOT NULL,
    published_at TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX        ix_outbox_unpublished(published_at,created_at)
);
