package com.enterprise.seatbooking.application;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.util.*;

@Component
public class AdminSeatClient {
    private final RestClient client;

    public AdminSeatClient(@Value("${admin-service.base-url:http://127.0.0.1:9040/api/v1}") String baseUrl) {
        this.client = RestClient.builder().baseUrl(baseUrl).build();
    }

    public List<AdminSeat> availableProjectSeats(String projectId, LocalDate date) {
        return seats(projectId, "ALLOCATED", date);
    }

    public List<AdminSeat> availableSharedSeats(UUID facilityId, LocalDate date) {
        return seats(null, "UNALLOCATED", facilityId, date);
    }

    public List<AdminSeat> bookingCandidates(String projectId, LocalDate date) {
        List<AdminSeat> projectSeats = availableProjectSeats(projectId, date);
        List<AdminSeat> candidates = new ArrayList<>(projectSeats);
        projectSeats.stream().map(AdminSeat::facilityId).distinct()
                .forEach(facilityId -> candidates.addAll(availableSharedSeats(facilityId, date)));
        return candidates;
    }

    private List<AdminSeat> seats(String projectId, String allocationStatus, LocalDate date) {
        return seats(projectId, allocationStatus, null, date);
    }

    private List<AdminSeat> seats(String projectId, String allocationStatus, UUID facilityId, LocalDate date) {
        AdminResponse<AdminPage<AdminSeat>> response = client.get().uri(uri -> {
            var builder = uri.path("/seats/inventory")
                .queryParam("allocationStatus", allocationStatus)
                .queryParam("allocationDate", date).queryParam("bookable", true)
                .queryParam("page", 0).queryParam("size", 500);
            if (projectId != null) builder.queryParam("projectId", projectId);
            if (facilityId != null) builder.queryParam("facilityId", facilityId);
            return builder.build();
        }).retrieve()
                .body(new ParameterizedTypeReference<>() {});
        return response == null || response.data() == null ? List.of() : response.data().content();
    }

    public record AdminResponse<T>(boolean success, T data) {}
    public record AdminPage<T>(List<T> content, long totalElements) {}
    public record AdminSeat(UUID id, String seatNumber, String seatCode, UUID facilityId, String facilityName,
                            String blockName, String floorName, UUID zoneId, String zoneName,
                            String projectCode, String projectName, Double x, Double y, Double rotationDegrees,
                            String facing, String podCode, String mapAssetUri) {}
}
