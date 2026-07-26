package com.enterprise.seatadmin.service;

import com.enterprise.seatadmin.common.*;
import com.enterprise.seatadmin.entity.*;
import com.enterprise.seatadmin.repository.*;
import org.springframework.cache.annotation.*;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

import static com.enterprise.seatadmin.dto.WorkplaceModels.*;

@Service
public class WorkplaceService {
    private final LocationRepository locations;
    private final FacilityRepository facilities;
    private final BlockRepository blocks;
    private final FloorRepository floors;
    private final ZoneRepository zones;
    private final SeatRepository seats;

    public WorkplaceService(LocationRepository l, FacilityRepository s, BlockRepository b, FloorRepository f, ZoneRepository z, SeatRepository seats) {
        locations = l;
        facilities = s;
        blocks = b;
        floors = f;
        zones = z;
        this.seats = seats;
    }

    @Transactional
    @CacheEvict(cacheNames = "locations", allEntries = true)
    public ResourceView createLocation(UUID org, LocationRequest r) {
        return location(locations.save(new LocationEntity(org, r.code(), r.name(), r.city(), r.state(), r.countryCode(), r.timezone())));
    }

    @Transactional(readOnly = true)
    public PageResponse<ResourceView> locations(UUID org, Pageable p) {
        return PageResponse.from(locations.findByOrganizationIdAndStatusNot(org, "DELETED", p).map(this::location));
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "locations", key = "#id")
    public ResourceView location(UUID id) {
        return location(locationEntity(id));
    }

    @Transactional
    @Caching(evict = {@CacheEvict(cacheNames = "locations", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public ResourceView updateLocation(UUID id, LocationUpdateRequest r, long version) {
        LocationEntity e = locationEntity(id); checkVersion(e.getVersion(), version);
        e.update(r.name(), r.city(), r.state(), r.countryCode(), r.timezone()); return location(e);
    }

    @Transactional
    @Caching(evict = {@CacheEvict(cacheNames = "locations", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public ResourceView changeLocationStatus(UUID id, String status, long version) { LocationEntity e = locationEntity(id); checkVersion(e.getVersion(), version); e.changeStatus(status); return location(e); }
    @Transactional @Caching(evict = {@CacheEvict(cacheNames = "locations", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public ResourceView deleteLocation(UUID id, long version) { return changeLocationStatus(id, "DELETED", version); }

    @Transactional
    @Caching(evict = {@CacheEvict(cacheNames = "facilities", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public ResourceView createFacility(UUID locationId, FacilityRequest r) {
        locationEntity(locationId);
        if (r.validFrom() != null && r.validTo() != null && r.validTo().isBefore(r.validFrom()))
            throw new Exceptions.BusinessRule("validTo cannot be before validFrom");
        return facility(facilities.save(new FacilityEntity(r.organizationId(), locationId, r.code(), r.name(), r.type(), r.providerName(), r.timezone(), r.validFrom(), r.validTo())));
    }

    @Transactional(readOnly = true)
    public PageResponse<ResourceView> facilities(UUID location, Pageable p) {
        return PageResponse.from(facilities.findByLocationIdAndStatusNot(location, "DELETED", p).map(this::facility));
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "facilities", key = "#id")
    public ResourceView facility(UUID id) {
        return facility(facilityEntity(id));
    }

    @Transactional
    @Caching(evict = {@CacheEvict(cacheNames = "facilities", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public ResourceView updateFacility(UUID id, FacilityUpdateRequest r, long version) {
        if (r.validFrom() != null && r.validTo() != null && r.validTo().isBefore(r.validFrom())) throw new Exceptions.BusinessRule("validTo cannot be before validFrom");
        FacilityEntity e = facilityEntity(id); checkVersion(e.getVersion(), version); e.update(r.name(), r.type(), r.providerName(), r.timezone(), r.validFrom(), r.validTo()); return facility(e);
    }

    @Transactional
    @Caching(evict = {@CacheEvict(cacheNames = "facilities", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public ResourceView changeFacilityStatus(UUID id, String status, long version) { FacilityEntity e = facilityEntity(id); checkVersion(e.getVersion(), version); e.changeStatus(status); return facility(e); }
    @Transactional @Caching(evict = {@CacheEvict(cacheNames = "facilities", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public ResourceView deleteFacility(UUID id, long version) {
        if (facilities.countActiveAllocations(id) > 0)
            throw new Exceptions.BusinessRule("Release all active project allocations before deleting this facility");
        return changeFacilityStatus(id, "DELETED", version);
    }

    @Transactional
    public ResourceView createBlock(UUID facilityId, BlockRequest r) {
        facilityEntity(facilityId);
        return block(blocks.save(new BlockEntity(facilityId, r.code(), r.name(), r.buildingName())));
    }

    @Transactional(readOnly = true)
    public List<ResourceView> blocks(UUID site) {
        return blocks.findByFacilityIdAndStatusNot(site, "DELETED").stream().map(this::block).toList();
    }

    @Transactional
    @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView updateBlock(UUID id, BlockUpdateRequest r, long version) { BlockEntity e = blockEntity(id); checkVersion(e.getVersion(), version); e.update(r.name(), r.buildingName()); return block(e); }

    @Transactional
    @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView changeBlockStatus(UUID id, String status, long version) { BlockEntity e = blockEntity(id); checkVersion(e.getVersion(), version); e.changeStatus(status); return block(e); }
    @Transactional @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView deleteBlock(UUID id, long version) { return changeBlockStatus(id, "DELETED", version); }

    @Transactional
    public ResourceView createFloor(UUID blockId, FloorRequest r) {
        blockEntity(blockId);
        return floor(floors.save(new FloorEntity(r.facilityId(), blockId, r.code(), r.name(), r.floorNumber(), r.displayOrder())));
    }

    @Transactional(readOnly = true)
    public List<ResourceView> floors(UUID block) {
        return floors.findByBlockIdAndStatusNotOrderByDisplayOrder(block, "DELETED").stream().map(this::floor).toList();
    }

    @Transactional
    @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView updateFloor(UUID id, FloorUpdateRequest r, long version) { FloorEntity e = floorEntity(id); checkVersion(e.getVersion(), version); e.update(r.name(), r.floorNumber(), r.displayOrder()); return floor(e); }

    @Transactional
    @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView changeFloorStatus(UUID id, String status, long version) { FloorEntity e = floorEntity(id); checkVersion(e.getVersion(), version); e.changeStatus(status); return floor(e); }
    @Transactional @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView deleteFloor(UUID id, long version) { return changeFloorStatus(id, "DELETED", version); }

    @Transactional
    public ResourceView createZone(UUID floorId, ZoneRequest r) {
        floorEntity(floorId);
        return zone(zones.save(new ZoneEntity(floorId, r.code(), r.name(), r.type())));
    }

    @Transactional(readOnly = true)
    public List<ResourceView> zones(UUID floor) {
        return zones.findByFloorIdAndStatusNot(floor, "DELETED").stream().map(this::zone).toList();
    }

    @Transactional
    @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView updateZone(UUID id, ZoneUpdateRequest r, long version) { ZoneEntity e = zoneEntity(id); checkVersion(e.getVersion(), version); e.update(r.name(), r.type()); return zone(e); }

    @Transactional
    @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView updateZoneMapBoundary(UUID id, ZoneMapBoundaryRequest request, long version) {
        if (request.x() + request.width() > 100 || request.y() + request.height() > 100)
            throw new Exceptions.BusinessRule("Zone boundary must stay inside the floor map");
        ZoneEntity e = zoneEntity(id);
        checkVersion(e.getVersion(), version);
        e.updateMapBoundary(request.x(), request.y(), request.width(), request.height());
        return zone(e);
    }

    @Transactional
    @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView changeZoneStatus(UUID id, String status, long version) { ZoneEntity e = zoneEntity(id); checkVersion(e.getVersion(), version); e.changeStatus(status); return zone(e); }
    @Transactional @CacheEvict(cacheNames = "capacityFilters", allEntries = true)
    public ResourceView deleteZone(UUID id, long version) { return changeZoneStatus(id, "DELETED", version); }

    @Transactional
    @Caching(evict = {@CacheEvict(cacheNames = "seatClassification", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public SeatView createSeat(SeatRequest r) {
        requireActiveHierarchy(r.floorId());
        if (seats.existsByFacilityIdAndNumber(r.facilityId(), r.seatNumber()))
            throw new Exceptions.Conflict("Seat number already exists in this facility");
        return seat(seats.save(new SeatEntity(r.organizationId(), r.facilityId(), r.floorId(), r.zoneId(), r.seatNumber(), r.seatCode(), r.qrIdentifier(), r.seatType(), r.x(), r.y())));
    }

    @Transactional
    public List<SeatView> bulkCreate(BulkSeatRequest r, boolean preview) {
        if (r.endNumber() < r.startNumber())
            throw new Exceptions.BusinessRule("endNumber cannot be lower than startNumber");
        if (r.endNumber() - r.startNumber() + 1 > 5000)
            throw new Exceptions.BusinessRule("A bulk request cannot exceed 5000 seats");
        requireActiveHierarchy(r.floorId());
        List<SeatEntity> batch = new ArrayList<>();
        for (int n = r.startNumber(); n <= r.endNumber(); n++) {
            String number = Integer.toString(n);
            if (seats.existsByFacilityIdAndNumber(r.facilityId(), number))
                throw new Exceptions.Conflict("Seat " + number + " already exists");
            batch.add(new SeatEntity(r.organizationId(), r.facilityId(), r.floorId(), r.zoneId(), number, r.codePrefix() + String.format("%03d", n), null, r.seatType(), null, null));
        }
        if (!preview) seats.saveAll(batch);
        return batch.stream().map(this::seat).toList();
    }

    @Transactional(readOnly = true)
    public SeatNumberAvailability seatNumberAvailability(UUID facilityId, int requestedCount) {
        if (requestedCount < 1 || requestedCount > 5000)
            throw new Exceptions.BusinessRule("requestedCount must be between 1 and 5000");
        SortedSet<Integer> occupied = seats.numbersByFacilityId(facilityId).stream()
                .map(number -> {
                    try { return Integer.valueOf(number); }
                    catch (NumberFormatException ignored) { return null; }
                })
                .filter(Objects::nonNull).filter(number -> number > 0)
                .collect(java.util.stream.Collectors.toCollection(TreeSet::new));
        int start = 1;
        while (true) {
            boolean free = true;
            for (int number = start; number < start + requestedCount; number++) {
                if (occupied.contains(number)) { free = false; start = number + 1; break; }
            }
            if (free) break;
        }
        int highest = occupied.isEmpty() ? 0 : occupied.last();
        List<String> gaps = new ArrayList<>();
        int gapStart = -1;
        for (int number = 1; number <= highest + requestedCount; number++) {
            boolean free = !occupied.contains(number);
            if (free && gapStart < 0) gapStart = number;
            if ((!free || number == highest + requestedCount) && gapStart >= 0) {
                int end = free && number == highest + requestedCount ? number : number - 1;
                gaps.add(range(gapStart, end)); gapStart = -1;
                if (gaps.size() == 5) break;
            }
        }
        return new SeatNumberAvailability(occupied.size(), occupied.isEmpty() ? null : occupied.last(),
                start, start + requestedCount - 1, ranges(occupied), gaps);
    }

    private List<String> ranges(SortedSet<Integer> values) {
        if (values.isEmpty()) return List.of();
        List<String> result = new ArrayList<>(); int start = -1; int previous = -1;
        for (int value : values) {
            if (start < 0) { start = value; previous = value; continue; }
            if (value == previous + 1) { previous = value; continue; }
            result.add(range(start, previous)); start = value; previous = value;
        }
        result.add(range(start, previous));
        return result;
    }

    private String range(int start, int end) { return start == end ? Integer.toString(start) : start + "–" + end; }

    @Transactional(readOnly = true)
    public PageResponse<SeatView> seats(UUID floor, Pageable p) {
        requireActiveHierarchy(floor);
        return PageResponse.from(seats.findByFloorId(floor, p).map(this::seat));
    }

    @Transactional(readOnly = true)
    public SeatView seat(UUID id) {
        return seat(seatEntity(id));
    }

    @Transactional(readOnly = true)
    public SeatView byCode(String code) {
        return seat(seats.findByCode(code).orElseThrow(() -> new Exceptions.NotFound("Seat code not found")));
    }

    @Transactional(readOnly = true)
    public SeatView byQr(String qr) {
        return seat(seats.findByQrIdentifier(qr).orElseThrow(() -> new Exceptions.NotFound("Seat QR identifier not found")));
    }

    @Transactional
    @Caching(evict = {@CacheEvict(cacheNames = "seatClassification", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public SeatView changeSeatStatus(UUID id, String target, long expectedVersion) {
        SeatEntity e = seatEntity(id);
        checkVersion(e.getVersion(), expectedVersion);
        e.changeStatus(target);
        return seat(e);
    }

    @Transactional
    @Caching(evict = {@CacheEvict(cacheNames = "seatClassification", allEntries = true), @CacheEvict(cacheNames = "capacityFilters", allEntries = true)})
    public SeatView changeSeatBookability(UUID id, boolean bookable, long expectedVersion) {
        SeatEntity e = seatEntity(id);
        checkVersion(e.getVersion(), expectedVersion);
        if (bookable && !"ACTIVE".equals(e.getStatus()))
            throw new Exceptions.BusinessRule("Only active seats can be made bookable");
        e.changeBookable(bookable);
        return seat(e);
    }

    @Transactional
    public SeatView updateSeatPosition(UUID id, SeatPositionRequest request, long expectedVersion) {
        SeatEntity e = seatEntity(id);
        checkVersion(e.getVersion(), expectedVersion);
        e.updatePosition(request.x(), request.y());
        return seat(e);
    }

    @Transactional
    public SeatView unmapSeatPosition(UUID id, long expectedVersion) {
        SeatEntity e = seatEntity(id);
        checkVersion(e.getVersion(), expectedVersion);
        e.updatePosition(null, null);
        return seat(e);
    }

    @Transactional
    public SeatView updateSeatAmenities(UUID id, SeatAmenitiesRequest request, long expectedVersion) {
        SeatEntity e = seatEntity(id);
        checkVersion(e.getVersion(), expectedVersion);
        try {
            e.updateAmenities(new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(request.amenities()));
        } catch (com.fasterxml.jackson.core.JsonProcessingException ex) {
            throw new IllegalArgumentException("Invalid amenities", ex);
        }
        return seat(e);
    }

    private void checkVersion(long actual, long expected) {
        if (actual != expected) throw new Exceptions.Conflict("Resource was modified by another administrator");
    }

    private LocationEntity locationEntity(UUID id) {
        return locations.findById(id).orElseThrow(() -> new Exceptions.NotFound("Location not found"));
    }

    private FacilityEntity facilityEntity(UUID id) {
        return facilities.findById(id).orElseThrow(() -> new Exceptions.NotFound("Facility not found"));
    }

    private BlockEntity blockEntity(UUID id) {
        return blocks.findById(id).orElseThrow(() -> new Exceptions.NotFound("Block not found"));
    }

    private FloorEntity floorEntity(UUID id) {
        return floors.findById(id).orElseThrow(() -> new Exceptions.NotFound("Floor not found"));
    }

    private ZoneEntity zoneEntity(UUID id) {
        return zones.findById(id).orElseThrow(() -> new Exceptions.NotFound("Zone not found"));
    }

    private void requireActiveHierarchy(UUID floorId) {
        FloorEntity floor = floorEntity(floorId);
        BlockEntity block = blockEntity(floor.getBlockId());
        FacilityEntity facility = facilityEntity(block.getFacilityId());
        LocationEntity location = locationEntity(facility.getLocationId());
        if (!"ACTIVE".equals(location.getStatus()) || !"ACTIVE".equals(facility.getStatus()) ||
                !"ACTIVE".equals(block.getStatus()) || !"ACTIVE".equals(floor.getStatus()))
            throw new Exceptions.BusinessRule("Seats are unavailable because their workplace hierarchy is inactive");
    }

    private SeatEntity seatEntity(UUID id) {
        return seats.findById(id).orElseThrow(() -> new Exceptions.NotFound("Seat not found"));
    }

    private ResourceView location(LocationEntity e) {
        Map<String,Object> attributes = new HashMap<>(); attributes.put("city", e.getCity()); attributes.put("state", e.getState()); attributes.put("countryCode", e.getCountryCode()); attributes.put("timezone", e.getTimezone());
        return new ResourceView(e.getId(), e.getCode(), e.getName(), "LOCATION", e.getStatus(), e.getVersion(), attributes);
    }

    private ResourceView facility(FacilityEntity e) {
        Map<String,Object> attributes = new HashMap<>(); attributes.put("locationId", e.getLocationId()); attributes.put("timezone", e.getTimezone()); attributes.put("providerName", e.getProviderName()); attributes.put("validFrom", e.getValidFrom()); attributes.put("validTo", e.getValidTo());
        return new ResourceView(e.getId(), e.getCode(), e.getName(), e.getType(), e.getStatus(), e.getVersion(), attributes);
    }

    private ResourceView block(BlockEntity e) {
        Map<String,Object> attributes = new HashMap<>(); attributes.put("facilityId", e.getFacilityId()); attributes.put("buildingName", e.getBuildingName());
        return new ResourceView(e.getId(), e.getCode(), e.getName(), "BLOCK", e.getStatus(), e.getVersion(), attributes);
    }

    private ResourceView floor(FloorEntity e) {
        Map<String,Object> attributes = new HashMap<>();
        attributes.put("blockId", e.getBlockId());
        attributes.put("floorNumber", Objects.toString(e.getNumber(), ""));
        attributes.put("displayOrder", e.getDisplayOrder());
        if (e.getMapAssetUri() != null) attributes.put("mapAssetUri", e.getMapAssetUri());
        return new ResourceView(e.getId(), e.getCode(), e.getName(), "FLOOR", e.getStatus(), e.getVersion(), attributes);
    }

    private ResourceView zone(ZoneEntity e) {
        Map<String,Object> attributes = new HashMap<>();
        attributes.put("floorId", e.getFloorId());
        if (e.getMapX() != null) {
            attributes.put("mapX", e.getMapX());
            attributes.put("mapY", e.getMapY());
            attributes.put("mapWidth", e.getMapWidth());
            attributes.put("mapHeight", e.getMapHeight());
        }
        return new ResourceView(e.getId(), e.getCode(), e.getName(), e.getType(), e.getStatus(), e.getVersion(), attributes);
    }

    private SeatView seat(SeatEntity e) {
        return new SeatView(e.getId(), e.getNumber(), e.getCode(), e.getStatus(), e.isBookable(), e.getFacilityId(), e.getFloorId(), e.getZoneId(), e.getX(), e.getY(), e.getRotationDegrees(), e.getFacing(), e.getPodCode(), e.getAmenitiesJson(), e.getVersion());
    }
}
