package com.enterprise.seatadmin.repository;

import com.enterprise.seatadmin.entity.FacilityEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface FacilityRepository extends JpaRepository<FacilityEntity, UUID> {
    Page<FacilityEntity> findByLocationId(UUID id, Pageable pageable);

    Page<FacilityEntity> findByLocationIdAndStatusNot(UUID id, String status, Pageable pageable);

    @Query(value = "SELECT COUNT(*) FROM project_allocations WHERE site_id=:facilityId AND status='ACTIVE'",
            nativeQuery = true)
    long countActiveAllocations(@Param("facilityId") UUID facilityId);
}
