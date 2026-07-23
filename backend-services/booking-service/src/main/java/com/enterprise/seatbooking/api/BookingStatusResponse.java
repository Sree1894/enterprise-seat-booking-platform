package com.enterprise.seatbooking.api;

import com.enterprise.seatbooking.domain.Booking;
import com.enterprise.seatbooking.domain.BookingStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record BookingStatusResponse(UUID bookingId, String employeeId, String projectId, String siteId,
                                    BookingStatus status, UUID preferredSeatId, UUID seatId, String seatNumber,
                                    LocalDate bookingDate, String slot, String rejectionReason,
                                    Instant submittedAt, Instant processedAt, Instant holdExpiresAt, long version) {
    public static BookingStatusResponse from(Booking b) {
        return new BookingStatusResponse(b.getId(), b.getEmployeeId(), b.getProjectId(), b.getSiteId(),
                b.getStatus(), b.getPreferredSeatId(), b.getSeatId(), b.getSeatNumber(), b.getBookingDate(), b.getSlot(),
                b.getFailureReason(), b.getCreatedAt(), b.getProcessedAt(),
                b.getStatus() == BookingStatus.RECEIVED || b.getStatus() == BookingStatus.PROCESSING
                        ? b.getCreatedAt().plusSeconds(120) : null, b.getVersion());
    }
}
