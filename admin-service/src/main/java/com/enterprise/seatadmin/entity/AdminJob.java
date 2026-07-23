package com.enterprise.seatadmin.entity;

import com.enterprise.seatadmin.common.UuidV7;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "admin_jobs")
public class AdminJob {
    @Id
    UUID id;
    @Column(name = "job_type", nullable = false, length = 64)
    String type;
    @Column(nullable = false, length = 24)
    String status;
    @Column(name = "requested_by", nullable = false, length = 128)
    String requestedBy;
    @Lob
    @Column(nullable = false, columnDefinition = "TEXT")
    String payload;
    @Column(name = "result_json", columnDefinition = "TEXT")
    String result;
    @Column(name = "error_message", length = 2000)
    String error;
    @Column(name = "created_at", nullable = false)
    Instant createdAt;
    @Column(name = "started_at")
    Instant startedAt;
    @Column(name = "completed_at")
    Instant completedAt;
    @Version
    long version;

    protected AdminJob() {
    }

    public AdminJob(String type, String principal, String payload) {
        id = UuidV7.generate();
        this.type = type;
        requestedBy = principal;
        this.payload = payload;
        status = "QUEUED";
        createdAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getType() {
        return type;
    }

    public String getStatus() {
        return status;
    }

    public String getRequestedBy() {
        return requestedBy;
    }

    public String getResult() {
        return result;
    }

    public String getError() {
        return error;
    }

    public void cancel() {
        status = "CANCELLED";
        completedAt = Instant.now();
    }
}
