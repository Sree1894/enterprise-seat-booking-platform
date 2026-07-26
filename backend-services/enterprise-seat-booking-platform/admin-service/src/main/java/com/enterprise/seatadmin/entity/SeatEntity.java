package com.enterprise.seatadmin.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "seats")
public class SeatEntity extends BaseEntity {
    @Column(name = "organization_id", nullable = false)
    UUID organizationId;
    @Column(name = "site_id", nullable = false)
    UUID facilityId;
    @Column(name = "floor_id", nullable = false)
    UUID floorId;
    @Column(name = "zone_id")
    UUID zoneId;
    @Column(name = "seat_number", nullable = false, length = 64)
    String number;
    @Column(name = "seat_code", nullable = false, length = 128)
    String code;
    @Column(name = "qr_identifier", length = 128)
    String qrIdentifier;
    @Column(name = "seat_type", nullable = false, length = 24)
    String type;
    @Column(nullable = false, length = 20)
    String status = "ACTIVE";
    @Column(nullable = false)
    boolean bookable = true;
    @Column(name = "x_coordinate")
    Double x;
    @Column(name = "y_coordinate")
    Double y;
    @Column(name = "rotation_degrees")
    Double rotationDegrees;
    @Column(name = "seat_facing", length = 16)
    String facing;
    @Column(name = "pod_code", length = 32)
    String podCode;
    @Column(name = "amenities_json", columnDefinition = "json")
    String amenitiesJson;

    protected SeatEntity() {
    }

    public SeatEntity(UUID org, UUID site, UUID floor, UUID zone, String number, String code, String qr, String type, Double x, Double y) {
        organizationId = org;
        facilityId = site;
        floorId = floor;
        zoneId = zone;
        this.number = number;
        this.code = code;
        qrIdentifier = qr;
        this.type = type;
        this.x = x;
        this.y = y;
    }

    public String getNumber() {
        return number;
    }

    public String getCode() {
        return code;
    }

    public String getStatus() {
        return status;
    }

    public boolean isBookable() {
        return bookable;
    }

    public UUID getFacilityId() {
        return facilityId;
    }

    public UUID getFloorId() {
        return floorId;
    }

    public UUID getZoneId() {
        return zoneId;
    }

    public Double getX() {
        return x;
    }

    public Double getY() {
        return y;
    }
    public Double getRotationDegrees() { return rotationDegrees; }
    public String getFacing() { return facing; }
    public String getPodCode() { return podCode; }
    public String getAmenitiesJson() { return amenitiesJson; }

    public void updatePosition(Double x, Double y) {
        this.x = x;
        this.y = y;
    }
    public void updateAmenities(String amenitiesJson) { this.amenitiesJson = amenitiesJson; }
    public void changeBookable(boolean bookable) {
        if (bookable && !"ACTIVE".equals(status))
            throw new IllegalStateException("Only active seats can be made bookable");
        this.bookable = bookable;
    }

    public void changeStatus(String target) {
        status = target;
        if (java.util.Set.of("INACTIVE", "MAINTENANCE", "RETIRED").contains(target)) bookable = false;
        else if ("ACTIVE".equals(target)) bookable = true;
    }
}
