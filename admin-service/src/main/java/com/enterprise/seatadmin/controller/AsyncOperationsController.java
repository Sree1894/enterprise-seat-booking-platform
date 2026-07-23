package com.enterprise.seatadmin.controller;

import com.enterprise.seatadmin.common.*;
import com.enterprise.seatadmin.service.AdminJobService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class AsyncOperationsController {
    private final AdminJobService jobs;

    public AsyncOperationsController(AdminJobService j) {
        jobs = j;
    }

    public record JobRequest(Map<String, Object> parameters) {
    }

    @PostMapping({"/hr-syncs", "/seat-capacity/exports", "/audit-exports", "/seat-imports", "/odc-merges"})
    ResponseEntity<ApiResponse<AdminJobService.JobView>> submit(@RequestBody JobRequest body,
            @RequestHeader(value = "X-Principal-Id", defaultValue = "local") String principalId,
            HttpServletRequest request) {
        String path = request.getRequestURI();
        String type = path.substring(path.lastIndexOf('/') + 1).toUpperCase(Locale.ROOT);
        var j = jobs.submit(type, principalId, String.valueOf(body.parameters()));
        return ApiResponses.accepted(j, "/api/v1/admin-jobs/" + j.jobId(), request);
    }

    @GetMapping("/admin-jobs/{id}")
    ResponseEntity<ApiResponse<AdminJobService.JobView>> get(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(jobs.get(id), r);
    }

    @PostMapping("/admin-jobs/{id}/cancel")
    ResponseEntity<ApiResponse<AdminJobService.JobView>> cancel(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(jobs.cancel(id), r);
    }

    @GetMapping({"/hr-syncs/{id}", "/seat-capacity/exports/{id}", "/audit-exports/{id}", "/seat-imports/{id}", "/odc-merges/{id}"})
    ResponseEntity<ApiResponse<AdminJobService.JobView>> alias(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(jobs.get(id), r);
    }
}
