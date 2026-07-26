package com.enterprise.seatadmin.controller;

import com.enterprise.seatadmin.common.*;
import com.enterprise.seatadmin.service.WorkplaceService;
import com.enterprise.seatadmin.service.SeatInventoryService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.time.LocalDate;

import static com.enterprise.seatadmin.dto.WorkplaceModels.*;

@RestController
@RequestMapping("/api/v1")
public class SeatController {
    private static final Set<String> SORTABLE_FIELDS = Set.of(
            "id", "number", "code", "type", "status", "bookable", "createdAt", "updatedAt");
    private final WorkplaceService service;
    private final SeatInventoryService inventory;

    public SeatController(WorkplaceService s, SeatInventoryService inventory) {
        service = s; this.inventory = inventory;
    }

    @PostMapping("/floors/{floorId}/seats")
    ResponseEntity<ApiResponse<SeatView>> create(@PathVariable UUID floorId, @Valid @RequestBody SeatRequest b, HttpServletRequest r) {
        if (!floorId.equals(b.floorId())) throw new Exceptions.BusinessRule("Path floorId must match request floorId");
        var x = service.createSeat(b);
        return ApiResponses.created(x, "/api/v1/seats/" + x.id(), r);
    }

    @PostMapping("/floors/{floorId}/seats/bulk-preview")
    ResponseEntity<ApiResponse<List<SeatView>>> preview(@PathVariable UUID floorId, @Valid @RequestBody BulkSeatRequest b, HttpServletRequest r) {
        return ApiResponses.ok(service.bulkCreate(b, true), r);
    }

    @PostMapping("/floors/{floorId}/seats/bulk")
    ResponseEntity<ApiResponse<List<SeatView>>> bulk(@PathVariable UUID floorId, @Valid @RequestBody BulkSeatRequest b, HttpServletRequest r) {
        return ApiResponses.created(service.bulkCreate(b, false), "/api/v1/seats?floorId=" + floorId, r);
    }

    @GetMapping("/facilities/{facilityId}/seat-number-availability")
    ResponseEntity<ApiResponse<SeatNumberAvailability>> seatNumberAvailability(
            @PathVariable UUID facilityId, @RequestParam(defaultValue = "10") int requestedCount,
            HttpServletRequest r) {
        return ApiResponses.ok(service.seatNumberAvailability(facilityId, requestedCount), r);
    }

    @GetMapping(value = "/seats", params = "floorId")
    ResponseEntity<ApiResponse<PageResponse<SeatView>>> list(
            @RequestParam UUID floorId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @RequestParam(required = false) String sort,
            HttpServletRequest r) {
        Pageable pageable = PageRequestFactory.create(page, size, sort, "number", SORTABLE_FIELDS);
        return ApiResponses.ok(service.seats(floorId, pageable), r);
    }

    @GetMapping("/seats/{id}")
    ResponseEntity<ApiResponse<SeatView>> get(@PathVariable UUID id, HttpServletRequest r) {
        return ApiResponses.ok(service.seat(id), r);
    }

    @GetMapping("/seats/inventory")
    ResponseEntity<ApiResponse<PageResponse<SeatInventoryView>>> inventory(
            @RequestParam(required = false) UUID locationId, @RequestParam(required = false) UUID facilityId,
            @RequestParam(required = false) UUID blockId, @RequestParam(required = false) UUID floorId,
            @RequestParam(required = false) UUID zoneId, @RequestParam(required = false) String zoneType,
            @RequestParam(required = false) String status, @RequestParam(required = false) Boolean bookable,
            @RequestParam(required = false) String allocationStatus, @RequestParam(required = false) UUID projectId,
            @RequestParam(required = false) LocalDate allocationDate,
            @RequestParam(required = false) LocalDate allocationFrom, @RequestParam(required = false) LocalDate allocationTo,
            @RequestParam(required = false, name = "q") String query, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size, HttpServletRequest r) {
        if (page < 0 || size < 1 || size > 500) throw new Exceptions.BusinessRule("page must be >= 0 and size must be between 1 and 500");
        return ApiResponses.ok(inventory.search(locationId, facilityId, blockId, floorId, zoneId, zoneType, status, bookable,
                allocationStatus, projectId, allocationDate == null ? LocalDate.now() : allocationDate,
                allocationFrom, allocationTo, query, page, size), r);
    }

    @GetMapping("/seats/by-code/{code}")
    ResponseEntity<ApiResponse<SeatView>> code(@PathVariable String code, HttpServletRequest r) {
        return ApiResponses.ok(service.byCode(code), r);
    }

    @GetMapping("/seats/by-qr/{qr}")
    ResponseEntity<ApiResponse<SeatView>> qr(@PathVariable String qr, HttpServletRequest r) {
        return ApiResponses.ok(service.byQr(qr), r);
    }

    @PostMapping("/seats/{id}/{action:activate|deactivate|retire|restore}")
    ResponseEntity<ApiResponse<SeatView>> status(@PathVariable UUID id, @PathVariable String action, @RequestHeader("If-Match") long version, HttpServletRequest r) {
        String s = switch (action) {
            case "activate", "restore" -> "ACTIVE";
            case "retire" -> "RETIRED";
            default -> "INACTIVE";
        };
        return ApiResponses.ok(service.changeSeatStatus(id, s, version), r);
    }

    @PutMapping("/seats/{id}/bookability")
    ResponseEntity<ApiResponse<SeatView>> bookability(@PathVariable UUID id,
            @Valid @RequestBody SeatBookabilityRequest body, @RequestHeader("If-Match") long version,
            HttpServletRequest request) {
        return ApiResponses.ok(service.changeSeatBookability(id, body.bookable(), version), request);
    }

    @PutMapping("/seats/{id}/position")
    ResponseEntity<ApiResponse<SeatView>> position(@PathVariable UUID id, @Valid @RequestBody SeatPositionRequest body,
            @RequestHeader("If-Match") long version, HttpServletRequest request) {
        return ApiResponses.ok(service.updateSeatPosition(id, body, version), request);
    }

    @DeleteMapping("/seats/{id}/position")
    ResponseEntity<ApiResponse<SeatView>> unmapPosition(@PathVariable UUID id,
            @RequestHeader("If-Match") long version, HttpServletRequest request) {
        return ApiResponses.ok(service.unmapSeatPosition(id, version), request);
    }

    @PutMapping("/seats/{id}/amenities")
    ResponseEntity<ApiResponse<SeatView>> amenities(@PathVariable UUID id, @Valid @RequestBody SeatAmenitiesRequest body,
            @RequestHeader("If-Match") long version, HttpServletRequest request) {
        return ApiResponses.ok(service.updateSeatAmenities(id, body, version), request);
    }
}
