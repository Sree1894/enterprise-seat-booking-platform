package com.enterprise.seatadmin.service;

import com.enterprise.seatadmin.common.Exceptions;
import com.enterprise.seatadmin.entity.ZoneLayoutEntity;
import com.enterprise.seatadmin.repository.ZoneLayoutRepository;
import com.enterprise.seatadmin.repository.ZoneRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static com.enterprise.seatadmin.dto.WorkplaceModels.ZoneLayoutRequest;
import static com.enterprise.seatadmin.dto.WorkplaceModels.ZoneLayoutView;

@Service
public class ZoneLayoutService {
    private final ZoneRepository zones;
    private final ZoneLayoutRepository layouts;

    public ZoneLayoutService(ZoneRepository zones, ZoneLayoutRepository layouts) {
        this.zones = zones;
        this.layouts = layouts;
    }

    @Transactional(readOnly = true)
    public ZoneLayoutView get(UUID zoneId) {
        return view(layouts.findByZoneIdAndStatus(zoneId, "ACTIVE")
                .orElseThrow(() -> new Exceptions.NotFound("Zone layout not found")));
    }

    @Transactional
    public ZoneLayoutView save(UUID zoneId, ZoneLayoutRequest request, Long expectedVersion) {
        zones.findById(zoneId).orElseThrow(() -> new Exceptions.NotFound("Zone not found"));
        ZoneLayoutEntity layout = layouts.findByZoneId(zoneId)
                .orElseGet(() -> new ZoneLayoutEntity(zoneId, request.schemaVersion(), request.coordinateSystem(), request.geometryJson()));
        if (layout.getId() != null && expectedVersion == null)
            throw new Exceptions.BusinessRule("If-Match is required when updating an existing zone layout");
        if (layout.getId() != null && layout.getVersion() != expectedVersion)
            throw new Exceptions.Conflict("Zone layout was modified by another administrator");
        layout.update(request.schemaVersion(), request.coordinateSystem(), request.geometryJson());
        return view(layouts.save(layout));
    }

    private ZoneLayoutView view(ZoneLayoutEntity entity) {
        return new ZoneLayoutView(entity.getId(), entity.getZoneId(), entity.getSchemaVersion(),
                entity.getCoordinateSystem(), entity.getGeometryJson(), entity.getStatus(), entity.getVersion());
    }
}
