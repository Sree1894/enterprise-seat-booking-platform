package com.enterprise.seatbooking.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.UUID;

public record ModifyBookingRequest(@NotBlank String employeeId, @NotBlank String projectId, @NotBlank String siteId,
                                   @NotNull LocalDate bookingDate, @NotNull CreateBookingRequest.BookingSlot slot,
                                   @NotNull UUID preferredSeatId) {}
