# AWS Route 53 Console Clone

Unofficial educational implementation for the Scaler full-stack assignment. DNS operations are simulated; no real AWS credentials or infrastructure are used.

## Scope

- Mock login, logout and persistent sessions.
- Hosted zone and DNS record CRUD with search, filters and pagination.
- Record types: A, AAAA, CNAME, TXT, MX, NS, PTR, SRV and CAA.
- AWS-style console navigation, tables, forms, dialogs and notifications.
- Placeholder Dashboard, Traffic Policies, Health Checks, Resolver and Profiles.
- Optional BIND import/export, JSON export, bulk operations, dark mode and keyboard shortcuts.

## Architecture

Browser → Next.js / TypeScript / Cloudscape → FastAPI REST API → SQLite.

The API enforces validation, resource ownership and persistence. The frontend consumes JSON. Deployment must use persistent SQLite storage.

## Planned structure

- `frontend/`: application, shared components and browser tests.
- `backend/`: routes, services, database models and API tests.
- `docs/`: architecture and visual verification.

## Data model

Users own hosted zones and sessions. Hosted zones contain record sets. Foreign keys, record-set uniqueness, server-side DNS validation and session expiration protect consistency.

## API plan

- POST `/api/auth/login`, `/api/auth/logout`; GET `/api/auth/me`.
- GET/POST `/api/zones`; GET/PATCH/DELETE `/api/zones/{id}`.
- GET/POST `/api/zones/{id}/records`; PATCH/DELETE `/api/zones/{id}/records/{record_id}`.

## Verification

Test CRUD persistence, session lifecycle, authorization, DNS validation and UI states. Compare screenshots against AWS console references at matching viewport sizes. Use only demo credentials and a visible educational-demo notice.

## Status

Scope and architecture defined. Application implementation, setup, tests and deployment are pending.
