from datetime import timedelta
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session as DbSession
from app.auth import COOKIE, DEMO_ACCOUNT, DEMO_USER, DEMO_PASSWORD, token_hash
from app.database import get_db, make_engine, migrate
from app.main import app
from app.models import Session, utc_now

PAYLOAD = dict(account_id=DEMO_ACCOUNT, username=DEMO_USER, password=DEMO_PASSWORD)


@pytest.fixture
def auth_db(tmp_path):
    engine = make_engine(tmp_path / "auth.db")
    migrate(engine)
    def override():
        with DbSession(engine) as db:
            yield db
    app.dependency_overrides[get_db] = override
    yield engine
    app.dependency_overrides.pop(get_db, None)
    engine.dispose()


def test_login_persists_and_hashes_token(auth_db):
    with TestClient(app) as client:
        response = client.post("/api/auth/login", json=PAYLOAD)
        assert response.status_code == 200
        assert response.json()["username"] == DEMO_USER
        token = client.cookies[COOKIE]
        assert "HttpOnly" in response.headers["set-cookie"]
        assert "Max-Age=86400" in response.headers["set-cookie"]
        with DbSession(auth_db) as db:
            assert db.scalar(select(Session)).token_hash == token_hash(token)
        assert client.get("/api/auth/me").status_code == 200
    auth_db.dispose()
    with TestClient(app) as client:
        client.cookies.set(COOKIE, token)
        assert client.get("/api/auth/me").status_code == 200


@pytest.mark.parametrize("field,value", [("password", "wrong"), ("username", "wrong"), ("account_id", "wrong"), ("password", "é")])
def test_invalid_credentials(auth_db, field, value):
    with TestClient(app) as client:
        assert client.post("/api/auth/login", json={**PAYLOAD, field: value}).status_code == 401
        assert client.get("/api/auth/me").status_code == 401


def test_missing_fields(auth_db):
    with TestClient(app) as client:
        assert client.post("/api/auth/login", json={}).status_code == 422


def test_remember_and_logout(auth_db):
    with TestClient(app) as client:
        response = client.post("/api/auth/login", json={**PAYLOAD, "remember": True})
        assert "Max-Age=604800" in response.headers["set-cookie"]
        token = client.cookies[COOKIE]
        assert client.post("/api/auth/logout").status_code == 204
        client.cookies.set(COOKIE, token)
        assert client.get("/api/auth/me").status_code == 401


def test_expired_session(auth_db):
    with TestClient(app) as client:
        client.post("/api/auth/login", json=PAYLOAD)
        with DbSession(auth_db) as db:
            db.scalar(select(Session)).expires_at = utc_now() - timedelta(seconds=1)
            db.commit()
        assert client.get("/api/auth/me").status_code == 401


def test_relogin_revokes_previous_token(auth_db):
    with TestClient(app) as client:
        client.post("/api/auth/login", json=PAYLOAD)
        old = client.cookies[COOKIE]
        client.post("/api/auth/login", json=PAYLOAD)
        assert old != client.cookies[COOKIE]
    with TestClient(app) as client:
        client.cookies.set(COOKIE, old)
        assert client.get("/api/auth/me").status_code == 401


def test_optional_session_guest_and_authenticated(auth_db):
    with TestClient(app) as client:
        guest = client.get("/api/auth/me?optional=true")
        assert guest.status_code == 200
        assert guest.json() is None
        assert guest.headers["cache-control"] == "no-store"
        assert client.get("/api/auth/me").status_code == 401
        assert client.get("/api/zones").status_code == 401
        signed_in = client.post("/api/auth/login", json=PAYLOAD)
        assert signed_in.status_code == 200
        assert client.get("/api/auth/me?optional=true").json() == signed_in.json()
        client.post("/api/auth/logout")
        assert client.get("/api/auth/me?optional=true").json() is None


def test_optional_session_expired(auth_db):
    with TestClient(app) as client:
        client.post("/api/auth/login", json=PAYLOAD)
        with DbSession(auth_db) as db:
            db.scalar(select(Session)).expires_at = utc_now() - timedelta(seconds=1)
            db.commit()
        guest = client.get("/api/auth/me?optional=true")
        assert guest.status_code == 200
        assert guest.json() is None
        assert client.get("/api/auth/me").status_code == 401
