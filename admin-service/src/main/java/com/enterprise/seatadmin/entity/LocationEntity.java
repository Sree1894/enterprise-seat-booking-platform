package com.enterprise.seatadmin.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "locations")
public class LocationEntity extends BaseEntity {
    @Column(name = "organization_id", nullable = false)
    UUID organizationId;
    @Column(name = "location_code", nullable = false, length = 32)
    String code;
    @Column(nullable = false, length = 200)
    String name;
    @Column(nullable = false, length = 100)
    String city;
    @Column(length = 100)
    String state;
    @Column(name = "country_code", nullable = false, length = 2)
    String countryCode;
    @Column(nullable = false, length = 64)
    String timezone;
    @Column(nullable = false, length = 16)
    String status = "ACTIVE";

    protected LocationEntity() {
    }

    public LocationEntity(UUID org, String code, String name, String city, String state, String country, String timezone) {
        this.organizationId = org;
        this.code = code;
        this.name = name;
        this.city = city;
        this.state = state;
        this.countryCode = country;
        this.timezone = timezone;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getCity() {
        return city;
    }
    public String getState() { return state; }

    public String getCountryCode() {
        return countryCode;
    }

    public String getTimezone() {
        return timezone;
    }

    public String getStatus() {
        return status;
    }

    public void update(String name, String city, String state, String countryCode, String timezone) {
        this.name = name; this.city = city; this.state = state; this.countryCode = countryCode; this.timezone = timezone;
    }
    public void changeStatus(String status) { this.status = status; }
}
