package com.enterprise.seatadmin.controller;

import com.enterprise.seatadmin.common.ApiResponse;
import com.enterprise.seatadmin.common.ApiResponses;
import com.enterprise.seatadmin.service.FloorPlanAiService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/zones")
public class FloorPlanAiController {
    private final FloorPlanAiService ai;

    public FloorPlanAiController(FloorPlanAiService ai) {
        this.ai = ai;
    }

    @PostMapping(value = "/{zoneId}/layout/analyze", consumes = "multipart/form-data")
    ResponseEntity<ApiResponse<Map<String, String>>> analyze(@PathVariable UUID zoneId,
            @RequestPart("image") MultipartFile image,
            @RequestParam String zoneName,
            @RequestParam(required = false, defaultValue = "") String notes,
            HttpServletRequest request) {
        return ApiResponses.ok(Map.of("geometryJson", ai.analyze(image, zoneName, notes)), request);
    }
}
