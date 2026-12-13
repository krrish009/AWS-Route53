from fastapi import FastAPI

app = FastAPI(title="Route 53 Demo API", version="0.1.0")


@app.get("/api/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
