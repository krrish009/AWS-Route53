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

Authentication and resource CRUD are not available in this milestone. The database does not automatically seed users or hosted zones.
