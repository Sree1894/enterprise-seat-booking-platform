package com.enterprise.notification.application;

import com.enterprise.notification.channel.NotificationChannel;
import com.enterprise.notification.domain.ChannelType;
import com.enterprise.notification.template.NotificationTemplateRenderer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.sql.ResultSet;
import java.nio.ByteBuffer;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class NotificationDispatcher {
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final NotificationTemplateRenderer renderer;
    private final Map<ChannelType, NotificationChannel> channels = new EnumMap<>(ChannelType.class);
    private final int maxAttempts;

    public NotificationDispatcher(JdbcTemplate jdbc, ObjectMapper json, NotificationTemplateRenderer renderer,
                                  List<NotificationChannel> channelList,
                                  @Value("${notification.delivery.max-attempts:5}") int maxAttempts) {
        this.jdbc = jdbc;
        this.json = json;
        this.renderer = renderer;
        this.maxAttempts = maxAttempts;
        channelList.forEach(channel -> channels.put(channel.type(), channel));
    }

    @Scheduled(fixedDelayString = "${notification.delivery.poll-delay-ms:1000}")
    public void dispatch() {
        jdbc.query("""
                SELECT id,event_type,channel,recipient,payload,attempt_count
                FROM notification_jobs
                WHERE status IN ('PENDING','RETRY') AND next_attempt_at<=CURRENT_TIMESTAMP(6)
                ORDER BY created_at LIMIT 25
                """, (ResultSet rs) -> {
            while (rs.next()) deliver(new Job(
                    uuid(rs.getBytes("id")), rs.getString("event_type"),
                    ChannelType.valueOf(rs.getString("channel")), rs.getString("recipient"),
                    rs.getString("payload"), rs.getInt("attempt_count")));
        });
    }

    private void deliver(Job job) {
        Instant now = Instant.now();
        int claimed = jdbc.update("""
                UPDATE notification_jobs SET status='PROCESSING',attempt_count=attempt_count+1,updated_at=?
                WHERE id=? AND status IN ('PENDING','RETRY')
                """, Timestamp.from(now), bytes(job.id()));
        if (claimed == 0) return;
        try {
            NotificationChannel channel = channels.get(job.channel());
            if (channel == null) throw new IllegalStateException("Channel is not configured: " + job.channel());
            channel.send(renderer.render(job.eventType(), job.recipient(), json.readTree(job.payload())));
            jdbc.update("UPDATE notification_jobs SET status='SENT',sent_at=?,last_error=NULL,updated_at=? WHERE id=?",
                    Timestamp.from(now), Timestamp.from(now), bytes(job.id()));
        } catch (Exception ex) {
            int attempt = job.attemptCount() + 1;
            boolean terminal = attempt >= maxAttempts || ex instanceof UnsupportedOperationException;
            long delay = Math.min(3600, 30L * (1L << Math.min(attempt - 1, 7)));
            jdbc.update("""
                    UPDATE notification_jobs SET status=?,next_attempt_at=?,last_error=?,updated_at=? WHERE id=?
                    """, terminal ? "FAILED" : "RETRY", Timestamp.from(now.plusSeconds(delay)),
                    safeMessage(ex), Timestamp.from(now), bytes(job.id()));
        }
    }

    private String safeMessage(Exception ex) {
        String message = ex.getMessage() == null ? ex.getClass().getSimpleName() : ex.getMessage();
        return message.substring(0, Math.min(1000, message.length()));
    }

    private byte[] bytes(UUID value) {
        return ByteBuffer.allocate(16).putLong(value.getMostSignificantBits()).putLong(value.getLeastSignificantBits()).array();
    }

    private UUID uuid(byte[] value) {
        ByteBuffer buffer = ByteBuffer.wrap(value);
        return new UUID(buffer.getLong(), buffer.getLong());
    }

    private record Job(UUID id, String eventType, ChannelType channel, String recipient,
                       String payload, int attemptCount) {
    }
}
