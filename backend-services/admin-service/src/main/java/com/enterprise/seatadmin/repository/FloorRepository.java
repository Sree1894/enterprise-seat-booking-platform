package com.enterprise.seatadmin.repository;
import com.enterprise.seatadmin.entity.FloorEntity;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface FloorRepository extends JpaRepository<FloorEntity,UUID>{List<FloorEntity> findByBlockIdOrderByDisplayOrder(UUID id);List<FloorEntity> findByBlockIdAndStatusNotOrderByDisplayOrder(UUID id,String status);}
