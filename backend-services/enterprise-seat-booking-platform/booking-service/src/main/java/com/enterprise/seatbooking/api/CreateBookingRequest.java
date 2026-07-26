package com.enterprise.seatbooking.api;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public record CreateBookingRequest(
        @NotBlank String employeeId,
        @NotBlank String projectId,
        @NotBlank String siteId,
        @NotNull @FutureOrPresent LocalDate bookingDate,
        @NotNull BookingSlot slot,
        @NotNull UUID preferredSeatId) {
    public enum BookingSlot { FULL_DAY, MORNING, AFTERNOON }
}
