package com.enterprise.seatadmin.service;

import com.enterprise.seatadmin.common.Exceptions;
import com.enterprise.seatadmin.entity.AdminJob;
import com.enterprise.seatadmin.repository.AdminJobRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AdminJobService {
    private final AdminJobRepository jobs;

    public AdminJobService(AdminJobRepository j) {
        jobs = j;
    }

    public record JobView(UUID jobId, String type, String status, String requestedBy, String result, String error) {
    }

    @Transactional
    public JobView submit(String type, String principal, String payload) {
        return view(jobs.save(new AdminJob(type, principal, payload)));
    }

    @Transactional(readOnly = true)
    public JobView get(UUID id) {
        return view(jobs.findById(id).orElseThrow(() -> new Exceptions.NotFound("Administrative job not found")));
    }

    @Transactional
    public JobView cancel(UUID id) {
        AdminJob j = jobs.findById(id).orElseThrow(() -> new Exceptions.NotFound("Administrative job not found"));
        if (!j.getStatus().equals("QUEUED")) throw new Exceptions.Conflict("Only queued jobs can be cancelled");
        j.cancel();
        return view(j);
    }

    private JobView view(AdminJob j) {
        return new JobView(j.getId(), j.getType(), j.getStatus(), j.getRequestedBy(), j.getResult(), j.getError());
    }
}
