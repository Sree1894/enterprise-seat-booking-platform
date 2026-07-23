package com.enterprise.seatbooking.domain;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "seat_inventory")
public class SeatInventory {
    @Id
    private UUID id;
    @Column(name = "seat_number", nullable = false, length = 64)
    private String seatNumber;
    @Column(name = "site_id", nullable = false, length = 64)
    private String siteId;
    @Column(name = "project_id", nullable = false, length = 64)
    private String projectId;
    @Column(nullable = false)
    private boolean active;

    protected SeatInventory() {
    }

    public UUID getId() {
        return id;
    }

    public String getSeatNumber() {
        return seatNumber;
    }
}
