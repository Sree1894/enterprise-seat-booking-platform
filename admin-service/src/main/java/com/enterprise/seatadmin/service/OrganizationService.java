package com.enterprise.seatadmin.service;

import com.enterprise.seatadmin.common.Exceptions;
import com.enterprise.seatadmin.dto.WorkplaceModels.OrganizationRequest;
import com.enterprise.seatadmin.dto.WorkplaceModels.OrganizationUpdateRequest;
import com.enterprise.seatadmin.dto.WorkplaceModels.OrganizationView;
import com.enterprise.seatadmin.entity.OrganizationEntity;
import com.enterprise.seatadmin.repository.OrganizationRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class OrganizationService {
    private final OrganizationRepository organizations;

    public OrganizationService(OrganizationRepository organizations) {
        this.organizations = organizations;
    }

    @Transactional
    @CacheEvict(cacheNames = "organizations", allEntries = true)
    public OrganizationView create(OrganizationRequest request) {
        if (organizations.existsByCode(request.code()))
            throw new Exceptions.Conflict("Organization code already exists");
        return view(organizations.save(new OrganizationEntity(
                request.code(), request.name(), request.defaultTimezone())));
    }

    @Transactional(readOnly = true)
    public Page<OrganizationView> list(Pageable pageable) {
        return organizations.findAll(pageable).map(this::view);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "organizations", key = "#id")
    public OrganizationView get(UUID id) {
        return view(entity(id));
    }

    @Transactional
    @CacheEvict(cacheNames = "organizations", key = "#id")
    public OrganizationView update(UUID id, long expectedVersion, OrganizationUpdateRequest request) {
        OrganizationEntity organization = entity(id);
        verifyVersion(organization, expectedVersion);
        organization.update(request.name(), request.defaultTimezone());
        return view(organization);
    }

    @Transactional
    @CacheEvict(cacheNames = "organizations", key = "#id")
    public OrganizationView changeStatus(UUID id, long expectedVersion, String status) {
        OrganizationEntity organization = entity(id);
        verifyVersion(organization, expectedVersion);
        organization.changeStatus(status);
        return view(organization);
    }

    private OrganizationEntity entity(UUID id) {
        return organizations.findById(id)
                .orElseThrow(() -> new Exceptions.NotFound("Organization not found"));
    }

    private void verifyVersion(OrganizationEntity entity, long expectedVersion) {
        if (entity.getVersion() != expectedVersion)
            throw new Exceptions.Conflict("Organization was modified by another administrator");
    }

    private OrganizationView view(OrganizationEntity entity) {
        return new OrganizationView(entity.getId(), entity.getCode(), entity.getName(),
                entity.getDefaultTimezone(), entity.getStatus(), entity.getVersion());
    }
}
