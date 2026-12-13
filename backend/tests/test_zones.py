import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session as DbSession
from app.auth import COOKIE, DEMO_ACCOUNT, DEMO_USER, DEMO_PASSWORD, token_hash
from app.database import get_db, make_engine, migrate
from app.main import app
from app.models import HostedZone, RecordSet, Session, User, utc_now
from datetime import timedelta


@pytest.fixture
def context(tmp_path):
    engine = make_engine(tmp_path / "zones.db")
    migrate(engine)
    def override():
        with DbSession(engine) as db:
            yield db
    app.dependency_overrides[get_db] = override
    try:
        with TestClient(app) as client:
            yield client, engine
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()


def login(client):
    assert client.post("/api/auth/login", json=dict(account_id=DEMO_ACCOUNT, username=DEMO_USER, password=DEMO_PASSWORD)).status_code == 200


def create(client, domain="example.com", **kwargs):
    response = client.post("/api/zones", json={"domain_name": domain, **kwargs})
    assert response.status_code == 201, response.text
    return response.json()


def test_auth_required(context):
    client, _ = context
    for method, path, body in [("GET", "/api/zones", None), ("POST", "/api/zones", {"domain_name":"example.com"}), ("GET", "/api/zones/missing", None), ("PATCH", "/api/zones/missing", {"description":"test"}), ("DELETE", "/api/zones/missing", None)]:
        assert client.request(method, path, json=body).status_code == 401


def test_crud_and_defaults(context):
    client, engine = context
    login(client)
    zone = create(client, " Example.COM. ", description="demo")
    path = "/api/zones/" + zone["id"]
    assert zone["domain_name"] == "example.com" and zone["record_count"] == 2
    engine.dispose()
    assert client.get(path).json() == zone
    with DbSession(engine) as db:
        assert {r.record_type for r in db.scalars(select(RecordSet))} == {"NS", "SOA"}
    assert client.patch(path, json={"description":"updated"}).json()["description"] == "updated"
    assert client.patch(path, json={"domain_name":"other.com"}).status_code == 422
    assert client.delete(path).status_code == 204
    assert client.get(path).status_code == 404
    with DbSession(engine) as db:
        assert db.scalar(select(RecordSet)) is None


@pytest.mark.parametrize("domain", ["", "https://example.com", "-bad.com", "foo..com", "a"*64+".com", "*.example.com", "a b.com"])
def test_invalid_domain(context, domain):
    client, _ = context
    login(client)
    assert client.post("/api/zones", json={"domain_name":domain}).status_code == 422


def test_search_sort_and_pagination(context):
    client, _ = context
    login(client)
    create(client, "b.example.com", description="100% literal", zone_type="private")
    create(client, "a.example.com")
    create(client, "c.example.com")
    page = client.get("/api/zones", params={"page_size":1,"page":2,"sort_order":"desc"}).json()
    assert page["total"] == 3 and page["items"][0]["domain_name"] == "b.example.com"
    assert client.get("/api/zones", params={"search":"%"}).json()["total"] == 1
    assert client.get("/api/zones", params={"zone_type":"private","search":"EXAMPLE"}).json()["total"] == 1
    assert client.get("/api/zones", params={"page_size":101}).status_code == 422


def test_duplicate_domains_allowed(context):
    client, _ = context
    login(client)
    assert create(client)["id"] != create(client)["id"]


def test_isolation(context):
    client, engine = context
    login(client)
    with DbSession(engine) as db:
        user = User(username="other")
        db.add(user)
        db.flush()
        zone = HostedZone(user_id=user.id, domain_name="other.example.com", zone_type="public")
        db.add(zone)
        db.commit()
        zone_id = zone.id
    path = "/api/zones/" + zone_id
    assert client.get("/api/zones").json()["total"] == 0
    assert client.get(path).status_code == 404
    assert client.patch(path, json={"description":"no"}).status_code == 404
    assert client.delete(path).status_code == 404


def test_delete_requires_empty_zone(context):
    client, engine = context
    login(client)
    zone = create(client)
    with DbSession(engine) as db:
        db.add(RecordSet(zone_id=zone["id"], name="www.example.com", record_type="A", values=["192.0.2.1"], ttl=300))
        db.commit()
    path = "/api/zones/" + zone["id"]
    assert client.get(path).json()["record_count"] == 3
    assert client.delete(path).status_code == 409
    assert client.get(path).status_code == 200
