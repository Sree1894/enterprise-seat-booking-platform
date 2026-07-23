package com.enterprise.seatbooking.application;

import com.enterprise.seatbooking.api.CreateBookingRequest;
import com.enterprise.seatbooking.domain.Booking;
import com.enterprise.seatbooking.infrastructure.BookingRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.UUID;

@Service
public class BookingApplicationService {
    private final BookingRepository repository;
    private final Clock clock;

    public BookingApplicationService(BookingRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional
    public Booking submit(CreateBookingRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank() || idempotencyKey.length() > 128)
            throw new IllegalArgumentException("Idempotency-Key must contain 1 to 128 characters");
        return repository.findByEmployeeIdAndIdempotencyKey(request.employeeId(), idempotencyKey)
                .orElseGet(() -> save(request, idempotencyKey));
    }

    private Booking save(CreateBookingRequest r, String key) {
        try {
            return repository.saveAndFlush(Booking.received(r.employeeId(), r.projectId(), r.siteId(), r.bookingDate(), r.slot().name(), r.preferredSeatId(), key, clock.instant()));
        } catch (DataIntegrityViolationException race) {
            return repository.findByEmployeeIdAndIdempotencyKey(r.employeeId(), key).orElseThrow(() -> race);
        }
    }

    @Transactional(readOnly = true)
    public Booking get(UUID id) {
        return repository.findById(id).orElseThrow(() -> new BookingNotFoundException(id));
    }
}
