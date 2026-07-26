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
    @Column(name = "map_x")
    Double mapX;
    @Column(name = "map_y")
    Double mapY;
    @Column(name = "map_width")
    Double mapWidth;
    @Column(name = "map_height")
    Double mapHeight;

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
    public Double getMapX() { return mapX; }
    public Double getMapY() { return mapY; }
    public Double getMapWidth() { return mapWidth; }
    public Double getMapHeight() { return mapHeight; }
    public void updateMapBoundary(Double x, Double y, Double width, Double height) {
        mapX = x; mapY = y; mapWidth = width; mapHeight = height;
    }
    public void update(String name, String type) { this.name = name; this.type = type; }
    public void changeStatus(String status) { this.status = status; }
}
