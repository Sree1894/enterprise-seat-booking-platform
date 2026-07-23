package com.enterprise.seatbooking.api;

import java.util.UUID;

public record AvailableSeatResponse(UUID id, String seatNumber, String seatCode, UUID facilityId, String facilityName,
                                    String blockName, String floorName, String zoneName, String projectCode,
                                    String projectName) {}
