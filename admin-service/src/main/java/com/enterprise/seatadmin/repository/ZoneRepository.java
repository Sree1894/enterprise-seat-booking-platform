package com.enterprise.seatadmin.repository;
import com.enterprise.seatadmin.entity.ZoneEntity;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface ZoneRepository extends JpaRepository<ZoneEntity,UUID>{List<ZoneEntity> findByFloorId(UUID id);List<ZoneEntity> findByFloorIdAndStatusNot(UUID id,String status);}
