# Local development

Requirements: Node.js 20.9+ (supported LTS recommended), npm, Python 3.11+ and Git.

## Backend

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

## Frontend

In another terminal, from the repository root:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 and select Check API connection.

## Verification

From backend run `python -m pytest`. From frontend run `npm run typecheck` and `npm run build` after installing dependencies. Generate and commit the npm lockfile after successful installation.

This milestone provides the initial development foundation. Authentication, persistence and DNS CRUD are not yet implemented.
