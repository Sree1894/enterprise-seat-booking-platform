package com.enterprise.seatadmin.controller;

import com.enterprise.seatadmin.common.*;
import com.enterprise.seatadmin.service.WorkplaceService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import java.util.Set;

import static com.enterprise.seatadmin.dto.WorkplaceModels.*;

@RestController
@RequestMapping("/api/v1")
public class LocationController {
    private static final Set<String> SORTABLE_FIELDS = Set.of(
            "id", "code", "name", "city", "state", "countryCode", "timezone",
            "status", "createdAt", "updatedAt");
    private final WorkplaceService service;

    public LocationController(WorkplaceService s) {
        service = s;
    }

    @PostMapping("/organizations/{orgId}/locations")
    ResponseEntity<ApiResponse<ResourceView>> create(@PathVariable UUID orgId, @Valid @RequestBody LocationRequest body, HttpServletRequest r) {
        var x = service.createLocation(orgId, body);
        return ApiResponses.created(x, "/api/v1/locations/" + x.id(), r);
    }

    @GetMapping("/organizations/{orgId}/locations")
    ResponseEntity<ApiResponse<PageResponse<ResourceView>>> list(
            @PathVariable UUID orgId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @RequestParam(required = false) String sort,
            HttpServletRequest r) {
        Pageable pageable = PageRequestFactory.create(page, size, sort, "name", SORTABLE_FIELDS);
        return ApiResponses.ok(service.locations(orgId, pageable), r);
    }

    @GetMapping("/locations/{id}")
    ResponseEntity<ApiResponse<ResourceView>> get(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(service.location(id), r);
    }

    @PutMapping("/locations/{id}")
    ResponseEntity<ApiResponse<ResourceView>> update(@PathVariable UUID id, @RequestHeader("If-Match") long version, @Valid @RequestBody LocationUpdateRequest body, HttpServletRequest r) {
        return ApiResponses.ok(service.updateLocation(id, body, version), r);
    }

    @DeleteMapping("/locations/{id}")
    ResponseEntity<ApiResponse<ResourceView>> delete(@PathVariable UUID id, @RequestHeader("If-Match") long version, HttpServletRequest r) {
        return ApiResponses.ok(service.deleteLocation(id, version), r);
    }

    @PostMapping("/locations/{id}/{action:activate|deactivate}")
    ResponseEntity<ApiResponse<ResourceView>> status(@PathVariable UUID id, @PathVariable String action, @RequestHeader("If-Match") long version, HttpServletRequest r) { return ApiResponses.ok(service.changeLocationStatus(id, action.equals("activate") ? "ACTIVE" : "INACTIVE", version), r); }
}
