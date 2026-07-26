package com.enterprise.seatbooking.infrastructure;

import com.enterprise.seatbooking.domain.Booking;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.*;

public interface BookingRepository extends JpaRepository<Booking, UUID> {
    Optional<Booking> findByEmployeeIdAndIdempotencyKey(String employeeId, String idempotencyKey);
    List<Booking> findByEmployeeIdOrderByCreatedAtDesc(String employeeId);
    List<Booking> findByBookingDate(java.time.LocalDate bookingDate);
    List<Booking> findTop10ByOrderByCreatedAtDesc();
    @Query("select count(b) from Booking b where b.employeeId=:employeeId and b.bookingDate=:bookingDate and b.status in (com.enterprise.seatbooking.domain.BookingStatus.RECEIVED,com.enterprise.seatbooking.domain.BookingStatus.PROCESSING,com.enterprise.seatbooking.domain.BookingStatus.CONFIRMED) and (:excludeId is null or b.id<>:excludeId)")
    long countActive(@Param("employeeId") String employeeId, @Param("bookingDate") java.time.LocalDate bookingDate,
                     @Param("excludeId") UUID excludeId);
    @Query("select b.preferredSeatId from Booking b where b.preferredSeatId is not null and b.bookingDate=:date and b.status in (com.enterprise.seatbooking.domain.BookingStatus.RECEIVED,com.enterprise.seatbooking.domain.BookingStatus.PROCESSING) and (b.slot='FULL_DAY' or :slot='FULL_DAY' or b.slot=:slot)")
    Set<UUID> pendingSeatIds(@Param("date") java.time.LocalDate date, @Param("slot") String slot);
    @Query("select b.id from Booking b where b.status = com.enterprise.seatbooking.domain.BookingStatus.RECEIVED and b.nextAttemptAt <= :now order by b.createdAt")
    List<UUID> findProcessableIds(@Param("now") Instant now, org.springframework.data.domain.Pageable pageable);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.id=:id")
    Optional<Booking> lockById(@Param("id") UUID id);
}
