package com.enterprise.seatadmin.repository;

import com.enterprise.seatadmin.entity.ZoneLayoutEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ZoneLayoutRepository extends JpaRepository<ZoneLayoutEntity, UUID> {
    Optional<ZoneLayoutEntity> findByZoneIdAndStatus(UUID zoneId, String status);
    Optional<ZoneLayoutEntity> findByZoneId(UUID zoneId);
}
