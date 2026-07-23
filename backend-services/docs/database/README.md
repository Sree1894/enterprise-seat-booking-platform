# Enterprise database model

Each microservice owns its MySQL schema and credentials. Cross-service IDs are
stored as scalar values; there are no foreign keys across schemas. During the
POC, committed outbox events are forwarded between services over REST. The
transport-neutral event contract can move to Kafka after the workflows are
finalized.

| Schema | Owner | Main responsibility |
|---|---|---|
| `seat_admin` | Admin Service | Organizations, locations, facilities, blocks, floors, ODCs, seats, projects, allocations, HR employee cache, policies and audit |
| `seat_booking` | Booking Service | Requests, approvals, reservations, waitlists, cancellations and local read projections |
| `seat_notification` | Notification Service | Templates, preferences, notification jobs, delivery attempts and provider webhooks |

## Files

- `admin-service-schema.sql`
- `booking-service-schema.sql`
- `notification-service-schema.sql`

The scripts target MySQL 8.4. UUID values use `BINARY(16)`; applications should bind UUIDs as binary consistently. All timestamps are UTC with microsecond precision.

## Rules requiring application transactions

Some temporal rules cannot be expressed safely with a simple MySQL constraint:

1. Project-allocation effective periods must not overlap for the same project/site. Lock the project row while changing allocations.
2. Allocation seat counts must match the number of active allocation-seat rows when explicit seat numbers are used.
3. A seat cannot be assigned to two active project allocations over overlapping effective periods.
4. Booking policy selection follows the most-specific active policy: project, site, organization, then platform default.
5. A `FULL_DAY` booking creates both `MORNING` and `AFTERNOON` reservation units in one transaction.
6. Cancellation and expiry release reservation units in the same transaction that changes booking status.
7. Maintenance windows and site closures are checked before reservation; overlapping maintenance windows are serialized by locking the seat row.
8. Role assignments are authorization projections only; authentication and credentials remain in the enterprise identity provider.
9. A seat has at most one active ODC assignment for a date. Changes lock the seat row before inserting an effective-dated ODC assignment.
10. Numeric seat ranges are only an admin-entry convenience. The service expands them into explicit `project_allocation_seats` rows and rejects overlaps before activation.
11. ODC merges use `delivery_center_merges` plus `delivery_center_merge_sources`. Completion closes old seat assignments, creates target assignments, marks source ODCs `MERGED`, writes audit/outbox records, and commits atomically.
12. `seat_number` is the permanent human-facing number, while `seat_code` is the unique location-aware identifier. ODC and project names are classifications, not part of either permanent identifier.

## Event boundaries

- Admin publishes `EmployeeChanged`, `SeatChanged`, `SeatDeliveryCenterChanged`, `DeliveryCentersMerged`, `ProjectMembershipChanged`, `ProjectAllocationChanged`, and `BookingPolicyChanged`.
- Booking consumes those events into local projection tables and publishes `BookingConfirmed`, `BookingRejected`, `BookingCancelled`, and `WaitlistPromoted`.
- Notification consumes business events using `inbox_events` for deduplication and records every delivery attempt.

Outbox delivery is at least once. Every consumer must deduplicate on `event_id`.

## Workplace hierarchy

`Organization → Location → Site/Facility → Block → Floor → Zone → Seat`

- A location is a geographic operating area such as Chennai or Bengaluru.
- A site is one physical facility within that location and may be owned, leased, coworking, or temporary.
- A site contains one or more blocks/buildings; floors belong to blocks.
- A facility administrator can be scoped to a location (all facilities and seats there) or to one site.
- ODC membership is effective-dated at seat level and is copied into the Booking Service seat projection for display.
- `current_seat_classification` provides the current location, block, floor, zone, ODC and project label for each seat.
