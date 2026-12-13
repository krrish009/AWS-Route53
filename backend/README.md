# Database foundation

The backend uses SQLAlchemy 2 and a local SQLite file. Start the API as described in the root README; the FastAPI lifespan initializes the schema on startup.

- Default database: `backend/data/route53.db`.
- Override with the `DATABASE_PATH` environment variable (a filesystem path, not a connection URL).
- Mount persistent storage in production. Do not commit the database file.
- SQLite foreign keys are enabled for every connection.
- Schema version 1 is initialized transactionally using SQLite's user_version. Repeated startup is safe. Future schema changes require explicit incremental migrations; this is not an Alembic setup.

## Tables

| Table | Purpose |
| --- | --- |
| users | Local demo identity |
| sessions | Hashed session token and expiration, linked to a user |
| hosted_zones | Domain, zone type and description, linked to a user |
| record_sets | DNS name, type, JSON list of values and TTL, linked to a hosted zone |

Identifiers are generated UUID hex strings. Dates are stored in UTC. Simple record sets are unique by zone, name and type. SOA is supported by the schema in addition to the nine assignment types. Deleting a user cascades to their zones and sessions; deleting a zone cascades to records. DNS-specific validation and ownership enforcement will be implemented in the API layer.

## Verification

Install development dependencies and run the tests from backend with a disposable database path:

```bash
python -m pip install -r requirements-dev.txt
DATABASE_PATH="$(mktemp -d)/health.db" python -m pytest -q
```

Hosted zone CRUD is available. DNS record CRUD is pending. The demo identity is created on successful login.

## Demo authentication

POST /api/auth/login accepts the public demonstration account ID 123456789012, username demo-user and password Route53Demo@123, with an optional remember boolean. GET /api/auth/me checks the session; POST /api/auth/logout revokes it.

All visitors intentionally share the same demo identity and workspace. Do not use this mocked system for confidential data or production authentication. Tokens are random and only their SHA-256 hashes are stored in SQLite. Cookies are HttpOnly, SameSite=Strict and expire after 24 hours or seven days. Set COOKIE_SECURE=true for an HTTPS deployment. The frontend uses the same-origin Next.js API proxy. No real credentials are accepted by the frontend.

## Hosted zone API

All hosted zone endpoints require a valid demo session cookie.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/zones | List and search hosted zones |
| POST | /api/zones | Create a hosted zone |
| GET | /api/zones/{zone_id} | Read a hosted zone |
| PATCH | /api/zones/{zone_id} | Update description |
| DELETE | /api/zones/{zone_id} | Delete a hosted zone |

Create accepts domain_name, zone_type (public or private), and optional description (up to 256 characters). Domain names are normalized to lowercase ASCII/IDNA and validated. Multiple zones may have the same domain; each has a separate ID. New zones receive simulated NS and SOA records in the same transaction. No DNS delegation or VPC association occurs.

List supports search (domain, description, ID), zone_type, page (1-based), page_size (1–100), sort_by (domain_name, zone_type, created_at, record_count, description, id) and sort_order (asc or desc). Response contains items, total, page and page_size. Record counts come from SQLite.

PATCH accepts description only; domain and zone type are immutable. DELETE returns 409 while non-default records remain, otherwise 204. Missing and non-owned resources return 404; missing or expired sessions return 401. Invalid inputs return 422. All demo visitors still share one demo identity.
