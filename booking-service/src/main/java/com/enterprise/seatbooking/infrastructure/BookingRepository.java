package com.enterprise.seatbooking.infrastructure;

import com.enterprise.seatbooking.domain.Booking;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.*;

public interface BookingRepository extends JpaRepository<Booking, UUID> {
    Optional<Booking> findByEmployeeIdAndIdempotencyKey(String employeeId, String idempotencyKey);
    @Query("select b.id from Booking b where b.status = com.enterprise.seatbooking.domain.BookingStatus.RECEIVED and b.nextAttemptAt <= :now order by b.createdAt")
    List<UUID> findProcessableIds(@Param("now") Instant now, org.springframework.data.domain.Pageable pageable);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.id=:id")
    Optional<Booking> lockById(@Param("id") UUID id);
}
