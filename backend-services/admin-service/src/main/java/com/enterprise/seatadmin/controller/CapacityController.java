package com.enterprise.seatadmin.controller;

import com.enterprise.seatadmin.common.*;
import com.enterprise.seatadmin.service.CapacityService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1/seat-capacity")
public class CapacityController {
    private final CapacityService service;

    public CapacityController(CapacityService s) {
        service = s;
    }

    @GetMapping("/by-zone")
    ResponseEntity<ApiResponse<List<CapacityService.CapacityRow>>> byZone(@RequestParam(required = false) UUID locationId, @RequestParam(required = false) UUID facilityId, @RequestParam(required = false) UUID blockId, @RequestParam(required = false) UUID floorId, @RequestParam(required = false) UUID zoneId, HttpServletRequest r) {
        return ApiResponses.ok(service.byZone(locationId, facilityId, blockId, floorId, zoneId), r);
    }
}
