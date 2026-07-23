package com.enterprise.seatbooking.api;

import com.enterprise.seatbooking.domain.BookingStatus;
import java.util.UUID;

public record BookingAcceptedResponse(UUID bookingId, BookingStatus status, String message) {}
