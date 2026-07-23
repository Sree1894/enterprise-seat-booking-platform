package com.enterprise.seatadmin.repository;
import com.enterprise.seatadmin.entity.AdminJob;import org.springframework.data.jpa.repository.JpaRepository;import java.util.UUID;
public interface AdminJobRepository extends JpaRepository<AdminJob,UUID>{}
