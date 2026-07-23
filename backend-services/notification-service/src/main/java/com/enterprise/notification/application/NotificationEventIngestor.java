package com.enterprise.notification.application;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.sql.Timestamp;
import java.nio.ByteBuffer;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Service
public class NotificationEventIngestor {
    private static final Set<String> SUPPORTED_EVENTS = Set.of(
            "BookingConfirmed", "ProjectAllocationCreated",
            "ProjectAllocationModified", "ProjectAllocationInactive");
    private final ObjectMapper json;
    private final JdbcTemplate jdbc;

    public NotificationEventIngestor(ObjectMapper json, JdbcTemplate jdbc) {
        this.json = json;
        this.jdbc = jdbc;
    }

    public void ingest(String payload) throws Exception {
        JsonNode event = json.readTree(payload);
        UUID eventId = UUID.fromString(event.path("eventId").asText());
        String eventType = event.path("eventType").asText();
        if (!SUPPORTED_EVENTS.contains(eventType)) return;
        JsonNode data = event.has("data") ? event.path("data") : event;
        for (String recipient : recipients(event, data)) {
            try {
                jdbc.update("""
                        INSERT INTO notification_jobs
                        (id,event_id,event_type,channel,recipient,payload,status,attempt_count,next_attempt_at,created_at,updated_at)
                        VALUES (?,?,?,?,?,?,'PENDING',0,?,?,?)
                        """, bytes(UUID.randomUUID()), bytes(eventId), eventType, "EMAIL", recipient, data.toString(),
                        Timestamp.from(Instant.now()), Timestamp.from(Instant.now()), Timestamp.from(Instant.now()));
            } catch (DuplicateKeyException ignored) {
                // Producers may retry REST requests. Delivery remains idempotent per event, recipient and channel.
            }
        }
    }

    private Set<String> recipients(JsonNode event, JsonNode data) {
        Set<String> result = new LinkedHashSet<>();
        JsonNode configured = event.has("recipientEmails") ? event.path("recipientEmails") : data.path("recipientEmails");
        if (configured.isArray()) configured.forEach(value -> addEmail(result, value.asText()));
        addEmail(result, data.path("employeeEmail").asText(""));
        addEmail(result, data.path("employeeId").asText(""));
        if (result.isEmpty()) throw new IllegalArgumentException("Event has no email recipients");
        return result;
    }

    private void addEmail(Set<String> recipients, String candidate) {
        String email = candidate == null ? "" : candidate.trim().toLowerCase();
        if (!email.isBlank() && email.contains("@")) recipients.add(email);
    }

    private byte[] bytes(UUID value) {
        return ByteBuffer.allocate(16).putLong(value.getMostSignificantBits()).putLong(value.getLeastSignificantBits()).array();
    }
}
