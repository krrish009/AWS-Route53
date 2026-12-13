from fastapi.testclient import TestClient
from app.main import app


def test_health():
    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


def test_openapi():
    with TestClient(app) as client:
        assert client.get("/openapi.json").status_code == 200
