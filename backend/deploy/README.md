# Deployment

The Docker image builds the Next.js standalone application and runs it alongside FastAPI. Only the frontend listens publicly; the API listens on loopback and is reached via the existing same-origin /api proxy. SQLite data lives in /var/data/route53.db. The supervisor shuts down both processes if either fails.

## Run locally with Docker

From the repository root:

```bash
docker build -f backend/deploy/Dockerfile -t route53-demo .
docker run --rm -p 3000:3000 -e COOKIE_SECURE=false \
  -v route53-data:/var/data route53-demo
```

Open http://localhost:3000. The named volume survives container replacement. Do not set COOKIE_SECURE=false for public HTTPS hosting.

## Render deployment

1. Sign in to https://dashboard.render.com and create a Web Service from the GitHub repository krrish009/AWS-Route53 (main).
2. Choose Docker as the runtime. Leave Root Directory empty, set Dockerfile Path to ./backend/deploy/Dockerfile, and use repository root (.) as the Docker build context. Leave Docker Command empty.
3. Choose a paid instance with a persistent disk if retaining database changes between redeployments is required. Attach a disk at /var/data (1 GB is a reasonable starting size).
4. Set DATABASE_PATH=/var/data/route53.db, COOKIE_SECURE=true and PORT=10000. Do not change API_ORIGIN; the image intentionally builds the proxy against loopback.
5. Set the health check path to /api/health. Deploy the web service.
6. Open its assigned HTTPS URL, sign in with the prefilled demo identity, create a disposable hosted zone and record, refresh, then delete them. Verify export/import and sign out. Redeploy and verify persistence with a disposable test resource, then remove it.
7. Run the smoke test from frontend using SMOKE_ORIGIN set to the assigned URL.

Render documentation: https://render.com/docs/docker, https://render.com/docs/web-services, https://render.com/docs/disks.

Render free services have ephemeral filesystems and cannot provide the persistent disk required here. Verify current prices before authorizing paid hosting. No service has been provisioned by this commit.

## Operational notes

- Use one service instance with the persistent SQLite volume. Use a SQLite-consistent backup (SQLite backup API) before destructive updates.
- The demo identity is intentionally shared. Never store confidential information or real credentials. This is not production authentication or a DNS resolver.
- Check the build logs if npm dependencies or TypeScript fail. Generate and retain a verified npm lockfile for repeatable installs; the repository does not yet contain one.
- Do not publish a live URL until the build, health check and browser workflows have been verified.
