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

    public static SeatInventory active(UUID id, String seatNumber, String siteId, String projectId) {
        SeatInventory seat = new SeatInventory();
        seat.id = id; seat.seatNumber = seatNumber; seat.siteId = siteId; seat.projectId = projectId; seat.active = true;
        return seat;
    }

    public void refresh(String seatNumber, String siteId, String projectId) {
        this.seatNumber = seatNumber; this.siteId = siteId; this.projectId = projectId; this.active = true;
    }

    public UUID getId() {
        return id;
    }

    public String getSeatNumber() {
        return seatNumber;
    }
}
