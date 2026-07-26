package com.enterprise.seatadmin.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "zone_layouts")
public class ZoneLayoutEntity extends BaseEntity {
    @Column(name = "zone_id", nullable = false, unique = true)
    UUID zoneId;
    @Column(name = "schema_version", nullable = false)
    int schemaVersion;
    @Column(name = "coordinate_system", nullable = false, length = 24)
    String coordinateSystem;
    @Lob
    @Column(name = "geometry_json", nullable = false, columnDefinition = "json")
    String geometryJson;
    @Column(nullable = false, length = 16)
    String status = "ACTIVE";

    protected ZoneLayoutEntity() {}

    public ZoneLayoutEntity(UUID zoneId, int schemaVersion, String coordinateSystem, String geometryJson) {
        this.zoneId = zoneId;
        this.schemaVersion = schemaVersion;
        this.coordinateSystem = coordinateSystem;
        this.geometryJson = geometryJson;
    }

    public UUID getZoneId() { return zoneId; }
    public int getSchemaVersion() { return schemaVersion; }
    public String getCoordinateSystem() { return coordinateSystem; }
    public String getGeometryJson() { return geometryJson; }
    public String getStatus() { return status; }

    public void update(int schemaVersion, String coordinateSystem, String geometryJson) {
        this.schemaVersion = schemaVersion;
        this.coordinateSystem = coordinateSystem;
        this.geometryJson = geometryJson;
        status = "ACTIVE";
    }
}
