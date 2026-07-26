package com.enterprise.seatadmin.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.*;

public final class WorkplaceModels {
    private WorkplaceModels() {
    }

    public record OrganizationRequest(@NotBlank @Size(max = 32) String code,
                                      @NotBlank @Size(max = 200) String name,
                                      @NotBlank @Size(max = 64) String defaultTimezone) {
    }

    public record OrganizationUpdateRequest(@NotBlank @Size(max = 200) String name,
                                            @NotBlank @Size(max = 64) String defaultTimezone) {
    }

    public record OrganizationView(UUID id, String code, String name, String defaultTimezone,
                                   String status, long version) {
    }

    public record LocationRequest(@NotBlank @Size(max = 32) String code, @NotBlank @Size(max = 200) String name,
                                  @NotBlank String city, String state,
                                  @NotBlank @Size(min = 2, max = 2) String countryCode, @NotBlank String timezone) {
    }

    public record LocationUpdateRequest(@NotBlank @Size(max = 200) String name, @NotBlank String city, String state,
                                        @NotBlank @Size(min = 2, max = 2) String countryCode,
                                        @NotBlank String timezone) {
    }

    public record FacilityRequest(@NotNull UUID organizationId, @NotBlank @Size(max = 32) String code,
                                  @NotBlank String name,
                                  @NotBlank @Pattern(regexp = "OWNED|LEASED|COWORKING|TEMPORARY") String type,
                                  String providerName, @NotBlank String timezone, LocalDate validFrom,
                                  LocalDate validTo) {
    }

    public record FacilityUpdateRequest(@NotBlank String name,
                                        @NotBlank @Pattern(regexp = "OWNED|LEASED|COWORKING|TEMPORARY") String type,
                                        String providerName, @NotBlank String timezone, LocalDate validFrom,
                                        LocalDate validTo) {
    }

    public record BlockRequest(@NotBlank @Size(max = 32) String code, @NotBlank String name, String buildingName) {
    }

    public record BlockUpdateRequest(@NotBlank String name, String buildingName) {
    }

    public record FloorRequest(@NotNull UUID facilityId, @NotBlank @Size(max = 32) String code, @NotBlank String name,
                               Integer floorNumber, @PositiveOrZero int displayOrder) {
    }

    public record FloorUpdateRequest(@NotBlank String name, Integer floorNumber, @PositiveOrZero int displayOrder) {
    }

    public record ZoneRequest(@NotBlank @Size(max = 32) String code, @NotBlank String name,
                              @NotBlank @Pattern(regexp = "GENERAL|QUIET|COLLABORATION|SECURE|ACCESSIBLE|ODC|OTHER") String type) {
    }

    public record ZoneUpdateRequest(@NotBlank String name,
                                    @NotBlank @Pattern(regexp = "GENERAL|QUIET|COLLABORATION|SECURE|ACCESSIBLE|ODC|OTHER") String type) {
    }

    public record ZoneMapBoundaryRequest(
            @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double x,
            @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double y,
            @NotNull @DecimalMin("0.1") @DecimalMax("100.0") Double width,
            @NotNull @DecimalMin("0.1") @DecimalMax("100.0") Double height) {
    }

    public record ZoneLayoutRequest(@Min(1) int schemaVersion,
                                    @NotBlank @Pattern(regexp = "NORMALIZED_(1|100)") String coordinateSystem,
                                    @NotBlank String geometryJson) {
    }

    public record ZoneLayoutView(UUID id, UUID zoneId, int schemaVersion, String coordinateSystem,
                                 String geometryJson, String status, long version) {
    }

    public record SeatRequest(@NotNull UUID organizationId, @NotNull UUID facilityId, @NotNull UUID floorId,
                              UUID zoneId, @NotBlank String seatNumber, @NotBlank String seatCode, String qrIdentifier,
                              @NotBlank @Pattern(regexp = "DESK|CABIN|HOT_DESK|ACCESSIBLE|OTHER") String seatType,
                              Double x, Double y) {
    }

    public record BulkSeatRequest(@NotNull UUID organizationId, @NotNull UUID facilityId, @NotNull UUID floorId,
                                  UUID zoneId, @NotBlank String codePrefix, @Min(1) int startNumber,
                                  @Min(1) int endNumber, @NotBlank String seatType) {
    }

    public record SeatNumberAvailability(int occupiedCount, Integer highestNumber, int suggestedStart,
                                         int suggestedEnd, List<String> occupiedRanges,
                                         List<String> availableGaps) {
    }

    public record ResourceView(UUID id, String code, String name, String type, String status, long version,
                               Map<String, Object> attributes) {
    }

    public record SeatView(UUID id, String seatNumber, String seatCode, String status, boolean bookable,
                           UUID facilityId, UUID floorId, UUID zoneId, Double x, Double y,
                           Double rotationDegrees, String facing, String podCode, String amenitiesJson, long version) {
    }

    public record SeatPositionRequest(@NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double x,
                                      @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double y) {
    }
    public record SeatBookabilityRequest(boolean bookable) {}
    public record SeatAmenitiesRequest(@NotNull List<@NotBlank String> amenities) {}

    public record SeatInventoryView(UUID id, String seatNumber, String seatCode, String seatType, String status,
                                    boolean bookable,
                                    UUID locationId, String locationName, UUID facilityId, String facilityName,
                                    UUID blockId, String blockName,
                                    UUID floorId, String floorName, UUID zoneId, String zoneName, String zoneType,
                                    String classification, String allocationStatus, UUID projectId, String projectCode,
                                    String projectName, String allocationType, LocalDate allocationFrom,
                                    LocalDate allocationTo, Double x, Double y, Double rotationDegrees,
                                    String facing, String podCode, String amenitiesJson, String mapAssetUri, long version) {
    }
}
