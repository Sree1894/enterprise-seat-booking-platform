ALTER TABLE bookings
    ADD COLUMN active_booking_date DATE
        GENERATED ALWAYS AS (
            CASE
                WHEN status IN ('RECEIVED', 'PROCESSING', 'CONFIRMED') THEN booking_date
                ELSE NULL
            END
        ) STORED,
    ADD CONSTRAINT uk_employee_active_booking_day UNIQUE (employee_id, active_booking_date);
