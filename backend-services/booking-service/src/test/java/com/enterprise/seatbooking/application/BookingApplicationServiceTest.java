package com.enterprise.seatbooking.application;

import com.enterprise.seatbooking.api.CreateBookingRequest;
import com.enterprise.seatbooking.domain.*;
import com.enterprise.seatbooking.infrastructure.BookingRepository;
import com.enterprise.seatbooking.infrastructure.SeatInventoryRepository;
import com.enterprise.seatbooking.infrastructure.SeatReservationRepository;
import org.junit.jupiter.api.*;
import java.time.*;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class BookingApplicationServiceTest {
    private static final UUID FACILITY_ID = UUID.fromString("019f8baf-f131-7a8f-8bd1-614393fc6802");
    private BookingRepository repository;
    private SeatInventoryRepository inventory;
    private SeatReservationRepository reservations;
    private AdminSeatClient adminSeats;
    private BookingApplicationService service;
    private final Instant now = Instant.parse("2026-07-22T10:00:00Z");

    @BeforeEach void setUp() {
        repository = mock(BookingRepository.class);
        inventory = mock(SeatInventoryRepository.class);
        reservations = mock(SeatReservationRepository.class);
        adminSeats = mock(AdminSeatClient.class);
        service = new BookingApplicationService(repository, inventory, reservations, adminSeats,
                Clock.fixed(now, ZoneOffset.UTC));
    }

    @Test void acceptsAndPersistsANewRequest() {
        when(repository.findByEmployeeIdAndIdempotencyKey("E1001", "key-1")).thenReturn(Optional.empty());
        when(repository.countActive("E1001", LocalDate.of(2026,7,23), null)).thenReturn(0L);
        UUID seatId = UUID.randomUUID();
        var seat = new AdminSeatClient.AdminSeat(seatId, "1", "CITI-001", FACILITY_ID, "Facility",
                "Block", "Floor", "Zone", "CITI", "Citi Banking", 25.0, 40.0, "/floor-plans/crest-4th-floor.jpg");
        when(adminSeats.requireEligibleSeat(eq("E1001"), eq("P100"), any(), any())).thenReturn(seat);
        when(inventory.findById(seatId)).thenReturn(Optional.empty());
        when(repository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Booking booking = service.submit(request(), "key-1");

        assertThat(booking.getStatus()).isEqualTo(BookingStatus.RECEIVED);
        assertThat(booking.getEmployeeId()).isEqualTo("E1001");
        assertThat(booking.getCreatedAt()).isEqualTo(now);
        verify(repository).saveAndFlush(booking);
    }

    @Test void returnsOriginalBookingForAnIdempotentRetry() {
        Booking original = Booking.received("E1001", "P100", "BLR01", LocalDate.of(2026,7,23), "FULL_DAY", null, "key-1", now);
        when(repository.findByEmployeeIdAndIdempotencyKey("E1001", "key-1")).thenReturn(Optional.of(original));

        assertThat(service.submit(request(), "key-1")).isSameAs(original);
        verify(repository, never()).saveAndFlush(any());
    }

    @Test void rejectsBlankIdempotencyKey() {
        assertThatThrownBy(() -> service.submit(request(), " ")).isInstanceOf(IllegalArgumentException.class);
    }

    private CreateBookingRequest request() {
        return new CreateBookingRequest("E1001", "P100", FACILITY_ID.toString(), LocalDate.of(2026,7,23),
                CreateBookingRequest.BookingSlot.FULL_DAY, UUID.randomUUID());
    }
}
