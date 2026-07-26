package com.enterprise.seatadmin.controller;

import com.enterprise.seatadmin.common.*;
import com.enterprise.seatadmin.service.WorkplaceService;
import com.enterprise.seatadmin.service.ZoneLayoutService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

import static com.enterprise.seatadmin.dto.WorkplaceModels.*;

@RestController
@RequestMapping("/api/v1")
public class LayoutController {
    private final WorkplaceService service;
    private final ZoneLayoutService zoneLayouts;

    public LayoutController(WorkplaceService s, ZoneLayoutService zoneLayouts) {
        service = s;
        this.zoneLayouts = zoneLayouts;
    }

    @PostMapping("/facilities/{id}/blocks")
    ResponseEntity<ApiResponse<ResourceView>> block(@PathVariable UUID id, @Valid @RequestBody BlockRequest b, HttpServletRequest r) {
        var x = service.createBlock(id, b);
        return ApiResponses.created(x, "/api/v1/blocks/" + x.id(), r);
    }

    @GetMapping("/facilities/{id}/blocks")
    ResponseEntity<ApiResponse<List<ResourceView>>> blocks(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(service.blocks(id), r);
    }

    @PutMapping("/blocks/{id}")
    ResponseEntity<ApiResponse<ResourceView>> updateBlock(@PathVariable UUID id, @RequestHeader("If-Match") long version, @Valid @RequestBody BlockUpdateRequest body, HttpServletRequest r) { return ApiResponses.ok(service.updateBlock(id, body, version), r); }

    @DeleteMapping("/blocks/{id}")
    ResponseEntity<ApiResponse<ResourceView>> deleteBlock(@PathVariable UUID id, @RequestHeader("If-Match") long version, HttpServletRequest r) { return ApiResponses.ok(service.deleteBlock(id, version), r); }
    @PostMapping("/blocks/{id}/{action:activate|deactivate}")
    ResponseEntity<ApiResponse<ResourceView>> statusBlock(@PathVariable UUID id, @PathVariable String action, @RequestHeader("If-Match") long version, HttpServletRequest r) { return ApiResponses.ok(service.changeBlockStatus(id, action.equals("activate") ? "ACTIVE" : "INACTIVE", version), r); }

    @PostMapping("/blocks/{id}/floors")
    ResponseEntity<ApiResponse<ResourceView>> floor(@PathVariable UUID id, @Valid @RequestBody FloorRequest b, HttpServletRequest r) {
        var x = service.createFloor(id, b);
        return ApiResponses.created(x, "/api/v1/floors/" + x.id(), r);
    }

    @GetMapping("/blocks/{id}/floors")
    ResponseEntity<ApiResponse<List<ResourceView>>> floors(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(service.floors(id), r);
    }

    @PutMapping("/floors/{id}")
    ResponseEntity<ApiResponse<ResourceView>> updateFloor(@PathVariable UUID id, @RequestHeader("If-Match") long version, @Valid @RequestBody FloorUpdateRequest body, HttpServletRequest r) { return ApiResponses.ok(service.updateFloor(id, body, version), r); }

    @DeleteMapping("/floors/{id}")
    ResponseEntity<ApiResponse<ResourceView>> deleteFloor(@PathVariable UUID id, @RequestHeader("If-Match") long version, HttpServletRequest r) { return ApiResponses.ok(service.deleteFloor(id, version), r); }
    @PostMapping("/floors/{id}/{action:activate|deactivate}")
    ResponseEntity<ApiResponse<ResourceView>> statusFloor(@PathVariable UUID id, @PathVariable String action, @RequestHeader("If-Match") long version, HttpServletRequest r) { return ApiResponses.ok(service.changeFloorStatus(id, action.equals("activate") ? "ACTIVE" : "INACTIVE", version), r); }

    @PostMapping("/floors/{id}/zones")
    ResponseEntity<ApiResponse<ResourceView>> zone(@PathVariable UUID id, @Valid @RequestBody ZoneRequest b, HttpServletRequest r) {
        var x = service.createZone(id, b);
        return ApiResponses.created(x, "/api/v1/zones/" + x.id(), r);
    }

    @GetMapping("/floors/{id}/zones")
    ResponseEntity<ApiResponse<List<ResourceView>>> zones(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(service.zones(id), r);
    }

    @PutMapping("/zones/{id}")
    ResponseEntity<ApiResponse<ResourceView>> updateZone(@PathVariable UUID id, @RequestHeader("If-Match") long version, @Valid @RequestBody ZoneUpdateRequest body, HttpServletRequest r) { return ApiResponses.ok(service.updateZone(id, body, version), r); }

    @PutMapping("/zones/{id}/map-boundary")
    ResponseEntity<ApiResponse<ResourceView>> updateZoneMapBoundary(@PathVariable UUID id,
            @RequestHeader("If-Match") long version, @Valid @RequestBody ZoneMapBoundaryRequest body,
            HttpServletRequest r) {
        return ApiResponses.ok(service.updateZoneMapBoundary(id, body, version), r);
    }

    @GetMapping("/zones/{id}/layout")
    ResponseEntity<ApiResponse<ZoneLayoutView>> zoneLayout(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(zoneLayouts.get(id), r);
    }

    @PutMapping("/zones/{id}/layout")
    ResponseEntity<ApiResponse<ZoneLayoutView>> saveZoneLayout(@PathVariable UUID id,
            @RequestHeader(value = "If-Match", required = false) Long version,
            @Valid @RequestBody ZoneLayoutRequest body, HttpServletRequest r) {
        return ApiResponses.ok(zoneLayouts.save(id, body, version), r);
    }

    @DeleteMapping("/zones/{id}")
    ResponseEntity<ApiResponse<ResourceView>> deleteZone(@PathVariable UUID id, @RequestHeader("If-Match") long version, HttpServletRequest r) { return ApiResponses.ok(service.deleteZone(id, version), r); }
    @PostMapping("/zones/{id}/{action:activate|deactivate}")
    ResponseEntity<ApiResponse<ResourceView>> statusZone(@PathVariable UUID id, @PathVariable String action, @RequestHeader("If-Match") long version, HttpServletRequest r) { return ApiResponses.ok(service.changeZoneStatus(id, action.equals("activate") ? "ACTIVE" : "INACTIVE", version), r); }
}
