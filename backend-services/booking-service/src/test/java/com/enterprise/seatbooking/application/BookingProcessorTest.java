package com.enterprise.seatbooking.application;

import com.enterprise.seatbooking.domain.*;
import com.enterprise.seatbooking.infrastructure.*;
import org.junit.jupiter.api.*;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.PlatformTransactionManager;
import tools.jackson.databind.ObjectMapper;

import java.time.*;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class BookingProcessorTest {
    private BookingRepository bookings;
    private SeatInventoryRepository seats;
    private SeatReservationRepository reservations;
    private OutboxRepository outbox;
    private BookingProcessor processor;
    private final Instant now = Instant.parse("2026-07-22T10:00:00Z");

    @BeforeEach void setUp() {
        bookings=mock(BookingRepository.class); seats=mock(SeatInventoryRepository.class);
        reservations=mock(SeatReservationRepository.class); outbox=mock(OutboxRepository.class);
        processor=new BookingProcessor(bookings,seats,reservations,outbox,new ObjectMapper(),
                Clock.fixed(now,ZoneOffset.UTC),mock(PlatformTransactionManager.class),5,120);
    }

    @Test void confirmsWhenAnEligibleSeatCanBeReserved() {
        Booking booking=booking(); SeatInventory seat=mock(SeatInventory.class); UUID seatId=UUID.randomUUID();
        when(seat.getId()).thenReturn(seatId); when(seat.getSeatNumber()).thenReturn("A-101");
        when(bookings.lockById(booking.getId())).thenReturn(Optional.of(booking));
        when(seats.candidates(eq("BLR01"),eq("P100"),isNull(),any(Pageable.class))).thenReturn(List.of(seat));
        when(reservations.tryReserve(any(),eq(booking.getId()),eq("E1001"),eq(seatId),eq(booking.getBookingDate()),anyString())).thenReturn(1);

        processor.process(booking.getId());

        assertThat(booking.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
        assertThat(booking.getSeatNumber()).isEqualTo("A-101");
        verify(outbox).save(argThat(event -> event.getEventType().equals("BookingConfirmed")));
    }

    @Test void rejectsWhenNoSeatIsAvailable() {
        Booking booking=booking(); when(bookings.lockById(booking.getId())).thenReturn(Optional.of(booking));
        when(seats.candidates(anyString(),anyString(),isNull(),any(Pageable.class))).thenReturn(List.of());

        processor.process(booking.getId());

        assertThat(booking.getStatus()).isEqualTo(BookingStatus.REJECTED);
        assertThat(booking.getFailureReason()).contains("No eligible seat");
        verify(outbox).save(argThat(event -> event.getEventType().equals("BookingRejected")));
    }

    private Booking booking(){return Booking.received("E1001","P100","BLR01",LocalDate.of(2026,7,23),"FULL_DAY",null,"key-1",now);}
}
