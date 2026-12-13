import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session as DbSession

from app.auth import DEMO_ACCOUNT, DEMO_USER, DEMO_PASSWORD
from app.database import get_db, make_engine, migrate
from app.main import app
from app.models import HostedZone, User


@pytest.fixture
def context(tmp_path):
    engine = make_engine(tmp_path / "records.db")
    migrate(engine)

    def override():
        with DbSession(engine) as db:
            yield db

    app.dependency_overrides[get_db] = override
    try:
        with TestClient(app) as client:
            assert client.post("/api/auth/login", json=dict(account_id=DEMO_ACCOUNT, username=DEMO_USER, password=DEMO_PASSWORD)).status_code == 200
            zone = client.post("/api/zones", json={"domain_name": "example.com"}).json()
            yield client, engine, "/api/zones/" + zone["id"] + "/records"
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()


def add(client, path, **kwargs):
    body = {"name": "www", "record_type": "A", "values": ["192.0.2.1"], "ttl": 300, **kwargs}
    return client.post(path, json=body)


@pytest.mark.parametrize("kind,value", [
    ("A", "192.0.2.1"), ("AAAA", "2001:db8::1"), ("CNAME", "example.net"),
    ("TXT", "hello world"), ("MX", "10 mail.example.net"), ("NS", "ns.example.net"),
    ("PTR", "host.example.net"), ("SRV", "0 5 443 target.example.net"),
    ("CAA", '0 issue "letsencrypt.org"'),
])
def test_all_required_types(context, kind, value):
    client, _, path = context
    response = add(client, path, name="_sip._tcp" if kind == "SRV" else "www", record_type=kind, values=[value])
    assert response.status_code == 201, response.text
    record = response.json()
    assert record["record_type"] == kind and not record["protected"]
    assert client.get(path + "/" + record["id"]).json() == record


def test_crud_persistence_and_counts(context):
    client, engine, path = context
    record = add(client, path).json()
    url = path + "/" + record["id"]
    engine.dispose()
    assert client.get(url).json()["values"] == ["192.0.2.1"]
    edited = client.patch(url, json={"ttl": 60, "values": ["192.0.2.2"]})
    assert edited.status_code == 200 and edited.json()["ttl"] == 60
    assert client.get(path.removesuffix("/records")).json()["record_count"] == 3
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404
    assert client.get(path.removesuffix("/records")).json()["record_count"] == 2


@pytest.mark.parametrize("kind,value", [
    ("A", "999.0.0.1"), ("AAAA", "192.0.2.1"), ("CNAME", "a b"),
    ("MX", "x mail.example.net"), ("NS", "bad..example.net"),
    ("PTR", "bad..example.net"), ("SRV", "0 5 99999 target.example.net"),
    ("CAA", '999 issue "example.net"'), ("TXT", '"' + "x" * 256 + '"'),
])
def test_bad_values(context, kind, value):
    client, _, path = context
    assert add(client, path, record_type=kind, values=[value]).status_code == 422


def test_conflicts_and_apex(context):
    client, _, path = context
    assert add(client, path).status_code == 201
    assert add(client, path).status_code == 409
    assert add(client, path, record_type="CNAME", values=["example.net"]).status_code == 409
    assert add(client, path, name="", record_type="CNAME", values=["example.net"]).status_code == 422
    assert add(client, path, name="other.net.").status_code == 422
    assert add(client, path, ttl=-1).status_code == 422
    assert add(client, path, name="alias", record_type="CNAME", values=["example.net", "other.net"]).status_code == 422
    assert add(client, path, name="alias", record_type="CNAME", values=["example.net"]).status_code == 201
    assert add(client, path, name="alias").status_code == 409


def test_defaults_protected(context):
    client, _, path = context
    for record in client.get(path).json()["items"]:
        assert record["protected"]
        assert client.patch(path + "/" + record["id"], json={"ttl": 5}).status_code == 409
        assert client.delete(path + "/" + record["id"]).status_code == 409


def test_search_filter_pagination(context):
    client, _, path = context
    add(client, path, name="b", ttl=10)
    add(client, path, name="a", ttl=20)
    result = client.get(path, params={"record_type":"A", "sort_by":"ttl", "sort_order":"desc", "page_size":1, "page":2}).json()
    assert result["total"] == 2 and result["items"][0]["name"] == "b.example.com"
    assert client.get(path, params={"search":"192.0.2.1"}).json()["total"] == 2
    assert client.get(path, params={"search":"a.example.com"}).json()["total"] == 1


def test_isolation_and_auth(context):
    client, engine, path = context
    record = add(client, path).json()
    another = client.post("/api/zones", json={"domain_name":"another.example.com"}).json()
    assert client.get("/api/zones/" + another["id"] + "/records/" + record["id"]).status_code == 404
    with DbSession(engine) as db:
        user = User(username="other")
        db.add(user)
        db.flush()
        zone = HostedZone(user_id=user.id, domain_name="private.example.com", zone_type="private")
        db.add(zone)
        db.commit()
        foreign_path = "/api/zones/" + zone.id + "/records"
    assert client.get(foreign_path).status_code == 404
    assert add(client, foreign_path).status_code == 404
    client.post("/api/auth/logout")
    assert client.get(path).status_code == 401
    assert add(client, path).status_code == 401


def test_bind_import_export(context):
    import json
    client, _, path = context
    tools = path.removesuffix("/records") + "/record-tools"
    content = '$TTL 300\nwww IN A 192.0.2.10\nwww IN A 192.0.2.11\n@ IN TXT "demo"\n'
    response = client.post(tools + "/import", json={"text": content})
    assert response.status_code == 201, response.text
    assert response.json()["created"] == 2
    exported = client.get(tools + "/export", params={"format": "json"}).json()
    assert len(json.loads(exported["content"])["records"]) == 4
    bind = client.get(tools + "/export", params={"format": "bind"}).json()["content"]
    assert "www.example.com. 300 IN A 192.0.2.10" in bind
    assert client.post(tools + "/import", json={"text": content}).status_code == 409


def test_import_atomic_and_directives(context):
    client, _, path = context
    tools = path.removesuffix("/records") + "/record-tools"
    assert add(client, path, name="z").status_code == 201
    response = client.post(tools + "/import", json={"text": "$TTL 300\na IN A 192.0.2.1\nz IN A 192.0.2.2"})
    assert response.status_code == 409
    assert client.get(path, params={"search": "a.example.com"}).json()["total"] == 0
    assert client.post(tools + "/import", json={"text": "$INCLUDE /etc/passwd"}).status_code == 422


def test_bulk_delete_atomic(context):
    client, _, path = context
    tools = path.removesuffix("/records") + "/record-tools"
    a = add(client, path, name="a").json()["id"]
    b = add(client, path, name="b").json()["id"]
    default = next(r["id"] for r in client.get(path).json()["items"] if r["protected"])
    assert client.post(tools + "/bulk-delete", json={"ids": [a, default]}).status_code == 409
    assert client.get(path + "/" + a).status_code == 200
    assert client.post(tools + "/bulk-delete", json={"ids": [a, b]}).json()["deleted"] == 2
    assert client.get(path).json()["total"] == 2


def test_record_tools_require_auth(context):
    client, _, path = context
    tools = path.removesuffix("/records") + "/record-tools"
    client.post("/api/auth/logout")
    assert client.get(tools + "/export").status_code == 401
    assert client.post(tools + "/import", json={"text": "$TTL 300\nwww IN A 192.0.2.1"}).status_code == 401
    assert client.post(tools + "/bulk-delete", json={"ids": ["missing"]}).status_code == 401


@pytest.mark.parametrize("text", [
    "$TTL 300\nother.net. IN A 192.0.2.1",
    "$TTL 300\nwww IN CNAME a.example.net.\nwww IN CNAME b.example.net.",
    "$TTL 300\nwww 60 IN A 192.0.2.1\nwww 120 IN A 192.0.2.2",
])
def test_import_rejects_silent_data_loss(context, text):
    client, _, path = context
    tools = path.removesuffix("/records") + "/record-tools"
    assert client.post(tools + "/import", json={"text": text}).status_code == 422
    assert client.get(path).json()["total"] == 2


def test_bind_export_import_roundtrip(context):
    client, _, path = context
    assert add(client, path).status_code == 201
    content = client.get(path.removesuffix("/records") + "/record-tools/export?format=bind").json()["content"]
    second = client.post("/api/zones", json={"domain_name":"example.com"}).json()
    second_path = "/api/zones/" + second["id"]
    result = client.post(second_path + "/record-tools/import", json={"text": content})
    assert result.status_code == 201, result.text
    assert result.json() == {"created": 1, "skipped_defaults": 2}
    assert client.get(second_path + "/records", params={"record_type":"A"}).json()["items"][0]["values"] == ["192.0.2.1"]
