package com.enterprise.seatbooking.api;

import com.enterprise.seatbooking.application.BookingApplicationService;
import com.enterprise.seatbooking.domain.Booking;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/bookings")
public class BookingController {
    private final BookingApplicationService service;

    public BookingController(BookingApplicationService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<BookingAcceptedResponse> submit(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateBookingRequest request) {
        Booking booking = service.submit(request, idempotencyKey);
        var body = new BookingAcceptedResponse(booking.getId(), booking.getStatus(),
                "Booking request accepted for asynchronous processing");
        return ResponseEntity.accepted()
                .location(URI.create("/api/v1/bookings/" + booking.getId()))
                .body(body);
    }

    @GetMapping("/{bookingId}")
    public BookingStatusResponse status(@PathVariable UUID bookingId) {
        return BookingStatusResponse.from(service.get(bookingId));
    }
}
