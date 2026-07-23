# SeatOps Admin UI

Phase 1 React + TypeScript interface for the seat administration service.

## Run locally

1. Start MySQL and the `admin-service` on port `9040`.
2. Run `npm install` in this directory.
3. Run `npm run dev` and open `http://localhost:3000`.

Vite proxies `/api/v1` requests to the admin service, so no browser CORS configuration is needed during local development.

## Phase 1 coverage

- Organization list and creation
- Drill-down workplace hierarchy
- Zone-level capacity dashboard
- Floor-level seat inventory
- Activate, deactivate, and retire seat actions with optimistic-lock versions
- ODC inventory and asynchronous ODC merge submission
- HR sync, seat import, capacity export, and audit export jobs
- Administrative job lookup and cancellation
- Uniform backend error handling and cached server state

Project and allocation views are represented in the navigation, but editing remains disabled until REST controllers are added for the existing project-allocation schema.
