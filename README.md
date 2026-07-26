# Enterprise Employee Seat Booking Platform

An enterprise workplace platform for managing office capacity, allocating seats to projects, and allowing employees to reserve a suitable workspace. The system combines a React administration and employee portal with independently deployable Spring Boot services for workplace administration, booking, and notifications.

> This repository is currently a proof of concept. Authentication is intentionally local and uses demo accounts; replace it with enterprise identity federation before production use.

## What the platform supports

### Facility administration

- Organization, location, facility, block, floor, and zone hierarchy
- Facility-wide seat numbering with collision detection and available-number suggestions
- Bulk seat generation and database-backed seat inventory
- Active, inactive, maintenance, unavailable, and retired seat lifecycle states
- Independent bookable/non-bookable control
- Seat amenities, pod metadata, facing, rotation, and floor-map coordinates
- Effective-dated seat availability and capacity reporting

### Project allocation

- Dedicated and shared-pool project allocations
- Seat selection using database UUIDs while displaying human-readable seat codes
- Effective-from and effective-to dates
- Conflict and availability validation before allocation
- Allocation history and controlled release
- Facility IDs remain authoritative even when multiple facilities have the same display name

### Employee booking

- Project-aware seat discovery
- Full-day booking requests with asynchronous confirmation
- Current booking status and booking history
- Database-backed visual floor layouts
- Immediate map refresh when a booking becomes confirmed
- Overflow policy: project seats are offered first; when all project seats are occupied, employees may use unallocated shared seats in the same facility
- Common-area support, such as a `Playground` zone containing unallocated bookable seats

### Floor Map Designer

- Floor-plan image and normalized coordinate system
- Manual zone boundaries and seat positioning
- AI-assisted zone geometry extraction
- JSON review before publishing generated geometry
- Irregular pods, single-sided pods, walkways, labels, and structural regions
- Separate geometry publishing and database-seat mapping workflows

The reusable manual extraction prompt is available at [docs/floor-plan-zone-extraction-prompt.md](docs/floor-plan-zone-extraction-prompt.md).

## UI tour

### Operations overview

The overview combines booking demand, current occupancy, project capacity, tomorrow's outlook, operational alerts, zone capacity, and recent booking activity.

![Admin operations overview](docs/images/admin-overview.jpg)

### Seat inventory

Seat Inventory provides hierarchical filters, data-quality indicators, sorting, a seat-details drawer, row actions, safe confirmations, and bulk lifecycle/bookability operations.

![Professional seat inventory](docs/images/seat-inventory.jpg)

### Project allocations

Administrators select a project and an exact facility, choose eligible seats, validate date conflicts, and confirm the effective-dated allocation.

![Project allocation workflow](docs/images/project-allocations.jpg)

## Architecture

```mermaid
flowchart LR
    UI["React + TypeScript portal<br/>Admin and employee experiences"]
    ADMIN["Admin Service :9040<br/>Workplaces, inventory, allocations, layouts"]
    BOOKING["Booking Service :9041<br/>Requests, assignment, booking status"]
    NOTIFY["Notification Service :9042<br/>Idempotent delivery and templates"]
    MYSQL[("MySQL 8.4<br/>Service-owned schemas")]
    MAIL["Mailpit :8025<br/>Local email preview"]
    OPENAI["OpenAI API<br/>Optional floor-plan analysis"]

    UI -->|"/api/v1"| ADMIN
    UI -->|"/booking-api"| BOOKING
    BOOKING -->|"seat candidates and allocation rules"| ADMIN
    ADMIN -->|"transactional outbox events"| NOTIFY
    BOOKING -->|"transactional outbox events"| NOTIFY
    ADMIN --> MYSQL
    BOOKING --> MYSQL
    NOTIFY --> MYSQL
    NOTIFY --> MAIL
    ADMIN -.->|"only when AI generation is requested"| OPENAI
```

Each backend module owns its domain and schema:

| Component | Default port | Responsibility |
|---|---:|---|
| Admin UI | `3000` | React/MUI portal for administrators and employees |
| Admin Service | `9040` | Workplace hierarchy, seat inventory, projects, allocations, layouts, capacity, and admin operations |
| Admin management | `9140` | Spring Boot management endpoints |
| Booking Service | `9041` | Booking lifecycle, project/shared-seat eligibility, and seat assignment |
| Notification Service | `9042` | Idempotent notification ingestion, templates, retries, and delivery |
| Notification management | `9142` | Spring Boot management endpoints |
| MySQL | `3306` | Isolated service databases |
| Mailpit SMTP/UI | `1025` / `8025` | Local email delivery and inspection |

## Technology stack

- React 18, TypeScript, Vite
- Material UI 6
- TanStack Query
- React Router
- Spring Boot 4
- Java 17
- Spring Data JPA
- Flyway
- MySQL 8.4
- Maven multi-module backend
- Docker Compose for local infrastructure

## Repository layout

```text
.
├── README.md
├── docs/
│   ├── floor-plan-zone-extraction-prompt.md
│   └── images/
├── ui/
│   └── admin-ui/                         # React admin and employee portal
└── backend-services/
    └── enterprise-seat-booking-platform/
        ├── admin-service/
        ├── booking-service/
        ├── notification-service/
        ├── docs/database/
        ├── compose.yaml
        └── pom.xml
```

## Prerequisites

- Java 17
- Maven 3.9 or newer
- Node.js 20 or newer
- npm
- Docker Desktop or another Docker Compose-compatible runtime
- MySQL client, if loading the sample data from the command line
- Optional: an OpenAI API key for AI floor-plan analysis

## Local development

### 1. Start infrastructure

```bash
cd backend-services/enterprise-seat-booking-platform
docker compose up -d
```

This starts MySQL and Mailpit. The compose file provides the infrastructure, while each Spring Boot service creates or migrates its own schema through Flyway.

For a new MySQL instance, provision the application databases and local users:

```sql
CREATE DATABASE IF NOT EXISTS seat_admin;
CREATE DATABASE IF NOT EXISTS booking_service;
CREATE DATABASE IF NOT EXISTS notification_service;

CREATE USER IF NOT EXISTS 'admin'@'%' IDENTIFIED BY 'admin';
CREATE USER IF NOT EXISTS 'booking'@'%' IDENTIFIED BY 'booking';
CREATE USER IF NOT EXISTS 'notification'@'%' IDENTIFIED BY 'notification';

GRANT ALL PRIVILEGES ON seat_admin.* TO 'admin'@'%';
GRANT ALL PRIVILEGES ON booking_service.* TO 'booking'@'%';
GRANT ALL PRIVILEGES ON notification_service.* TO 'notification'@'%';
FLUSH PRIVILEGES;
```

These credentials are development defaults only. Use secret-managed credentials outside local development.

### 2. Start the backend services

Open a terminal for each service from `backend-services/enterprise-seat-booking-platform`:

```bash
mvn -pl admin-service spring-boot:run
```

```bash
mvn -pl booking-service spring-boot:run
```

```bash
mvn -pl notification-service spring-boot:run
```

Flyway applies the service migrations automatically at startup.

### 3. Load the demonstration workplace data

After Admin Service has started once and created the schema:

```bash
cd backend-services/enterprise-seat-booking-platform/admin-service
mysql -h localhost -u admin -p seat_admin \
  < src/main/resources/db/sample/admin-service-sample-data.sql
```

Enter `admin` when prompted when using the local defaults. The sample script is designed to be safe to run repeatedly.

The optional Zone 1 layout seed is:

```bash
mysql -h localhost -u admin -p seat_admin \
  < src/main/resources/db/sample/zone-1-layout.sql
```

Restart or refresh Admin Service after changing sample data if cached capacity results are still visible.

### 4. Start the portal

```bash
cd ui/admin-ui
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

During development, Vite routes:

- `/api/*` to Admin Service on `9040`
- `/booking-api/*` to Booking Service on `9041`
- `/actuator/*` to Admin Service management on `9140`

## Demo accounts

Choose the matching login type on the sign-in screen.

| Login type | Email | Password | Project |
|---|---|---|---|
| Admin | `admin@gmail.com` | `1234` | — |
| Employee | `kumar@gmail.com` | `123456` | `CITI` |
| Employee | `john@gmail.com` | `qwerty` | `CALIBO` |

`CALIBO` is intentionally seeded without automatic allocation so administrators can exercise the manual project-allocation workflow.

## Main workflows

### Generate seats for a zone

1. Create or select an organization, location, facility, block, floor, and zone.
2. Open the seat-generation dialog for the floor or zone.
3. Review the facility-wide occupied number ranges and suggested available block.
4. Enter the prefix, starting number, count, type, and zone.
5. Preview the generated seats.
6. Confirm generation.
7. Position the new seats in Seat Inventory or Floor Map Designer.

Seat numbers are validated across the entire facility. A visible seat code such as `ZONE2-011` is a business identifier; APIs and allocations use the seat's UUID.

### Allocate seats to a project

1. Open **Project allocations**.
2. Select the exact location, project, and facility.
3. Choose allocation type and effective dates.
4. Select eligible seat numbers.
5. Preview the allocation to validate conflicts and availability.
6. Confirm the allocation.

Allocation queries and commands use facility and seat UUIDs rather than labels, preventing ambiguity when facilities share a name.

### Book an employee seat

1. Sign in as an employee.
2. Choose the booking date.
3. Review project-eligible seats on the visual map.
4. Select a seat and submit the booking.
5. The booking service processes the request and returns the confirmed state.
6. The availability totals and map refresh after the status changes.

If the employee's project still has an available seat, the employee must use the project allocation. If every project seat is booked or held, the booking service may offer an active, bookable, unallocated seat in the same facility. This allows general areas such as `Playground` to operate as overflow capacity without weakening project-first booking.

### Retire or make a seat non-bookable

- **Make non-bookable** keeps the active seat in inventory but excludes it from new allocation and booking.
- **Deactivate** temporarily removes it from operational availability.
- **Retire** removes it from operational use while preserving history.
- **Restore** returns a retired seat to active, bookable inventory.

Every lifecycle change requires confirmation. Allocated-seat warnings are shown before actions that affect operational availability.

## Configuration

Common backend environment variables:

| Variable | Service | Purpose |
|---|---|---|
| `ADMIN_DB_URL` | Admin | Admin database JDBC URL |
| `ADMIN_SERVICE_PORT` | Admin | HTTP port, default `9040` |
| `ADMIN_MANAGEMENT_PORT` | Admin | Management port, default `9140` |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Booking | Booking database connection |
| `BOOKING_SERVICE_PORT` | Booking | HTTP port, default `9041` |
| `ADMIN_SERVICE_BASE_URL` | Booking | Admin API used for seat candidates |
| `NOTIFICATION_DB_URL` | Notification | Notification database JDBC URL |
| `NOTIFICATION_SERVICE_PORT` | Notification | HTTP port, default `9042` |
| `NOTIFICATION_SERVICE_BASE_URL` | Admin/Booking | Notification event endpoint |
| `SMTP_HOST`, `SMTP_PORT` | Notification | SMTP connection |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | Notification | Optional SMTP authentication |
| `OPENAI_API_KEY` | Admin | Optional server-side key for floor-plan analysis |
| `OPENAI_FLOORPLAN_MODEL` | Admin | Optional floor-plan model override |
| `VITE_API_BASE_URL` | UI | Optional Admin API base URL override |

Never commit API keys, database passwords, or production credentials.

## Building and testing

Build and test all backend modules:

```bash
cd backend-services/enterprise-seat-booking-platform
mvn clean verify
```

Run a focused service test suite:

```bash
mvn -pl admin-service test
mvn -pl booking-service test
mvn -pl notification-service test
```

Build the production UI:

```bash
cd ui/admin-ui
npm run build
```

Preview the generated UI bundle:

```bash
npm run preview
```

## API documentation and local tools

- Admin Swagger UI: [http://localhost:9040/swagger-ui.html](http://localhost:9040/swagger-ui.html)
- Admin OpenAPI JSON: [http://localhost:9040/v3/api-docs](http://localhost:9040/v3/api-docs)
- Mailpit: [http://localhost:8025](http://localhost:8025)
- Admin health/management: [http://localhost:9140/actuator](http://localhost:9140/actuator)

REST responses use the common `{ success, data, error, meta }` envelope and include an `X-Request-Id` for troubleshooting.

## Data and consistency model

- The Admin Service is the source of truth for workplace geometry, seat state, and project allocation.
- The Booking Service evaluates candidate seats against admin-owned inventory and stores booking state in its own schema.
- Booking commands use idempotency keys to protect against duplicate submissions.
- Optimistic-lock versions protect administrative mutations from silent overwrites.
- Transactional outbox records keep domain changes and notification intent consistent.
- Notification delivery is idempotent by event, recipient, and channel.
- Effective dates determine which allocation is active for a requested booking day.

## Production-readiness considerations

Before production deployment:

- Replace proof-of-concept login with OIDC/SAML and role-based authorization.
- Store credentials in a secret manager and rotate all development keys.
- Terminate TLS at the ingress and restrict management endpoints.
- Add database backups, retention policies, and restore testing.
- Run each service with its own least-privilege database account.
- Replace the POC REST outbox relay with a managed message broker if required at scale.
- Add centralized logs, metrics, traces, and alerting.
- Add accessibility, browser, load, security, and disaster-recovery test suites.
- Define allocation, cancellation, maintenance, and data-retention policies with workplace operations.

## Additional documentation

- [Backend platform overview](backend-services/enterprise-seat-booking-platform/README.md)
- [Admin Service](backend-services/enterprise-seat-booking-platform/admin-service/README.md)
- [Booking Service](backend-services/enterprise-seat-booking-platform/booking-service/README.md)
- [Notification Service](backend-services/enterprise-seat-booking-platform/notification-service/README.md)
- [Database documentation](backend-services/enterprise-seat-booking-platform/docs/database/README.md)
- [Floor-plan extraction prompt](docs/floor-plan-zone-extraction-prompt.md)
