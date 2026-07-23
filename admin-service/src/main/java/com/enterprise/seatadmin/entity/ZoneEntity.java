package com.enterprise.seatadmin.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "zones")
public class ZoneEntity extends BaseEntity {
    @Column(name = "floor_id", nullable = false)
    UUID floorId;
    @Column(name = "zone_code", nullable = false, length = 32)
    String code;
    @Column(nullable = false, length = 100)
    String name;
    @Column(name = "zone_type", nullable = false, length = 24)
    String type;
    @Column(nullable = false, length = 16)
    String status = "ACTIVE";

    protected ZoneEntity() {
    }

    public ZoneEntity(UUID floor, String code, String name, String type) {
        floorId = floor;
        this.code = code;
        this.name = name;
        this.type = type;
    }

    public UUID getFloorId() {
        return floorId;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getType() {
        return type;
    }

    public String getStatus() {
        return status;
    }
    public void update(String name, String type) { this.name = name; this.type = type; }
    public void changeStatus(String status) { this.status = status; }
}
