# Employee Seat Booking Platform

Maven multi-module Spring Boot platform.

| Module | HTTP port | Purpose |
|---|---:|---|
| `admin-service` | `9040` | Workplace hierarchy, seat inventory, capacity and administrative workflows |
| `booking-service` | `9041` | Asynchronous employee seat booking and booking events |

## Build all modules

```bash
mvn clean verify
```

## Run a module

```bash
mvn -pl admin-service spring-boot:run
mvn -pl booking-service spring-boot:run
```

Each module is independently packaged and deployed. Shared version management is owned by the root parent POM; service code and databases remain isolated.
