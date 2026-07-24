package com.enterprise.seatadmin.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "floors")
public class FloorEntity extends BaseEntity {
    @Column(name = "site_id", nullable = false)
    UUID facilityId;
    @Column(name = "block_id", nullable = false)
    UUID blockId;
    @Column(name = "floor_code", nullable = false, length = 32)
    String code;
    @Column(nullable = false, length = 100)
    String name;
    @Column(name = "floor_number")
    Integer number;
    @Column(name = "map_asset_uri", length = 1000)
    String mapAssetUri;
    @Column(nullable = false, length = 16)
    String status = "ACTIVE";
    @Column(name = "display_order", nullable = false)
    int displayOrder;

    protected FloorEntity() {
    }

    public FloorEntity(UUID site, UUID block, String code, String name, Integer number, int order) {
        facilityId = site;
        blockId = block;
        this.code = code;
        this.name = name;
        this.number = number;
        displayOrder = order;
    }

    public UUID getBlockId() {
        return blockId;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public Integer getNumber() {
        return number;
    }
    public int getDisplayOrder() { return displayOrder; }
    public String getMapAssetUri() { return mapAssetUri; }

    public String getStatus() {
        return status;
    }
    public void update(String name, Integer number, int displayOrder) { this.name = name; this.number = number; this.displayOrder = displayOrder; }
    public void changeStatus(String status) { this.status = status; }
}
