# Admin Service

Independent Spring Boot service for workplace hierarchy, seat inventory, project allocation, ODC administration, workforce projections, policy and audit APIs.

## Run

```bash
cd admin-service
mvn test
mvn spring-boot:run
```

The service listens on `9040`; management endpoints use `9140`. Swagger UI is available at `http://localhost:9040/swagger-ui.html`, and OpenAPI JSON at `/v3/api-docs`. Every API response uses `{success,data,error,meta}` and returns `X-Request-Id`.

## AI floor-plan analysis

The Floor Map Designer can generate normalized zone geometry from a highlighted floor-plan image. Keep the API key on the server:

```bash
export OPENAI_API_KEY="your-api-key"
export OPENAI_FLOORPLAN_MODEL="gpt-5.6" # optional
mvn spring-boot:run
```

The generated geometry remains a draft until an administrator reviews and publishes it. Database seats are mapped afterward using the existing Seats mode.

## Load sample data

After Flyway has created the Admin Service schema:

```bash
mysql -h localhost -u admin_service -p seat_admin < src/main/resources/db/sample/admin-service-sample-data.sql
```

The script is idempotent and inserts UUIDv7-based sample rows into every currently implemented Admin Service table.

Implemented first-class APIs currently cover locations, facilities, blocks, floors, zones, individual/bulk seats, seat lookup/status, and cached capacity aggregation by zone.
