package com.enterprise.seatadmin.service;

import com.enterprise.seatadmin.common.Exceptions;
import com.enterprise.seatadmin.common.UuidV7;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.namedparam.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.ByteBuffer;
import java.sql.Timestamp;
import java.time.*;
import java.util.*;

import static com.enterprise.seatadmin.dto.AllocationModels.*;

@Service
public class ProjectAllocationService {
    private final NamedParameterJdbcTemplate jdbc;
    private final ObjectMapper json;
    public ProjectAllocationService(NamedParameterJdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    @Transactional
    public ProjectView createProject(ProjectRequest request) {
        if (request.startDate()!=null && request.endDate()!=null && request.endDate().isBefore(request.startDate())) throw new Exceptions.BusinessRule("Project end date cannot be before start date");
        String code=request.code().trim().toUpperCase(Locale.ROOT); String name=request.name().trim();
        Integer organization=jdbc.queryForObject("SELECT COUNT(*) FROM organizations WHERE id=:id AND status='ACTIVE'",Map.of("id",bytes(request.organizationId())),Integer.class);
        if(organization==null||organization==0) throw new Exceptions.NotFound("Active organization not found");
        Integer duplicate=jdbc.queryForObject("SELECT COUNT(*) FROM projects WHERE organization_id=:org AND project_code=:code",new MapSqlParameterSource().addValue("org",bytes(request.organizationId())).addValue("code",code),Integer.class);
        if(duplicate!=null&&duplicate>0) throw new Exceptions.Conflict("Project code '"+code+"' already exists in this organization");
        UUID id=UuidV7.generate(); Instant now=Instant.now();
        jdbc.update("INSERT INTO projects(id,organization_id,project_code,name,cost_center,status,start_date,end_date,created_at,updated_at,version) VALUES(:id,:org,:code,:name,:cost,'ACTIVE',:start,:end,:now,:now,0)",
                new MapSqlParameterSource().addValue("id",bytes(id)).addValue("org",bytes(request.organizationId())).addValue("code",code).addValue("name",name).addValue("cost",request.costCenter()).addValue("start",request.startDate()).addValue("end",request.endDate()).addValue("now",Timestamp.from(now)));
        return new ProjectView(id,request.organizationId(),code,name,request.costCenter(),"ACTIVE",request.startDate(),request.endDate(),0);
    }

    @Transactional(readOnly=true)
    public List<ProjectView> projects(UUID organizationId) {
        return jdbc.query("SELECT * FROM projects WHERE organization_id=:org AND status<>'CLOSED' ORDER BY name", Map.of("org",bytes(organizationId)), (rs,n)->new ProjectView(uuid(rs.getBytes("id")),uuid(rs.getBytes("organization_id")),rs.getString("project_code"),rs.getString("name"),rs.getString("cost_center"),rs.getString("status"),rs.getObject("start_date",LocalDate.class),rs.getObject("end_date",LocalDate.class),rs.getLong("version")));
    }

    @Transactional(readOnly=true)
    public AllocationPreview preview(UUID projectId, AllocationRequest request) {
        validateRequest(projectId,request);
        List<byte[]> ids=request.seatIds().stream().distinct().map(this::bytes).toList();
        MapSqlParameterSource p=baseParams(request,ids);
        List<String> unavailable=jdbc.queryForList("""
                SELECT s.seat_code FROM seats s JOIN floors f ON f.id=s.floor_id JOIN blocks b ON b.id=f.block_id
                JOIN sites st ON st.id=s.site_id JOIN locations l ON l.id=st.location_id LEFT JOIN zones z ON z.id=s.zone_id
                WHERE s.id IN (:seatIds) AND (s.site_id<>:siteId OR s.status<>'ACTIVE' OR s.bookable=FALSE OR l.status<>'ACTIVE' OR st.status<>'ACTIVE' OR b.status<>'ACTIVE' OR f.status<>'ACTIVE' OR (z.id IS NOT NULL AND z.status<>'ACTIVE'))
                """,p,String.class);
        List<String> conflicts=jdbc.queryForList("""
                SELECT s.seat_code FROM project_allocation_seats pas JOIN project_allocations pa ON pa.id=pas.allocation_id JOIN seats s ON s.id=pas.seat_id
                WHERE pas.seat_id IN (:seatIds) AND pas.released_at IS NULL AND pa.status='ACTIVE'
                  AND pa.effective_from<=COALESCE(:effectiveTo,'9999-12-31') AND (pa.effective_to IS NULL OR pa.effective_to>=:effectiveFrom)
                """,p,String.class);
        return new AllocationPreview(unavailable.isEmpty()&&conflicts.isEmpty(),ids.size(),conflicts,unavailable);
    }

    @Transactional
    public AllocationView allocate(UUID projectId, AllocationRequest request, String principal) {
        jdbc.queryForList("SELECT id FROM seats WHERE id IN (:ids) FOR UPDATE", Map.of("ids",request.seatIds().stream().map(this::bytes).toList()), byte[].class);
        AllocationPreview preview=preview(projectId,request);
        if(!preview.unavailableSeatCodes().isEmpty()) throw new Exceptions.BusinessRule("Some selected seats are unavailable: "+String.join(", ",preview.unavailableSeatCodes()));
        if(!preview.conflictingSeatCodes().isEmpty()) throw new Exceptions.Conflict("Seats already allocated for the effective period: "+String.join(", ",preview.conflictingSeatCodes()));
        UUID id=UuidV7.generate(); Instant now=Instant.now(); List<UUID> seatIds=request.seatIds().stream().distinct().toList();
        var p=new MapSqlParameterSource().addValue("id",bytes(id)).addValue("project",bytes(projectId)).addValue("site",bytes(request.facilityId())).addValue("type",request.allocationType()).addValue("total",seatIds.size()).addValue("from",request.effectiveFrom()).addValue("to",request.effectiveTo()).addValue("reason",request.reason()).addValue("principal",principal).addValue("now",Timestamp.from(now));
        jdbc.update("INSERT INTO project_allocations(id,project_id,site_id,allocation_type,total_seats,effective_from,effective_to,status,change_reason,created_by,created_at,updated_at,version) VALUES(:id,:project,:site,:type,:total,:from,:to,'ACTIVE',:reason,:principal,:now,:now,0)",p);
        SqlParameterSource[] batch=seatIds.stream().map(seatId->new MapSqlParameterSource().addValue("allocation",bytes(id)).addValue("seat",bytes(seatId)).addValue("now",Timestamp.from(now)).addValue("principal",principal)).toArray(SqlParameterSource[]::new);
        jdbc.batchUpdate("INSERT INTO project_allocation_seats(allocation_id,seat_id,assigned_at,assigned_by) VALUES(:allocation,:seat,:now,:principal)",batch);
        AllocationView result = allocation(id);
        allocationEvent("ProjectAllocationCreated", result, request.reason());
        return result;
    }

    @Transactional(readOnly=true)
    public List<AllocationView> allocations(UUID projectId) {
        return jdbc.query("""
                SELECT pa.*,p.project_code,p.name project_name,st.name facility_name,GROUP_CONCAT(s.seat_code ORDER BY s.seat_number SEPARATOR ',') seat_codes
                FROM project_allocations pa JOIN projects p ON p.id=pa.project_id JOIN sites st ON st.id=pa.site_id
                LEFT JOIN project_allocation_seats pas ON pas.allocation_id=pa.id AND pas.released_at IS NULL LEFT JOIN seats s ON s.id=pas.seat_id
                WHERE pa.project_id=:project GROUP BY pa.id,p.project_code,p.name,st.name ORDER BY pa.created_at DESC
                """,Map.of("project",bytes(projectId)),(rs,n)->view(rs));
    }

    @Transactional(readOnly=true)
    public List<AllocationSeatView> allocationSeats(UUID allocationId) {
        allocation(allocationId);
        return jdbc.query("""
                SELECT s.id,s.seat_code,s.seat_number,COALESCE(z.name,'Unzoned') zone_name,
                       pas.released_at,pas.release_reason
                FROM project_allocation_seats pas JOIN seats s ON s.id=pas.seat_id
                LEFT JOIN zones z ON z.id=s.zone_id WHERE pas.allocation_id=:id
                ORDER BY pas.released_at IS NOT NULL,s.seat_number
                """,Map.of("id",bytes(allocationId)),(rs,n)->new AllocationSeatView(uuid(rs.getBytes("id")),
                rs.getString("seat_code"),rs.getString("seat_number"),rs.getString("zone_name"),
                rs.getTimestamp("released_at")!=null,rs.getTimestamp("released_at")==null?null:rs.getTimestamp("released_at").toInstant(),
                rs.getString("release_reason")));
    }

    @Transactional
    public AllocationView releaseSeats(UUID id,SeatReleaseRequest request,long version) {
        AllocationView existing=allocation(id);
        if(existing.version()!=version) throw new Exceptions.Conflict("Allocation was modified by another administrator");
        if(existing.status().equals("CANCELLED")) throw new Exceptions.BusinessRule("Allocation is already closed");
        List<UUID> distinct=request.seatIds().stream().distinct().toList();
        if(distinct.size()!=request.seatIds().size()) throw new Exceptions.BusinessRule("Seat release contains duplicates");
        var ids=distinct.stream().map(this::bytes).toList();
        Integer active=jdbc.queryForObject("SELECT COUNT(*) FROM project_allocation_seats WHERE allocation_id=:allocation AND seat_id IN (:ids) AND released_at IS NULL",
                new MapSqlParameterSource().addValue("allocation",bytes(id)).addValue("ids",ids),Integer.class);
        if(active==null||active!=distinct.size()) throw new Exceptions.BusinessRule("One or more selected seats are not active in this allocation");
        Instant now=Instant.now(); var params=new MapSqlParameterSource().addValue("allocation",bytes(id)).addValue("ids",ids)
                .addValue("now",Timestamp.from(now)).addValue("reason",request.reason().trim());
        jdbc.update("UPDATE project_allocation_seats SET released_at=:now,release_reason=:reason WHERE allocation_id=:allocation AND seat_id IN (:ids) AND released_at IS NULL",params);
        Integer remaining=jdbc.queryForObject("SELECT COUNT(*) FROM project_allocation_seats WHERE allocation_id=:id AND released_at IS NULL",Map.of("id",bytes(id)),Integer.class);
        int remainingSeats=remaining==null?0:remaining;
        int changed=jdbc.update("UPDATE project_allocations SET total_seats=:remaining,status=CASE WHEN :remaining=0 THEN 'CANCELLED' ELSE status END,change_reason=:reason,updated_at=:now,version=version+1 WHERE id=:id AND version=:version",
                new MapSqlParameterSource().addValue("remaining",remainingSeats).addValue("reason",request.reason().trim()).addValue("now",Timestamp.from(now)).addValue("id",bytes(id)).addValue("version",version));
        if(changed==0) throw new Exceptions.Conflict("Allocation was modified by another administrator");
        AllocationView result = allocation(id);
        allocationEvent(remainingSeats == 0 ? "ProjectAllocationInactive" : "ProjectAllocationModified",
                result, request.reason());
        return result;
    }

    @Transactional
    public AllocationView release(UUID id,String reason,long version) {
        AllocationView existing=allocation(id); if(existing.version()!=version) throw new Exceptions.Conflict("Allocation was modified by another administrator");
        Instant now=Instant.now(); int changed=jdbc.update("UPDATE project_allocations SET status='CANCELLED',total_seats=0,change_reason=:reason,updated_at=:now,version=version+1 WHERE id=:id AND version=:version",new MapSqlParameterSource().addValue("reason",reason).addValue("now",Timestamp.from(now)).addValue("id",bytes(id)).addValue("version",version));
        if(changed==0) throw new Exceptions.Conflict("Allocation was modified by another administrator");
        jdbc.update("UPDATE project_allocation_seats SET released_at=:now,release_reason=:reason WHERE allocation_id=:id AND released_at IS NULL",new MapSqlParameterSource().addValue("now",Timestamp.from(now)).addValue("reason",reason).addValue("id",bytes(id)));
        AllocationView result = allocation(id);
        allocationEvent("ProjectAllocationInactive", result, reason);
        return result;
    }

    private void validateRequest(UUID projectId,AllocationRequest r){
        if(r.effectiveTo()!=null&&r.effectiveTo().isBefore(r.effectiveFrom())) throw new Exceptions.BusinessRule("effectiveTo cannot be before effectiveFrom");
        Integer project=jdbc.queryForObject("SELECT COUNT(*) FROM projects WHERE id=:id AND status='ACTIVE'",Map.of("id",bytes(projectId)),Integer.class); if(project==null||project==0) throw new Exceptions.NotFound("Active project not found");
        if(r.seatIds().stream().distinct().count()!=r.seatIds().size()) throw new Exceptions.BusinessRule("Seat selection contains duplicates");
        Map<String,Object> ids=Map.of("ids",r.seatIds().stream().map(this::bytes).toList(),"project",bytes(projectId));
        Integer seats=jdbc.queryForObject("SELECT COUNT(*) FROM seats WHERE id IN (:ids)",ids,Integer.class); if(seats==null||seats!=r.seatIds().size()) throw new Exceptions.BusinessRule("One or more selected seats do not exist");
        Integer sameOrg=jdbc.queryForObject("SELECT COUNT(*) FROM seats s JOIN projects p ON p.id=:project WHERE s.id IN (:ids) AND s.organization_id=p.organization_id",ids,Integer.class); if(sameOrg==null||sameOrg!=r.seatIds().size()) throw new Exceptions.BusinessRule("Selected seats and project must belong to the same organization");
    }
    private MapSqlParameterSource baseParams(AllocationRequest r,List<byte[]> ids){return new MapSqlParameterSource().addValue("seatIds",ids).addValue("siteId",bytes(r.facilityId())).addValue("effectiveFrom",r.effectiveFrom()).addValue("effectiveTo",r.effectiveTo());}
    private AllocationView allocation(UUID id){return jdbc.query("""
            SELECT pa.*,p.project_code,p.name project_name,st.name facility_name,
                   GROUP_CONCAT(s.seat_code ORDER BY s.seat_number SEPARATOR ',') seat_codes
            FROM project_allocations pa JOIN projects p ON p.id=pa.project_id JOIN sites st ON st.id=pa.site_id
            LEFT JOIN project_allocation_seats pas ON pas.allocation_id=pa.id AND pas.released_at IS NULL
            LEFT JOIN seats s ON s.id=pas.seat_id WHERE pa.id=:id
            GROUP BY pa.id,p.project_code,p.name,st.name
            """,Map.of("id",bytes(id)),rs->{if(!rs.next())throw new Exceptions.NotFound("Allocation not found");return view(rs);});}
    private AllocationView view(java.sql.ResultSet rs)throws java.sql.SQLException{String codes=rs.getString("seat_codes");return new AllocationView(uuid(rs.getBytes("id")),uuid(rs.getBytes("project_id")),rs.getString("project_code"),rs.getString("project_name"),uuid(rs.getBytes("site_id")),rs.getString("facility_name"),rs.getString("allocation_type"),rs.getInt("total_seats"),rs.getObject("effective_from",LocalDate.class),rs.getObject("effective_to",LocalDate.class),rs.getString("status"),codes==null?List.of():List.of(codes.split(",")),rs.getString("created_by"),rs.getLong("version"));}
    private void allocationEvent(String eventType, AllocationView allocation, String reason) {
        UUID eventId = UuidV7.generate();
        Instant now = Instant.now();
        List<String> recipients = jdbc.queryForList("""
                SELECT email FROM project_members
                WHERE project_id=:project AND status='ACTIVE' ORDER BY employee_id
                """, Map.of("project", bytes(allocation.projectId())), String.class);
        Map<String,Object> payload = new LinkedHashMap<>();
        payload.put("eventId", eventId);
        payload.put("eventType", eventType);
        payload.put("occurredAt", now);
        payload.put("recipientEmails", recipients);
        payload.put("allocationId", allocation.id());
        payload.put("projectId", allocation.projectId());
        payload.put("projectCode", allocation.projectCode());
        payload.put("projectName", allocation.projectName());
        payload.put("facilityName", allocation.facilityName());
        payload.put("allocationType", allocation.allocationType());
        payload.put("seatCodes", allocation.seatCodes());
        payload.put("effectiveFrom", allocation.effectiveFrom());
        payload.put("effectiveTo", allocation.effectiveTo());
        payload.put("status", allocation.status());
        payload.put("reason", reason);
        try {
            jdbc.update("""
                    INSERT INTO admin_outbox_events(id,aggregate_id,event_type,payload,created_at)
                    VALUES(:id,:aggregate,:type,:payload,:created)
                    """, new MapSqlParameterSource()
                    .addValue("id", bytes(eventId)).addValue("aggregate", bytes(allocation.id()))
                    .addValue("type", eventType).addValue("payload", json.writeValueAsString(payload))
                    .addValue("created", Timestamp.from(now)));
        } catch (JacksonException ex) {
            throw new IllegalStateException("Could not serialize allocation event", ex);
        }
    }
    private byte[] bytes(UUID value){return ByteBuffer.allocate(16).putLong(value.getMostSignificantBits()).putLong(value.getLeastSignificantBits()).array();}
    private UUID uuid(byte[] value){ByteBuffer b=ByteBuffer.wrap(value);return new UUID(b.getLong(),b.getLong());}
}
