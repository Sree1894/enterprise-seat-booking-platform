package com.enterprise.seatbooking.api;

import java.util.UUID;

public record FloorSeatResponse(UUID id, String seatNumber, String seatCode, UUID facilityId, String facilityName,
                                String blockName, String floorName, UUID zoneId, String zoneName, String projectCode,
                                String projectName, String availabilityStatus, boolean selectable,
                                Double x, Double y, Double rotationDegrees, String facing, String podCode,
                                String mapAssetUri) {
}
