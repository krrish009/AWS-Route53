from contextlib import asynccontextmanager
from fastapi import FastAPI
from .database import engine, migrate
from .routers.auth import router as auth_router
from .routers.zones import router as zones_router
from .routers.records import router as records_router
from .routers.record_tools import router as record_tools_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    migrate(engine)
    yield


app = FastAPI(title="Route 53 Demo API", version="0.1.0", lifespan=lifespan)
app.include_router(auth_router)
app.include_router(zones_router)
app.include_router(records_router)
app.include_router(record_tools_router)


@app.get("/api/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
