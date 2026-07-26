package com.enterprise.seatadmin.service;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.jdbc.core.namedparam.*;
import org.springframework.stereotype.Service;

import java.util.*;
import java.nio.ByteBuffer;

@Service
public class CapacityService {
    private final NamedParameterJdbcTemplate jdbc;

    public CapacityService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record CapacityRow(UUID locationId, String locationName, UUID facilityId, String facilityName,
                              String facilityType,
                              UUID blockId, String blockName, UUID floorId, String floorName, UUID zoneId,
                              String zoneName,
                              String zoneType, long totalSeats, long activeSeats, long bookableSeats,
                              long maintenanceSeats, long inactiveSeats) {
    }

    @Cacheable(cacheNames = "capacityFilters", key = "#locationId+'|'+#facilityId+'|'+#blockId+'|'+#floorId+'|'+#zoneId")
    public List<CapacityRow> byZone(UUID locationId, UUID facilityId, UUID blockId, UUID floorId, UUID zoneId) {
        String sql = """
                SELECT l.id location_id,l.name location_name,st.id facility_id,st.name facility_name,st.facility_type,
                       b.id block_id,b.name block_name,f.id floor_id,f.name floor_name,z.id zone_id,
                       COALESCE(z.name,'Unzoned') zone_name,COALESCE(z.zone_type,'GENERAL') zone_type,
                       COUNT(s.id) total_seats,SUM(s.status='ACTIVE') active_seats,SUM(s.status='ACTIVE' AND s.bookable=TRUE) bookable_seats,
                       SUM(s.status='MAINTENANCE') maintenance_seats,SUM(s.status IN ('INACTIVE','RETIRED')) inactive_seats
                FROM locations l JOIN sites st ON st.location_id=l.id JOIN blocks b ON b.site_id=st.id
                JOIN floors f ON f.block_id=b.id JOIN seats s ON s.floor_id=f.id LEFT JOIN zones z ON z.id=s.zone_id
                WHERE l.status='ACTIVE' AND st.status='ACTIVE' AND b.status='ACTIVE' AND f.status='ACTIVE'
                  AND (z.id IS NULL OR z.status='ACTIVE')
                  AND (:locationId IS NULL OR l.id=:locationId) AND (:facilityId IS NULL OR st.id=:facilityId)
                  AND (:blockId IS NULL OR b.id=:blockId) AND (:floorId IS NULL OR f.id=:floorId) AND (:zoneId IS NULL OR z.id=:zoneId)
                GROUP BY l.id,l.name,st.id,st.name,st.facility_type,b.id,b.name,f.id,f.name,z.id,z.name,z.zone_type
                ORDER BY l.name,st.name,b.name,f.display_order,z.name
                """;
        var p = new MapSqlParameterSource().addValue("locationId", uuidBytes(locationId)).addValue("facilityId", uuidBytes(facilityId)).addValue("blockId", uuidBytes(blockId)).addValue("floorId", uuidBytes(floorId)).addValue("zoneId", uuidBytes(zoneId));
        return jdbc.query(sql, p, (rs, n) -> new CapacityRow(uuid(rs.getBytes("location_id")), rs.getString("location_name"), uuid(rs.getBytes("facility_id")), rs.getString("facility_name"), rs.getString("facility_type"), uuid(rs.getBytes("block_id")), rs.getString("block_name"), uuid(rs.getBytes("floor_id")), rs.getString("floor_name"), uuid(rs.getBytes("zone_id")), rs.getString("zone_name"), rs.getString("zone_type"), rs.getLong("total_seats"), rs.getLong("active_seats"), rs.getLong("bookable_seats"), rs.getLong("maintenance_seats"), rs.getLong("inactive_seats")));
    }

    private byte[] uuidBytes(UUID value) {
        if (value == null) return null;
        return ByteBuffer.allocate(16).putLong(value.getMostSignificantBits()).putLong(value.getLeastSignificantBits()).array();
    }

    private UUID uuid(byte[] value) {
        if (value == null) return null;
        ByteBuffer bytes = ByteBuffer.wrap(value);
        return new UUID(bytes.getLong(), bytes.getLong());
    }
}
