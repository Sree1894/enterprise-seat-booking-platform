package com.enterprise.seatadmin.controller;

import com.enterprise.seatadmin.common.*;
import com.enterprise.seatadmin.service.ProjectAllocationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import static com.enterprise.seatadmin.dto.AllocationModels.*;

@RestController @RequestMapping("/api/v1")
public class ProjectAllocationController {
    private final ProjectAllocationService service;
    public ProjectAllocationController(ProjectAllocationService service){this.service=service;}
    @PostMapping("/organizations/{orgId}/projects") ResponseEntity<ApiResponse<ProjectView>> createProject(@PathVariable UUID orgId,@Valid @RequestBody ProjectRequest body,HttpServletRequest r){if(!orgId.equals(body.organizationId()))throw new Exceptions.BusinessRule("Path organizationId must match request organizationId");var x=service.createProject(body);return ApiResponses.created(x,"/api/v1/projects/"+x.id(),r);}
    @GetMapping("/organizations/{orgId}/projects") ResponseEntity<ApiResponse<List<ProjectView>>> projects(@PathVariable UUID orgId,HttpServletRequest r){return ApiResponses.ok(service.projects(orgId),r);}
    @PostMapping("/projects/{id}/allocations/preview") ResponseEntity<ApiResponse<AllocationPreview>> preview(@PathVariable UUID id,@Valid @RequestBody AllocationRequest body,HttpServletRequest r){return ApiResponses.ok(service.preview(id,body),r);}
    @PostMapping("/projects/{id}/allocations") ResponseEntity<ApiResponse<AllocationView>> allocate(@PathVariable UUID id,@Valid @RequestBody AllocationRequest body,@RequestHeader(value="X-Principal-Id",defaultValue="local")String principal,HttpServletRequest r){var x=service.allocate(id,body,principal);return ApiResponses.created(x,"/api/v1/project-allocations/"+x.id(),r);}
    @GetMapping("/projects/{id}/allocations") ResponseEntity<ApiResponse<List<AllocationView>>> allocations(@PathVariable UUID id,HttpServletRequest r){return ApiResponses.ok(service.allocations(id),r);}
    @GetMapping("/project-allocations/{id}/seats") ResponseEntity<ApiResponse<List<AllocationSeatView>>> allocationSeats(@PathVariable UUID id,HttpServletRequest r){return ApiResponses.ok(service.allocationSeats(id),r);}
    @PostMapping("/project-allocations/{id}/seats/release") ResponseEntity<ApiResponse<AllocationView>> releaseSeats(@PathVariable UUID id,@RequestHeader("If-Match")long version,@Valid @RequestBody SeatReleaseRequest body,HttpServletRequest r){return ApiResponses.ok(service.releaseSeats(id,body,version),r);}
    public record ReleaseRequest(@jakarta.validation.constraints.NotBlank String reason){}
    @PostMapping("/project-allocations/{id}/release") ResponseEntity<ApiResponse<AllocationView>> release(@PathVariable UUID id,@RequestHeader("If-Match")long version,@Valid @RequestBody ReleaseRequest body,HttpServletRequest r){return ApiResponses.ok(service.release(id,body.reason(),version),r);}
}
