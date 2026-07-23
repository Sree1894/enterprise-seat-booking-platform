package com.enterprise.seatbooking.api;

import com.enterprise.seatbooking.domain.Booking;
import com.enterprise.seatbooking.domain.BookingStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record BookingStatusResponse(UUID bookingId, BookingStatus status, UUID seatId, String seatNumber,
                                    LocalDate bookingDate, String slot, String rejectionReason,
                                    Instant submittedAt, Instant processedAt) {
    public static BookingStatusResponse from(Booking b) {
        return new BookingStatusResponse(b.getId(), b.getStatus(), b.getSeatId(), b.getSeatNumber(),
                b.getBookingDate(), b.getSlot(), b.getFailureReason(), b.getCreatedAt(), b.getProcessedAt());
    }
}
