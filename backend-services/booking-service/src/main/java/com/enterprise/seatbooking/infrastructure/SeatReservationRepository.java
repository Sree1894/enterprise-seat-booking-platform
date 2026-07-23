package com.enterprise.seatbooking.infrastructure;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.UUID;
import java.util.List;

public interface SeatReservationRepository extends org.springframework.data.repository.Repository<com.enterprise.seatbooking.domain.Booking, UUID> {
    @Modifying @Transactional
    @Query(value="INSERT IGNORE INTO seat_reservations(id, booking_id, employee_id, seat_id, booking_date, slot, created_at) VALUES (:id,:bookingId,:employeeId,:seatId,:date,:slot,CURRENT_TIMESTAMP(6))", nativeQuery=true)
    int tryReserve(@Param("id") UUID id, @Param("bookingId") UUID bookingId, @Param("employeeId") String employeeId,
                   @Param("seatId") UUID seatId, @Param("date") LocalDate date, @Param("slot") String slot);

    @Modifying @Transactional
    @Query(value="DELETE FROM seat_reservations WHERE booking_id=:bookingId", nativeQuery=true)
    void release(@Param("bookingId") UUID bookingId);

    @Query(value="SELECT BIN_TO_UUID(seat_id) FROM seat_reservations WHERE booking_date=:date AND slot IN (:slots)", nativeQuery=true)
    List<String> reservedSeats(@Param("date") LocalDate date, @Param("slots") List<String> slots);
}
