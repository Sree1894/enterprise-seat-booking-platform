CREATE TABLE IF NOT EXISTS projects (
 id BINARY(16) PRIMARY KEY, organization_id BINARY(16) NOT NULL, project_code VARCHAR(64) NOT NULL,
 name VARCHAR(200) NOT NULL, cost_center VARCHAR(64), status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
 start_date DATE, end_date DATE, created_at TIMESTAMP(6) NOT NULL, updated_at TIMESTAMP(6) NOT NULL,
 version BIGINT NOT NULL DEFAULT 0, UNIQUE KEY uk_project_code(organization_id,project_code),
 KEY ix_project_org(organization_id,status), CONSTRAINT fk_project_org FOREIGN KEY(organization_id) REFERENCES organizations(id),
 CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS project_allocations (
 id BINARY(16) PRIMARY KEY, project_id BINARY(16) NOT NULL, site_id BINARY(16) NOT NULL,
 allocation_type VARCHAR(24) NOT NULL, total_seats INT NOT NULL, effective_from DATE NOT NULL, effective_to DATE,
 status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', change_reason VARCHAR(500), created_by VARCHAR(128) NOT NULL,
 created_at TIMESTAMP(6) NOT NULL, updated_at TIMESTAMP(6) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
 KEY ix_allocation_active(project_id,site_id,status,effective_from,effective_to),
 CONSTRAINT fk_allocation_project FOREIGN KEY(project_id) REFERENCES projects(id),
 CONSTRAINT fk_allocation_site FOREIGN KEY(site_id) REFERENCES sites(id),
 CHECK (total_seats > 0), CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE TABLE IF NOT EXISTS project_allocation_seats (
 allocation_id BINARY(16) NOT NULL, seat_id BINARY(16) NOT NULL, assigned_at TIMESTAMP(6) NOT NULL,
 assigned_by VARCHAR(128) NOT NULL, released_at TIMESTAMP(6), release_reason VARCHAR(500),
 PRIMARY KEY(allocation_id,seat_id), KEY ix_allocation_seat_period(seat_id,released_at),
 CONSTRAINT fk_pas_allocation FOREIGN KEY(allocation_id) REFERENCES project_allocations(id),
 CONSTRAINT fk_pas_seat FOREIGN KEY(seat_id) REFERENCES seats(id)
);
