package com.enterprise.seatadmin.service;

import com.enterprise.seatadmin.common.PageResponse;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.time.LocalDate;
import java.nio.ByteBuffer;

import static com.enterprise.seatadmin.dto.WorkplaceModels.SeatInventoryView;

@Service
public class SeatInventoryService {
    private final NamedParameterJdbcTemplate jdbc;

    public SeatInventoryService(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    public PageResponse<SeatInventoryView> search(UUID locationId, UUID facilityId, UUID blockId, UUID floorId,
            UUID zoneId, String zoneType, String status, Boolean bookable, String allocationStatus, UUID projectId,
            LocalDate allocationDate, LocalDate allocationFrom, LocalDate allocationTo, String query, int page, int size) {
        LocalDate periodFrom = allocationFrom == null ? allocationDate : allocationFrom;
        LocalDate periodTo = allocationFrom == null ? allocationDate : allocationTo;
        String filters = """
                FROM seats s JOIN floors f ON f.id=s.floor_id JOIN blocks b ON b.id=f.block_id
                JOIN sites st ON st.id=s.site_id JOIN locations l ON l.id=st.location_id
                LEFT JOIN zones z ON z.id=s.zone_id
                LEFT JOIN (project_allocation_seats pas JOIN project_allocations pa ON pa.id=pas.allocation_id
                  AND pa.status='ACTIVE' AND pa.effective_from<=COALESCE(:periodTo,'9999-12-31')
                  AND (pa.effective_to IS NULL OR pa.effective_to>=:periodFrom)) ON pas.seat_id=s.id AND pas.released_at IS NULL
                LEFT JOIN projects p ON p.id=pa.project_id
                WHERE l.status<>'DELETED' AND st.status<>'DELETED' AND b.status<>'DELETED' AND f.status<>'DELETED'
                  AND (z.id IS NULL OR z.status<>'DELETED')
                  AND (:locationId IS NULL OR l.id=:locationId) AND (:facilityId IS NULL OR st.id=:facilityId)
                  AND (:blockId IS NULL OR b.id=:blockId) AND (:floorId IS NULL OR f.id=:floorId)
                  AND (:zoneId IS NULL OR z.id=:zoneId) AND (:zoneType IS NULL OR z.zone_type=:zoneType)
                  AND (:status IS NULL OR (CASE WHEN l.status<>'ACTIVE' OR st.status<>'ACTIVE' OR b.status<>'ACTIVE' OR f.status<>'ACTIVE' OR (z.id IS NOT NULL AND z.status<>'ACTIVE') THEN 'UNAVAILABLE' ELSE s.status END)=:status)
                  AND (:bookable IS NULL OR (s.bookable=TRUE AND s.status='ACTIVE' AND l.status='ACTIVE' AND st.status='ACTIVE' AND b.status='ACTIVE' AND f.status='ACTIVE' AND (z.id IS NULL OR z.status='ACTIVE'))=:bookable)
                  AND (:allocationStatus IS NULL OR (:allocationStatus='ALLOCATED' AND pa.id IS NOT NULL) OR (:allocationStatus='UNALLOCATED' AND pa.id IS NULL))
                  AND (:projectId IS NULL OR p.id=:projectId)
                  AND (:query IS NULL OR LOWER(s.seat_code) LIKE :query OR LOWER(s.seat_number) LIKE :query OR LOWER(COALESCE(p.project_code,'')) LIKE :query OR LOWER(COALESCE(p.name,'')) LIKE :query)
                """;
        var params = new MapSqlParameterSource().addValue("locationId", uuidBytes(locationId)).addValue("facilityId", uuidBytes(facilityId))
                .addValue("blockId", uuidBytes(blockId)).addValue("floorId", uuidBytes(floorId)).addValue("zoneId", uuidBytes(zoneId))
                .addValue("zoneType", blankToNull(zoneType)).addValue("status", blankToNull(status)).addValue("bookable", bookable)
                .addValue("allocationStatus", blankToNull(allocationStatus)).addValue("projectId", uuidBytes(projectId))
                .addValue("periodFrom", periodFrom).addValue("periodTo", periodTo)
                .addValue("query", query == null || query.isBlank() ? null : "%" + query.trim().toLowerCase() + "%")
                .addValue("limit", size).addValue("offset", (long) page * size);
        long total = jdbc.queryForObject("SELECT COUNT(*) " + filters, params, Long.class);
        String sql = """
                SELECT s.id,s.seat_number,s.seat_code,s.seat_type,
                  CASE WHEN l.status<>'ACTIVE' OR st.status<>'ACTIVE' OR b.status<>'ACTIVE' OR f.status<>'ACTIVE' OR (z.id IS NOT NULL AND z.status<>'ACTIVE') THEN 'UNAVAILABLE' ELSE s.status END effective_status,
                  (s.bookable=TRUE AND s.status='ACTIVE' AND l.status='ACTIVE' AND st.status='ACTIVE' AND b.status='ACTIVE' AND f.status='ACTIVE' AND (z.id IS NULL OR z.status='ACTIVE')) effective_bookable,
                  l.id location_id,l.name location_name,st.id facility_id,st.name facility_name,b.id block_id,b.name block_name,
                  f.id floor_id,f.name floor_name,f.map_asset_uri,z.id zone_id,COALESCE(z.name,'Unzoned') zone_name,COALESCE(z.zone_type,'GENERAL') zone_type,
                  CASE WHEN pa.id IS NULL THEN 'UNALLOCATED' ELSE 'ALLOCATED' END allocation_status,
                  p.id project_id,p.project_code,p.name project_name,pa.allocation_type,pa.effective_from allocation_from,pa.effective_to allocation_to,
                  s.x_coordinate,s.y_coordinate,s.rotation_degrees,s.seat_facing,s.pod_code,s.amenities_json,s.version
                """ + filters + " ORDER BY l.name,st.name,b.name,f.display_order,z.name,s.seat_number LIMIT :limit OFFSET :offset";
        List<SeatInventoryView> content = jdbc.query(sql, params, (rs, row) -> {
            String type = rs.getString("zone_type"); String zoneName = rs.getString("zone_name");
            String classification = "ODC".equals(type) ? "ODC · " + zoneName : "GENERAL";
            return new SeatInventoryView(uuid(rs.getBytes("id")), rs.getString("seat_number"), rs.getString("seat_code"),
                    rs.getString("seat_type"), rs.getString("effective_status"), rs.getBoolean("effective_bookable"),
                    uuid(rs.getBytes("location_id")), rs.getString("location_name"), uuid(rs.getBytes("facility_id")),
                    rs.getString("facility_name"), uuid(rs.getBytes("block_id")), rs.getString("block_name"),
                    uuid(rs.getBytes("floor_id")), rs.getString("floor_name"), uuid(rs.getBytes("zone_id")),
                    zoneName, type, classification, rs.getString("allocation_status"), uuid(rs.getBytes("project_id")),
                    rs.getString("project_code"), rs.getString("project_name"), rs.getString("allocation_type"),
                    rs.getObject("allocation_from", LocalDate.class), rs.getObject("allocation_to", LocalDate.class),
                    rs.getObject("x_coordinate", Double.class), rs.getObject("y_coordinate", Double.class),
                    rs.getObject("rotation_degrees", Double.class), rs.getString("seat_facing"), rs.getString("pod_code"),
                    rs.getString("amenities_json"), rs.getString("map_asset_uri"), rs.getLong("version"));
        });
        int totalPages = size == 0 ? 0 : (int) Math.ceil((double) total / size);
        return new PageResponse<>(content, page, size, total, totalPages, page + 1 >= totalPages);
    }

    private String blankToNull(String value) { return value == null || value.isBlank() ? null : value; }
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
