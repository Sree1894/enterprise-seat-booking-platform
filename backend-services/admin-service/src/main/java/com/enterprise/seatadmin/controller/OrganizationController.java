package com.enterprise.seatadmin.controller;

import com.enterprise.seatadmin.common.ApiResponse;
import com.enterprise.seatadmin.common.ApiResponses;
import com.enterprise.seatadmin.common.PageResponse;
import com.enterprise.seatadmin.dto.WorkplaceModels.OrganizationRequest;
import com.enterprise.seatadmin.dto.WorkplaceModels.OrganizationUpdateRequest;
import com.enterprise.seatadmin.dto.WorkplaceModels.OrganizationView;
import com.enterprise.seatadmin.service.OrganizationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/organizations")
public class OrganizationController {
    private static final Set<String> SORTABLE_FIELDS = Set.of(
            "id", "code", "name", "defaultTimezone", "status", "createdAt", "updatedAt");
    private final OrganizationService organizations;

    public OrganizationController(OrganizationService organizations) {
        this.organizations = organizations;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<OrganizationView>> create(
            @Valid @RequestBody OrganizationRequest body, HttpServletRequest request) {
        OrganizationView created = organizations.create(body);
        return ApiResponses.created(created, "/api/v1/organizations/" + created.id(), request);
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<OrganizationView>>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @RequestParam(required = false) String sort,
            HttpServletRequest request) {
        Pageable pageable = com.enterprise.seatadmin.common.PageRequestFactory.create(
                page, size, sort, "name", SORTABLE_FIELDS);
        return ApiResponses.ok(PageResponse.from(organizations.list(pageable)), request);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrganizationView>> get(
            @PathVariable UUID id, HttpServletRequest request) {
        return ApiResponses.ok(organizations.get(id), request);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<OrganizationView>> update(
            @PathVariable UUID id, @RequestHeader("If-Match") long version,
            @Valid @RequestBody OrganizationUpdateRequest body, HttpServletRequest request) {
        return ApiResponses.ok(organizations.update(id, version, body), request);
    }

    @PostMapping("/{id}/{action:activate|suspend|deactivate}")
    public ResponseEntity<ApiResponse<OrganizationView>> changeStatus(
            @PathVariable UUID id, @PathVariable String action,
            @RequestHeader("If-Match") long version, HttpServletRequest request) {
        String status = switch (action) {
            case "activate" -> "ACTIVE";
            case "suspend" -> "SUSPENDED";
            default -> "INACTIVE";
        };
        return ApiResponses.ok(organizations.changeStatus(id, version, status), request);
    }
}
