package com.enterprise.seatadmin.repository;
import com.enterprise.seatadmin.entity.LocationEntity;import org.springframework.data.domain.*;import org.springframework.data.jpa.repository.JpaRepository;import java.util.UUID;
public interface LocationRepository extends JpaRepository<LocationEntity,UUID>{Page<LocationEntity> findByOrganizationId(UUID id,Pageable p);Page<LocationEntity> findByOrganizationIdAndStatusNot(UUID id,String status,Pageable p);}
