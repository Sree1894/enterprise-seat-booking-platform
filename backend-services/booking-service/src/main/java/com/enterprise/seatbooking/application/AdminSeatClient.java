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
        AdminResponse<AdminPage<AdminSeat>> response = client.get().uri(uri -> uri.path("/seats/inventory")
                .queryParam("projectId", projectId).queryParam("allocationStatus", "ALLOCATED")
                .queryParam("allocationDate", date).queryParam("bookable", true)
                .queryParam("page", 0).queryParam("size", 500).build()).retrieve()
                .body(new ParameterizedTypeReference<>() {});
        return response == null || response.data() == null ? List.of() : response.data().content();
    }

    public AdminSeat requireEligibleSeat(String employeeId, String projectId, LocalDate date, UUID seatId) {
        if (!"kumar@gmail.com".equalsIgnoreCase(employeeId)) throw new IllegalArgumentException("Employee is not configured for seat booking");
        return availableProjectSeats(projectId, date).stream()
                .filter(seat -> seat.id().equals(seatId) && "CITI".equalsIgnoreCase(seat.projectCode()))
                .findFirst().orElseThrow(() -> new BookingConflictException("Seat is not active, bookable, or allocated to the employee's CITI project"));
    }

    public record AdminResponse<T>(boolean success, T data) {}
    public record AdminPage<T>(List<T> content, long totalElements) {}
    public record AdminSeat(UUID id, String seatNumber, String seatCode, UUID facilityId, String facilityName,
                            String blockName, String floorName, String zoneName, String projectCode, String projectName,
                            Double x, Double y, String mapAssetUri) {}
}
