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
public class FacilityController {
    private static final Set<String> SORTABLE_FIELDS = Set.of(
            "id", "code", "name", "type", "providerName", "timezone", "validFrom",
            "validTo", "status", "createdAt", "updatedAt");
    private final WorkplaceService service;

    public FacilityController(WorkplaceService s) {
        service = s;
    }

    @PostMapping("/locations/{locationId}/facilities")
    ResponseEntity<ApiResponse<ResourceView>> create(@PathVariable UUID locationId, @Valid @RequestBody FacilityRequest body, HttpServletRequest r) {
        var x = service.createFacility(locationId, body);
        return ApiResponses.created(x, "/api/v1/facilities/" + x.id(), r);
    }

    @GetMapping("/locations/{locationId}/facilities")
    ResponseEntity<ApiResponse<PageResponse<ResourceView>>> list(
            @PathVariable UUID locationId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @RequestParam(required = false) String sort,
            HttpServletRequest r) {
        Pageable pageable = PageRequestFactory.create(page, size, sort, "name", SORTABLE_FIELDS);
        return ApiResponses.ok(service.facilities(locationId, pageable), r);
    }

    @GetMapping("/facilities/{id}")
    ResponseEntity<ApiResponse<ResourceView>> get(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(service.facility(id), r);
    }

    @PutMapping("/facilities/{id}")
    ResponseEntity<ApiResponse<ResourceView>> update(@PathVariable UUID id, @RequestHeader("If-Match") long version, @Valid @RequestBody FacilityUpdateRequest body, HttpServletRequest r) {
        return ApiResponses.ok(service.updateFacility(id, body, version), r);
    }

    @DeleteMapping("/facilities/{id}")
    ResponseEntity<ApiResponse<ResourceView>> delete(@PathVariable UUID id, @RequestHeader("If-Match") long version, HttpServletRequest r) {
        return ApiResponses.ok(service.deleteFacility(id, version), r);
    }

    @PostMapping("/facilities/{id}/{action:activate|deactivate}")
    ResponseEntity<ApiResponse<ResourceView>> status(@PathVariable UUID id, @PathVariable String action, @RequestHeader("If-Match") long version, HttpServletRequest r) { return ApiResponses.ok(service.changeFacilityStatus(id, action.equals("activate") ? "ACTIVE" : "INACTIVE", version), r); }
}
