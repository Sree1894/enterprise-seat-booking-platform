package com.enterprise.seatadmin.repository;

import com.enterprise.seatadmin.entity.OrganizationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface OrganizationRepository extends JpaRepository<OrganizationEntity, UUID> {
    Optional<OrganizationEntity> findByCode(String code);
    boolean existsByCode(String code);
}
