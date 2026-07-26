ALTER TABLE project_allocations
    DROP CHECK project_allocations_chk_1;

ALTER TABLE project_allocations
    ADD CONSTRAINT chk_project_allocations_total_seats
        CHECK (total_seats >= 0);
