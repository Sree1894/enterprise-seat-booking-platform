package com.enterprise.seatbooking.application;

import com.enterprise.seatbooking.infrastructure.OutboxRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.util.concurrent.TimeUnit;

@Service
public class OutboxPublisher {
    private final OutboxRepository outbox; private final KafkaTemplate<String,String> kafka;
    private final TransactionTemplate transactions; private final Clock clock; private final String topic;
    public OutboxPublisher(OutboxRepository outbox, KafkaTemplate<String,String> kafka,
                           PlatformTransactionManager transactionManager, Clock clock,
                           @Value("${booking.events.topic:booking-events}") String topic) {
        this.outbox=outbox;this.kafka=kafka;this.transactions=new TransactionTemplate(transactionManager);this.clock=clock;this.topic=topic;
    }
    @Scheduled(fixedDelayString="${booking.events.publish-delay-ms:1000}")
    public void publish() {
        transactions.executeWithoutResult(status -> outbox.lockUnpublished(PageRequest.of(0,50)).forEach(event -> {
            try {
                kafka.send(topic,event.getAggregateId().toString(),event.getPayload()).get(10, TimeUnit.SECONDS);
                event.published(clock.instant());
            } catch (Exception failure) {
                throw new OutboxPublishException(failure);
            }
        }));
    }
    static class OutboxPublishException extends RuntimeException { OutboxPublishException(Throwable cause){super(cause);} }
}
