package com.enterprise.seatbooking.application;

import com.enterprise.seatbooking.infrastructure.OutboxRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.Clock;

@Component
public class BookingOutboxPublisher {
    private final OutboxRepository outbox;
    private final RestClient notificationClient;
    private final Clock clock;

    public BookingOutboxPublisher(OutboxRepository outbox, Clock clock,
                                  @Value("${notification-service.base-url:http://127.0.0.1:9042}") String baseUrl) {
        this.outbox = outbox;
        this.notificationClient = RestClient.create(baseUrl);
        this.clock = clock;
    }

    @Transactional
//    @Scheduled(fixedDelayString = "${booking.events.publish-delay-ms:1000}")
    public void publish() {
        outbox.lockUnpublished(PageRequest.of(0, 50)).forEach(event -> {
            notificationClient.post()
                    .uri("/api/v1/notification-events")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(event.getPayload())
                    .retrieve()
                    .toBodilessEntity();
            event.published(clock.instant());
        });
    }
}
