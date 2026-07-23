package com.enterprise.notification.api;

import com.enterprise.notification.application.NotificationEventIngestor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notification-events")
public class NotificationEventController {
    private final NotificationEventIngestor ingestor;

    public NotificationEventController(NotificationEventIngestor ingestor) {
        this.ingestor = ingestor;
    }

    @PostMapping
    public ResponseEntity<Void> accept(@RequestBody String event) throws Exception {
        ingestor.ingest(event);
        return ResponseEntity.accepted().build();
    }
}
