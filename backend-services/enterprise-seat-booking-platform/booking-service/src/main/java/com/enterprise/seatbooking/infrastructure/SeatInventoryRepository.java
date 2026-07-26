package com.enterprise.seatbooking.infrastructure;

import com.enterprise.seatbooking.domain.SeatInventory;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;

public interface SeatInventoryRepository extends JpaRepository<SeatInventory, UUID> {
    @Query("select s from SeatInventory s where s.active=true and s.siteId=:siteId and s.projectId=:projectId and (:preferred is null or s.id=:preferred) order by s.seatNumber")
    List<SeatInventory> candidates(@Param("siteId") String siteId, @Param("projectId") String projectId,
                                   @Param("preferred") UUID preferred, org.springframework.data.domain.Pageable pageable);
}
