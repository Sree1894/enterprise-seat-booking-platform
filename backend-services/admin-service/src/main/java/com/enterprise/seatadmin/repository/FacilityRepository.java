package com.enterprise.seatadmin.repository;
import com.enterprise.seatadmin.entity.FacilityEntity;import org.springframework.data.domain.*;import org.springframework.data.jpa.repository.JpaRepository;import java.util.UUID;
public interface FacilityRepository extends JpaRepository<FacilityEntity,UUID>{Page<FacilityEntity> findByLocationId(UUID id,Pageable p);Page<FacilityEntity> findByLocationIdAndStatusNot(UUID id,String status,Pageable p);}
