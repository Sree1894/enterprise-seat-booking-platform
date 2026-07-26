package com.enterprise.seatbooking.api;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record BookingOverviewResponse(
        LocalDate date,
        long total,
        long confirmed,
        long pending,
        long cancelled,
        long rejected,
        List<ProjectBookingSummary> projects,
        List<RecentBooking> recent) {

    public record ProjectBookingSummary(String projectId, long total, long confirmed, long pending,
                                        long cancelled, long rejected) {}

    public record RecentBooking(UUID bookingId, String employeeId, String projectId, String siteId,
                                String status, String seatNumber, LocalDate bookingDate, String slot,
                                Instant submittedAt) {}
}
