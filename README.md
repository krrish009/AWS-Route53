# AWS Route 53 Console Clone

An unofficial educational full-stack implementation of a Route 53-style DNS management console for the Scaler SDE assignment. It uses Next.js, TypeScript, Cloudscape, FastAPI and SQLite. It never connects to AWS or changes real DNS records.

Repository: https://github.com/krrish009/AWS-Route53

**Release status:** planned feature implementation is complete. The latest full backend suite, production frontend build, browser acceptance checks and hosted deployment still require final verification. No hosted URL is claimed yet.

## Features

- Mock sign-in/sign-out, persistent cookie sessions and protected console routes.
- Public/private hosted zone creation, listing, description editing and deletion.
- DNS record set CRUD for A, AAAA, CNAME, TXT, MX, NS, PTR, SRV and CAA.
- Automatic simulated apex NS and SOA records, protected from modification/deletion.
- Search, type filters, sorting, pagination, record details, validation errors and confirmations.
- BIND zone import, BIND/JSON export, transactional bulk record deletion.
- Persistent light/dark mode preference and keyboard shortcuts.
- AWS-style dashboard, global navigation, side navigation and breadcrumbs. Traffic policies, health checks, domains, resolver, profiles, DNSSEC and tags are informational placeholders.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Cloudscape |
| Backend | Python, FastAPI, Uvicorn |
| Persistence | SQLite, SQLAlchemy 2 |
| Validation | Pydantic, dnspython |
| Verification | pytest, FastAPI TestClient, Node HTTP smoke test, manual browser checklist |
| Deployment | Docker, persistent volume, HTTPS reverse proxy |

## Architecture

```mermaid
flowchart LR
    B[Browser] --> N[Next.js console]
    N -->|same-origin /api proxy| F[FastAPI]
    F --> A[Session and ownership checks]
    A --> V[DNS and request validation]
    V --> S[(SQLite)]
```

The frontend sends JSON through the Next.js rewrite, which forwards cookies and requests to FastAPI. FastAPI validates inputs and session ownership, then uses SQLAlchemy transactions to persist changes. The production Docker configuration runs both services together; FastAPI binds only to loopback.

## Repository structure

```text
AWS-Route53/
├── backend/
│   ├── app/             # models, sessions, DNS validation and routers
│   ├── tests/           # backend automated tests
│   ├── deploy/          # Docker image and startup supervisor
│   ├── requirements.txt
│   └── README.md        # detailed backend API documentation
├── frontend/
│   ├── app/             # Next.js pages and dynamic routes
│   ├── components/      # console, forms, tables, dialogs
│   ├── lib/             # typed API client
│   ├── config/          # navigation
│   ├── scripts/         # HTTP integration smoke test
│   └── TESTING.md
├── .gitignore
└── README.md
```

## Local development

Requirements: Git, Node.js 20.9+ (22 LTS recommended), npm and Python 3.11+.

```bash
git clone https://github.com/krrish009/AWS-Route53.git
cd AWS-Route53
```

### Terminal 1 — FastAPI

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m uvicorn app.main:app --reload --port 8000
```

Windows PowerShell activation: `.venv\Scripts\Activate.ps1`.

The database initializes on startup at backend/data/route53.db. To override it, set DATABASE_PATH in the environment before starting the API. Backend .env.example documents variables; it is not automatically loaded.

- Health: http://127.0.0.1:8000/api/health
- Swagger UI: http://127.0.0.1:8000/docs

### Terminal 2 — Next.js

Open another terminal from the repository root.

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000. Keep both servers running. The default API_ORIGIN is http://127.0.0.1:8000. In production, the rewrite target is determined at build time.

### Demo sign-in

| Field | Public demo value |
| --- | --- |
| Account ID | 123456789012 |
| Username | demo-user |
| Password | Route53Demo@123 |

Credentials are prefilled and read-only in the frontend. All demo visitors share one workspace. Session lifetime is 24 hours, or seven days with Keep me signed in. Tokens are randomly generated and stored as hashes; cookies are HttpOnly and SameSite=Strict. Use COOKIE_SECURE=true on HTTPS.

## Database schema

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ HOSTED_ZONES : owns
    HOSTED_ZONES ||--o{ RECORD_SETS : contains
    USERS {
        string id PK
        string username UK
        datetime created_at
    }
    SESSIONS {
        string id PK
        string user_id FK
        string token_hash UK
        datetime expires_at
        datetime created_at
    }
    HOSTED_ZONES {
        string id PK
        string user_id FK
        string domain_name
        string zone_type
        string description
        datetime created_at
        datetime updated_at
    }
    RECORD_SETS {
        string id PK
        string zone_id FK
        string name
        string record_type
        json values
        int ttl
        datetime created_at
        datetime updated_at
    }
```

IDs are UUID hex strings. Foreign keys and cascading deletes are enabled. Record sets are unique by (zone_id, name, record_type). Schema version 1 is initialized in a transaction using SQLite user_version. Domain names are normalized and record values validated before writes.

## API reference

All resource endpoints require the demo session cookie. Responses are JSON except successful 204 deletions/logout.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/health | Health check |
| POST | /api/auth/login | Create session |
| GET | /api/auth/me | Current identity (401 for guests) |
| GET | /api/auth/me?optional=true | Session bootstrap; identity or null (200) |
| POST | /api/auth/logout | Revoke session |
| GET | /api/zones | List/filter/sort zones |
| POST | /api/zones | Create zone |
| GET | /api/zones/{id} | Zone details |
| PATCH | /api/zones/{id} | Update description |
| DELETE | /api/zones/{id} | Delete zone |
| GET | /api/zones/{id}/records | List/filter/sort records |
| POST | /api/zones/{id}/records | Create record set |
| GET | /api/zones/{id}/records/{record_id} | Record details |
| PATCH | /api/zones/{id}/records/{record_id} | Update record set |
| DELETE | /api/zones/{id}/records/{record_id} | Delete record set |
| POST | /api/zones/{id}/record-tools/import | Import BIND |
| GET | /api/zones/{id}/record-tools/export?format=json | Export JSON or BIND |
| POST | /api/zones/{id}/record-tools/bulk-delete | Delete selected sets atomically |

List endpoints return items, total, page and page_size. Errors: 401 unauthenticated, 404 missing/non-owned resource, 409 conflict, 422 invalid input. See [backend API documentation](backend/README.md) and generated Swagger for full schemas.

### Example record

```json
{
  "name": "www",
  "record_type": "A",
  "values": ["192.0.2.1"],
  "ttl": 300
}
```

Relative names are expanded within the selected zone. Use @ or empty name for its apex. DNS targets should be fully qualified. Existing custom records must be deleted before deleting a zone.

### Sample BIND import

```dns
$TTL 300
www IN A 192.0.2.1
ipv6 IN AAAA 2001:db8::1
blog IN CNAME example.net.
@ IN MX 10 mail.example.net.
@ IN TXT "verification=demo"
```

Import is transactional, supports up to 500 custom record sets and skips default apex NS/SOA. Conflicts reject the batch. Export includes all records in the zone.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Alt/Option + Shift + H | Hosted zones |
| Alt/Option + Shift + N | Create zone or record on the corresponding list page |
| Alt/Option + Shift + D | Toggle dark mode |
| Alt/Option + Shift + S | Focus global search |

## Verification

From backend with its virtual environment active:

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

From frontend:

```bash
npm install
npm run typecheck
npm run build
npm run smoke
```

For the smoke test, keep the application running on port 3000 or set SMOKE_ORIGIN. It creates and removes its own disposable resources. Follow [the browser acceptance checklist](frontend/TESTING.md) for rendering and workflow checks.

Verified on the developer's Mac at commit 10: 54 backend tests passed. Subsequent commits added tests; expected final count is 69, pending full execution. Production frontend build and browser visual fidelity are not yet verified. The npm lockfile should be generated and retained after a successful dependency installation.

## Deployment

The supplied Dockerfile packages the Next.js standalone server and FastAPI in one service. A persistent volume preserves SQLite data.

```bash
docker build -f backend/deploy/Dockerfile -t route53-demo .
docker run --rm -p 3000:3000 -e COOKIE_SECURE=false \
  -v route53-data:/var/data route53-demo
```

See [deployment guide](backend/deploy/README.md) for Render configuration, HTTPS cookies, health checks and persistent storage. The Docker build and hosted deployment have not yet been executed. A hosting account and any required billing authorization are needed before provisioning.

## Limitations

This is a shared educational demo, not a production DNS control plane. There is no actual AWS access, IAM, billing, DNS delegation, VPC association, DNSSEC, advanced routing, alias targets or registered-domain management. Visual similarity is an approximation, not pixel-perfect certification. Never enter real AWS credentials or confidential DNS data.


## Acknowledgments and provenance

This educational project follows the Scaler AWS Route53 clone assignment. The AWS Route 53 console is the visual and workflow reference; AWS and Route 53 are names of Amazon Web Services products. This repository is not an official AWS product.

- [AWS Route 53 developer guide](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html): reference for terminology and DNS workflows.
- [Cloudscape Design System](https://cloudscape.design/): third-party interface components, styling and design patterns.
- [Next.js](https://nextjs.org/docs), [React](https://react.dev/) and [TypeScript](https://www.typescriptlang.org/docs/): frontend framework, UI runtime and language tooling.
- [FastAPI](https://fastapi.tiangolo.com/), [Uvicorn](https://www.uvicorn.org/), [SQLAlchemy](https://docs.sqlalchemy.org/), [SQLite](https://www.sqlite.org/docs.html) and [dnspython](https://dnspython.readthedocs.io/): backend runtime, database access and DNS parsing/validation.
- [pytest](https://docs.pytest.org/) and [HTTPX](https://www.python-httpx.org/): backend testing dependencies.

Third-party packages are installed as dependencies and remain subject to their respective upstream licenses and notices. Their implementation is not claimed as the author's own.

ChatGPT provided substantial AI assistance with project implementation, debugging, documentation, deployment and testing. The Git history records the development changes. This acknowledgment is not a certification of independent authorship, originality, or compliance with any separate assessment rules.
