package com.enterprise.seatbooking.domain;

import com.enterprise.seatbooking.common.UuidV7;
import jakarta.persistence.*;

import java.time.*;
import java.util.UUID;

@Entity
@Table(name = "bookings", uniqueConstraints = @UniqueConstraint(name = "uk_booking_idempotency", columnNames = {"employee_id", "idempotency_key"}))
public class Booking {
    @Id
    private UUID id;
    @Column(name = "employee_id", nullable = false, length = 64)
    private String employeeId;
    @Column(name = "project_id", nullable = false, length = 64)
    private String projectId;
    @Column(name = "site_id", nullable = false, length = 64)
    private String siteId;
    @Column(name = "booking_date", nullable = false)
    private LocalDate bookingDate;
    @Column(nullable = false, length = 16)
    private String slot;
    @Column(name = "preferred_seat_id")
    private UUID preferredSeatId;
    @Column(name = "seat_id")
    private UUID seatId;
    @Column(name = "seat_number", length = 64)
    private String seatNumber;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private BookingStatus status;
    @Column(name = "idempotency_key", nullable = false, length = 128)
    private String idempotencyKey;
    @Column(name = "failure_reason", length = 500)
    private String failureReason;
    @Column(name = "attempt_count", nullable = false)
    private int attemptCount;
    @Column(name = "next_attempt_at", nullable = false)
    private Instant nextAttemptAt;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @Column(name = "processed_at")
    private Instant processedAt;
    @Version
    private long version;

    protected Booking() {
    }

    public static Booking received(String employeeId, String projectId, String siteId, LocalDate date,
                                   String slot, UUID preferredSeatId, String idempotencyKey, Instant now) {
        Booking b = new Booking();
        b.id = UuidV7.generate();
        b.employeeId = employeeId;
        b.projectId = projectId;
        b.siteId = siteId;
        b.bookingDate = date;
        b.slot = slot;
        b.preferredSeatId = preferredSeatId;
        b.idempotencyKey = idempotencyKey;
        b.status = BookingStatus.RECEIVED;
        b.nextAttemptAt = now;
        b.createdAt = now;
        b.updatedAt = now;
        return b;
    }

    public void processing(Instant now) {
        status = BookingStatus.PROCESSING;
        attemptCount++;
        updatedAt = now;
    }

    public void confirm(UUID seatId, String seatNumber, Instant now) {
        this.seatId = seatId;
        this.seatNumber = seatNumber;
        status = BookingStatus.CONFIRMED;
        processedAt = now;
        updatedAt = now;
    }

    public void reject(String reason, Instant now) {
        status = BookingStatus.REJECTED;
        failureReason = reason;
        processedAt = now;
        updatedAt = now;
    }

    public void retry(String reason, Instant next, Instant now) {
        status = BookingStatus.RECEIVED;
        failureReason = reason;
        nextAttemptAt = next;
        updatedAt = now;
    }

    public void fail(String reason, Instant now) {
        status = BookingStatus.FAILED;
        failureReason = reason;
        processedAt = now;
        updatedAt = now;
    }

    public void expire(Instant now) {
        status = BookingStatus.EXPIRED;
        failureReason = "The temporary seat hold expired before confirmation. Please select the seat again.";
        processedAt = now;
        updatedAt = now;
    }

    public void modify(String siteId, LocalDate date, String slot, UUID preferredSeatId, Instant now) {
        this.siteId = siteId;
        this.bookingDate = date;
        this.slot = slot;
        this.preferredSeatId = preferredSeatId;
        this.seatId = null;
        this.seatNumber = null;
        this.failureReason = null;
        this.processedAt = null;
        this.status = BookingStatus.RECEIVED;
        this.nextAttemptAt = now;
        this.updatedAt = now;
    }

    public void cancel(Instant now) {
        status = BookingStatus.CANCELLED;
        processedAt = now;
        updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getEmployeeId() {
        return employeeId;
    }

    public String getProjectId() {
        return projectId;
    }

    public String getSiteId() {
        return siteId;
    }

    public LocalDate getBookingDate() {
        return bookingDate;
    }

    public String getSlot() {
        return slot;
    }

    public UUID getPreferredSeatId() {
        return preferredSeatId;
    }

    public UUID getSeatId() {
        return seatId;
    }

    public String getSeatNumber() {
        return seatNumber;
    }

    public BookingStatus getStatus() {
        return status;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public int getAttemptCount() {
        return attemptCount;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getProcessedAt() {
        return processedAt;
    }

    public long getVersion() { return version; }
}
