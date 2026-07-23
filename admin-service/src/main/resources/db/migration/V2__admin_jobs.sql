CREATE TABLE admin_jobs (
 id BINARY(16) PRIMARY KEY, job_type VARCHAR(64) NOT NULL, status VARCHAR(24) NOT NULL,
 requested_by VARCHAR(128) NOT NULL, payload TEXT NOT NULL, result_json TEXT, error_message VARCHAR(2000),
 created_at TIMESTAMP(6) NOT NULL, started_at TIMESTAMP(6), completed_at TIMESTAMP(6), version BIGINT NOT NULL DEFAULT 0,
 KEY ix_admin_job_work(status,created_at), KEY ix_admin_job_requester(requested_by,created_at)
);
