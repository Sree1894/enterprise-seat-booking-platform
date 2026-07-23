package com.enterprise.seatadmin.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "blocks")
public class BlockEntity extends BaseEntity {
    @Column(name = "site_id", nullable = false)
    UUID facilityId;
    @Column(name = "block_code", nullable = false, length = 32)
    String code;
    @Column(nullable = false, length = 100)
    String name;
    @Column(name = "building_name", length = 200)
    String buildingName;
    @Column(nullable = false, length = 16)
    String status = "ACTIVE";

    protected BlockEntity() {
    }

    public BlockEntity(UUID facility, String code, String name, String building) {
        facilityId = facility;
        this.code = code;
        this.name = name;
        buildingName = building;
    }

    public UUID getFacilityId() {
        return facilityId;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }
    public String getBuildingName() { return buildingName; }

    public String getStatus() {
        return status;
    }
    public void update(String name, String buildingName) { this.name = name; this.buildingName = buildingName; }
    public void changeStatus(String status) { this.status = status; }
}
