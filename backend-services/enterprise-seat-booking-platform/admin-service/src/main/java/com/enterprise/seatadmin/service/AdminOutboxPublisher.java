package com.enterprise.seatadmin.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.nio.ByteBuffer;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

@Component
public class AdminOutboxPublisher {
    private final JdbcTemplate jdbc;
    private final RestClient notificationClient;

    public AdminOutboxPublisher(JdbcTemplate jdbc,
                                @Value("${notification-service.base-url:http://127.0.0.1:9042}") String baseUrl) {
        this.jdbc = jdbc;
        this.notificationClient = RestClient.create(baseUrl);
    }

    @Transactional
//    @Scheduled(fixedDelayString = "${admin.events.publish-delay-ms:1000}")
    public void publish() {
        jdbc.query("""
                SELECT id,aggregate_id,payload FROM admin_outbox_events
                WHERE published_at IS NULL ORDER BY created_at LIMIT 50 FOR UPDATE
                """, rs -> {
            while (rs.next()) {
                UUID id = uuid(rs.getBytes("id"));
                notificationClient.post()
                        .uri("/api/v1/notification-events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(rs.getString("payload"))
                        .retrieve()
                        .toBodilessEntity();
                jdbc.update("UPDATE admin_outbox_events SET published_at=? WHERE id=?",
                        Timestamp.from(Instant.now()), bytes(id));
            }
        });
    }

    private byte[] bytes(UUID value) {
        return ByteBuffer.allocate(16).putLong(value.getMostSignificantBits()).putLong(value.getLeastSignificantBits()).array();
    }

    private UUID uuid(byte[] value) {
        ByteBuffer buffer = ByteBuffer.wrap(value);
        return new UUID(buffer.getLong(), buffer.getLong());
    }
}
