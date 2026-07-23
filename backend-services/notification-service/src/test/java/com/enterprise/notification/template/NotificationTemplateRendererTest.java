package com.enterprise.notification.template;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;

class NotificationTemplateRendererTest {
    private final ObjectMapper json = new ObjectMapper();
    private final NotificationTemplateRenderer renderer = new NotificationTemplateRenderer();

    @Test
    void rendersConfirmedBookingDetails() throws Exception {
        var data = json.readTree("""
                {"bookingId":"018f0000-0000-7000-8000-000000000001","seatNumber":"A-101",
                 "bookingDate":"2026-07-24","slot":"FULL_DAY","siteId":"BLR01"}
                """);

        var result = renderer.render("BookingConfirmed", "employee@example.com", data);

        assertThat(result.subject()).contains("2026-07-24");
        assertThat(result.textBody()).contains("A-101", "BLR01", "full day");
        assertThat(result.htmlBody()).doesNotContain("<script>");
    }

    @Test
    void rendersAllocationMemberMessage() throws Exception {
        var data = json.readTree("""
                {"projectName":"Payments","facilityName":"Bengaluru","seatCodes":["A-1","A-2"],
                 "effectiveFrom":"2026-08-01","reason":"Team growth"}
                """);

        var result = renderer.render("ProjectAllocationCreated", "member@example.com", data);

        assertThat(result.subject()).contains("Payments");
        assertThat(result.textBody()).contains("A-1, A-2", "Team growth");
    }
}
