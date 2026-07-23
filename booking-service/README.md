# Booking Service

Asynchronous Spring Boot seat-booking microservice. `POST /api/v1/bookings` durably stores a request and immediately returns `202 Accepted`; a scheduled worker later assigns a seat and creates a notification-ready outbox event.

## Run locally

```bash
docker compose up -d
mvn spring-boot:run
```

## Submit and check a booking

```bash
curl -i -X POST http://localhost:9041/api/v1/bookings \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: employee-1001-2026-07-23' \
  -d '{"employeeId":"E1001","projectId":"P100","siteId":"BLR01","bookingDate":"2026-07-23","slot":"FULL_DAY"}'

curl http://localhost:9041/api/v1/bookings/{bookingId}
```

Seat inventory is a local projection owned temporarily by this service. The future Admin Service should publish seat-allocation events that update it. Confirmed and rejected results are published to the `booking-events` Kafka topic through a transactional outbox. Delivery is at least once, so the future Notification Service must deduplicate by `eventId`.
