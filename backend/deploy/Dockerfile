# Build context must be the repository root.
FROM node:22-bookworm-slim AS web
WORKDIR /app
COPY frontend/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install --no-audit --no-fund; fi
COPY frontend/ ./
ENV NEXT_TELEMETRY_DISABLED=1
ENV API_ORIGIN=http://127.0.0.1:8000
ENV NEXT_STANDALONE=1
RUN npm run build

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN python3 -m venv /opt/venv
COPY backend/requirements.txt /app/backend/requirements.txt
RUN /opt/venv/bin/pip install --no-cache-dir -r /app/backend/requirements.txt
COPY backend/app /app/backend/app
COPY backend/deploy/start.py /app/start.py
COPY --from=web /app/.next/standalone /app/frontend
COPY --from=web /app/.next/static /app/frontend/.next/static
RUN mkdir -p /var/data
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PYTHONUNBUFFERED=1 PORT=3000 DATABASE_PATH=/var/data/route53.db COOKIE_SECURE=true
EXPOSE 3000
CMD ["/opt/venv/bin/python", "/app/start.py"]
