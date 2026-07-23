package com.enterprise.seatadmin.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "organizations")
public class OrganizationEntity extends BaseEntity {
    @Column(name = "organization_code", nullable = false, length = 32)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "default_timezone", nullable = false, length = 64)
    private String defaultTimezone;

    @Column(nullable = false, length = 16)
    private String status = "ACTIVE";

    protected OrganizationEntity() {}

    public OrganizationEntity(String code, String name, String defaultTimezone) {
        this.code = code;
        this.name = name;
        this.defaultTimezone = defaultTimezone;
    }

    public void update(String name, String defaultTimezone) {
        this.name = name;
        this.defaultTimezone = defaultTimezone;
    }

    public void changeStatus(String status) {
        this.status = status;
    }

    public String getCode() { return code; }
    public String getName() { return name; }
    public String getDefaultTimezone() { return defaultTimezone; }
    public String getStatus() { return status; }
}
