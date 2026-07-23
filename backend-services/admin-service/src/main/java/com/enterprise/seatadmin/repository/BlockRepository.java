package com.enterprise.seatadmin.repository;
import com.enterprise.seatadmin.entity.BlockEntity;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface BlockRepository extends JpaRepository<BlockEntity,UUID>{List<BlockEntity> findByFacilityId(UUID id);List<BlockEntity> findByFacilityIdAndStatusNot(UUID id,String status);}
