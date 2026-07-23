package com.enterprise.seatadmin.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "sites")
public class FacilityEntity extends BaseEntity {
    @Column(name = "organization_id", nullable = false)
    UUID organizationId;
    @Column(name = "location_id", nullable = false)
    UUID locationId;
    @Column(name = "site_code", nullable = false, length = 32)
    String code;
    @Column(nullable = false, length = 200)
    String name;
    @Column(name = "facility_type", nullable = false, length = 20)
    String type;
    @Column(name = "provider_name", length = 200)
    String providerName;
    @Column(nullable = false, length = 64)
    String timezone;
    @Column(name = "valid_from")
    LocalDate validFrom;
    @Column(name = "valid_to")
    LocalDate validTo;
    @Column(nullable = false, length = 16)
    String status = "ACTIVE";

    protected FacilityEntity() {
    }

    public FacilityEntity(UUID org, UUID location, String code, String name, String type, String provider, String timezone, LocalDate from, LocalDate to) {
        organizationId = org;
        locationId = location;
        this.code = code;
        this.name = name;
        this.type = type;
        providerName = provider;
        this.timezone = timezone;
        validFrom = from;
        validTo = to;
    }

    public UUID getLocationId() {
        return locationId;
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

    public String getTimezone() {
        return timezone;
    }
    public String getProviderName() { return providerName; }
    public LocalDate getValidFrom() { return validFrom; }
    public LocalDate getValidTo() { return validTo; }

    public String getStatus() {
        return status;
    }

    public void update(String name, String type, String provider, String timezone, LocalDate from, LocalDate to) {
        this.name = name; this.type = type; providerName = provider; this.timezone = timezone; validFrom = from; validTo = to;
    }
    public void changeStatus(String status) { this.status = status; }
}
