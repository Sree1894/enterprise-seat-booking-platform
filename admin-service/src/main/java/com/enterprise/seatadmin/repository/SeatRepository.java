package com.enterprise.seatadmin.repository;
import com.enterprise.seatadmin.entity.SeatEntity;import org.springframework.data.domain.*;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface SeatRepository extends JpaRepository<SeatEntity,UUID>{Page<SeatEntity> findByFloorId(UUID id,Pageable p);Optional<SeatEntity> findByCode(String code);Optional<SeatEntity> findByQrIdentifier(String qr);boolean existsByFacilityIdAndNumber(UUID site,String number);}
