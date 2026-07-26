package com.enterprise.seatbooking.api;

import com.enterprise.seatbooking.application.BookingApplicationService;
import com.enterprise.seatbooking.domain.Booking;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.UUID;
import java.time.LocalDate;
import java.util.List;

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

    @GetMapping
    public List<BookingStatusResponse> employeeBookings(@RequestParam String employeeId) {
        return service.employeeBookings(employeeId).stream().map(BookingStatusResponse::from).toList();
    }

    @GetMapping("/overview")
    public BookingOverviewResponse overview(@RequestParam LocalDate date) {
        return service.overview(date);
    }

    @GetMapping("/available-seats")
    public List<AvailableSeatResponse> availableSeats(@RequestParam String employeeId, @RequestParam String projectId,
            @RequestParam LocalDate date, @RequestParam CreateBookingRequest.BookingSlot slot) {
        return service.availableSeats(employeeId, projectId, date, slot).stream().map(seat ->
                new AvailableSeatResponse(seat.id(), seat.seatNumber(), seat.seatCode(), seat.facilityId(),
                        seat.facilityName(), seat.blockName(), seat.floorName(), seat.zoneName(),
                        seat.projectCode(), seat.projectName())).toList();
    }

    @GetMapping("/floor-seats")
    public List<FloorSeatResponse> floorSeats(@RequestParam String employeeId, @RequestParam String projectId,
            @RequestParam LocalDate date, @RequestParam CreateBookingRequest.BookingSlot slot) {
        return service.floorSeats(employeeId, projectId, date, slot);
    }

    @PutMapping("/{bookingId}")
    public ResponseEntity<BookingAcceptedResponse> modify(@PathVariable UUID bookingId, @Valid @RequestBody ModifyBookingRequest request) {
        Booking booking = service.modify(bookingId, request);
        return ResponseEntity.accepted().body(new BookingAcceptedResponse(booking.getId(), booking.getStatus(),
                "Booking modification accepted for asynchronous processing"));
    }

    @DeleteMapping("/{bookingId}")
    public BookingStatusResponse cancel(@PathVariable UUID bookingId, @RequestParam String employeeId) {
        return BookingStatusResponse.from(service.cancel(bookingId, employeeId));
    }
}
