package com.enterprise.seatbooking.application;

import com.enterprise.seatbooking.common.UuidV7;
import com.enterprise.seatbooking.domain.*;
import com.enterprise.seatbooking.infrastructure.*;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.*;
import java.util.*;

@Service
public class BookingProcessor {
    private final BookingRepository bookings;
    private final SeatInventoryRepository seats;
    private final SeatReservationRepository reservations;
    private final OutboxRepository outbox;
    private final ObjectMapper json;
    private final Clock clock;
    private final int maxAttempts;
    private final Duration holdDuration;
    private final TransactionTemplate transactions;

    public BookingProcessor(BookingRepository bookings, SeatInventoryRepository seats, SeatReservationRepository reservations,
                            OutboxRepository outbox, ObjectMapper json, Clock clock, PlatformTransactionManager transactionManager,
                            @Value("${booking.processing.max-attempts:5}") int maxAttempts,
                            @Value("${booking.processing.hold-duration-seconds:120}") long holdDurationSeconds) {
        this.bookings = bookings;
        this.seats = seats;
        this.reservations = reservations;
        this.outbox = outbox;
        this.json = json;
        this.clock = clock;
        this.maxAttempts = maxAttempts;
        this.holdDuration = Duration.ofSeconds(holdDurationSeconds);
        this.transactions = new TransactionTemplate(transactionManager);
    }

    @Scheduled(fixedDelayString = "${booking.processing.poll-delay-ms:500}")
    public void poll() {
        bookings.findProcessableIds(clock.instant(), PageRequest.of(0, 25)).forEach(this::safelyProcess);
    }

    void safelyProcess(UUID id) {
        try {
            transactions.executeWithoutResult(status -> process(id));
        } catch (Exception ex) {
            transactions.executeWithoutResult(status -> recordFailure(id, ex));
        }
    }

    public void process(UUID id) {
        Booking b = bookings.lockById(id).orElseThrow();
        if (b.getStatus() != BookingStatus.RECEIVED) return;
        if (b.getCreatedAt().plus(holdDuration).isBefore(clock.instant())) {
            b.expire(clock.instant());
            event(b, "BookingExpired");
            return;
        }
        b.processing(clock.instant());
        var candidates = seats.candidates(b.getSiteId(), b.getProjectId(), b.getPreferredSeatId(), PageRequest.of(0, 100));
        for (SeatInventory seat : candidates) {
            if (reserve(b, seat.getId())) {
                b.confirm(seat.getId(), seat.getSeatNumber(), clock.instant());
                event(b, "BookingConfirmed");
                return;
            }
        }
        b.reject(b.getPreferredSeatId() == null ? "No eligible seat is available" : "Preferred seat is not available", clock.instant());
        event(b, "BookingRejected");
    }

    private boolean reserve(Booking b, UUID seatId) {
        List<String> units = "FULL_DAY".equals(b.getSlot()) ? List.of("MORNING", "AFTERNOON") : List.of(b.getSlot());
        int reserved = 0;
        for (String unit : units)
            reserved += reservations.tryReserve(UuidV7.generate(), b.getId(), b.getEmployeeId(), seatId, b.getBookingDate(), unit);
        if (reserved == units.size()) return true;
        reservations.release(b.getId());
        return false;
    }

    public void recordFailure(UUID id, Exception ex) {
        bookings.lockById(id).ifPresent(b -> {
            String reason = "Processing error: " + ex.getClass().getSimpleName();
            Instant now = clock.instant();
            if (b.getAttemptCount() >= maxAttempts) {
                b.fail(reason, now);
                event(b, "BookingProcessingFailed");
            } else
                b.retry(reason, now.plusSeconds(Math.min(300, (long) Math.pow(2, Math.max(1, b.getAttemptCount())))), now);
        });
    }

    private void event(Booking b, String type) {
        try {
            Map<String,Object> payload = new LinkedHashMap<>();
            payload.put("eventId", UuidV7.generate());
            payload.put("eventType", type);
            payload.put("bookingId", b.getId());
            payload.put("employeeId", b.getEmployeeId());
            payload.put("projectId", b.getProjectId());
            payload.put("siteId", b.getSiteId());
            payload.put("bookingDate", b.getBookingDate());
            payload.put("slot", b.getSlot());
            payload.put("status", b.getStatus());
            payload.put("seatId", Objects.toString(b.getSeatId(), ""));
            payload.put("seatNumber", Objects.toString(b.getSeatNumber(), ""));
            payload.put("failureReason", Objects.toString(b.getFailureReason(), ""));
            payload.put("occurredAt", clock.instant());
            outbox.save(new OutboxEvent(b.getId(), type, json.writeValueAsString(payload), clock.instant()));
        } catch (JacksonException e) {
            throw new IllegalStateException("Could not serialize outbox event", e);
        }
    }
}
