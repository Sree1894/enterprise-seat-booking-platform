package com.enterprise.notification.template;

import com.enterprise.notification.domain.RenderedNotification;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

import java.util.Locale;

@Component
public class NotificationTemplateRenderer {
    public RenderedNotification render(String eventType, String recipient, JsonNode data) {
        return switch (eventType) {
            case "BookingConfirmed" -> bookingConfirmed(recipient, data);
            case "ProjectAllocationCreated" -> allocation(recipient, data, "created");
            case "ProjectAllocationModified" -> allocation(recipient, data, "updated");
            case "ProjectAllocationInactive" -> allocation(recipient, data, "made inactive");
            default -> throw new UnsupportedOperationException("No notification template for " + eventType);
        };
    }

    private RenderedNotification bookingConfirmed(String recipient, JsonNode data) {
        String seat = text(data, "seatNumber", text(data, "seatId", "assigned"));
        String date = text(data, "bookingDate", "the requested date");
        String slot = text(data, "slot", "FULL_DAY").replace('_', ' ').toLowerCase(Locale.ROOT);
        String subject = "Seat booking confirmed for " + date;
        String body = "Your seat booking is confirmed.\n\nSeat: " + seat + "\nDate: " + date
                + "\nSlot: " + slot + "\nSite: " + text(data, "siteId", "-")
                + "\nBooking reference: " + text(data, "bookingId", "-");
        return message(recipient, subject, body);
    }

    private RenderedNotification allocation(String recipient, JsonNode data, String action) {
        String project = text(data, "projectName", text(data, "projectCode", "your project"));
        String subject = "Project seat allocation " + action + " — " + project;
        String body = "The seat allocation for " + project + " has been " + action + ".\n\n"
                + "Facility: " + text(data, "facilityName", "-")
                + "\nSeats: " + text(data, "seatCodes", "-")
                + "\nEffective from: " + text(data, "effectiveFrom", "-")
                + "\nEffective to: " + text(data, "effectiveTo", "until further notice")
                + "\nReason: " + text(data, "reason", "Not specified");
        return message(recipient, subject, body);
    }

    private RenderedNotification message(String recipient, String subject, String text) {
        String html = "<html><body><p>" + escape(text).replace("\n", "<br>") + "</p></body></html>";
        return new RenderedNotification(recipient, subject, text, html);
    }

    private String text(JsonNode node, String field, String fallback) {
        JsonNode value = node.path(field);
        if (value.isMissingNode() || value.isNull()) return fallback;
        if (value.isArray())
            return value.isEmpty() ? fallback : String.join(", ", value.valueStream().map(JsonNode::asText).toList());
        return value.asText().isBlank() ? fallback : value.asText();
    }

    private String escape(String value) {
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
