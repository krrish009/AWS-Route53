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

## Data model

Users own hosted zones and sessions. Hosted zones contain record sets. Foreign keys, record-set uniqueness, server-side DNS validation and session expiration protect consistency.

## API plan

- POST `/api/auth/login`, `/api/auth/logout`; GET `/api/auth/me`.
- GET/POST `/api/zones`; GET/PATCH/DELETE `/api/zones/{id}`.
- GET/POST `/api/zones/{id}/records`; PATCH/DELETE `/api/zones/{id}/records/{record_id}`.

## Verification

Test CRUD persistence, session lifecycle, authorization, DNS validation and UI states. Compare screenshots against AWS console references at matching viewport sizes. Use only demo credentials and a visible educational-demo notice.

## Status

Scope, architecture and the initial application scaffold are in place. Database persistence, authentication, DNS CRUD, full console UI, and deployment are pending.

## Local development

Requirements: Node.js 20.9+ (supported LTS recommended), npm, Python 3.11+ and Git.

### Backend

From the repository root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m uvicorn app.main:app --reload --port 8000
```

API health: http://127.0.0.1:8000/api/health

Swagger: http://127.0.0.1:8000/docs

### Frontend

In another terminal, from the repository root:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 and select Check API connection.

### Verification

From backend run `python -m pytest`. From frontend run `npm run typecheck` and `npm run build` after installing dependencies. Generate and commit the npm lockfile after successful installation.

This milestone provides the initial development foundation. Authentication, persistence and DNS CRUD are not yet implemented.
