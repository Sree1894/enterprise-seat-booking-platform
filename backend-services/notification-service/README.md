# Notification Service

Event-driven, multi-channel notification delivery service. Email is implemented
now; SMS and WhatsApp are extension points through `NotificationChannel`.

## Design

1. Producers commit domain changes and outbox events in one transaction.
2. POC outbox publishers send committed events to this service over REST.
3. This service accepts events and creates one idempotent delivery job per
   event, recipient and channel.
4. A dispatcher renders the event-specific template and invokes the configured
   channel adapter with exponential retry.

Supported email templates:

- `BookingConfirmed`
- `ProjectAllocationCreated`
- `ProjectAllocationModified`
- `ProjectAllocationInactive`

## Local email testing

Start MySQL and Mailpit from the root compose file, then:

```bash
mvn -pl notification-service spring-boot:run
```

Production SMTP settings are supplied with `SMTP_HOST`, `SMTP_PORT`,
`SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_AUTH`, `SMTP_STARTTLS`, and
`NOTIFICATION_EMAIL_FROM`.

Producers call `POST /api/v1/notification-events`. The event contract and
transactional outboxes are intentionally transport-neutral so Kafka can replace
REST after the POC is finalized.
