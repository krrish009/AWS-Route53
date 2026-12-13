import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.database import make_engine, migrate
from app.models import HostedZone, RecordSet, User


@pytest.fixture
def db(tmp_path):
    engine = make_engine(tmp_path / "test.db")
    migrate(engine)
    yield engine
    engine.dispose()


def populate(engine):
    with Session(engine) as s:
        user = User(username="demo")
        s.add(user)
        s.flush()
        zone = HostedZone(user_id=user.id, domain_name="example.com", zone_type="public")
        s.add(zone)
        s.flush()
        s.add(RecordSet(zone_id=zone.id, name="example.com", record_type="A", values=["192.0.2.1"], ttl=300))
        zone_id = zone.id
        s.commit()
        return zone_id


def test_persistence_and_idempotent_migration(tmp_path):
    path = tmp_path / "persist.db"
    first = make_engine(path)
    migrate(first)
    zone_id = populate(first)
    first.dispose()
    second = make_engine(path)
    migrate(second)
    with Session(second) as s:
        assert s.get(HostedZone, zone_id).domain_name == "example.com"
        assert s.scalar(select(RecordSet)).values == ["192.0.2.1"]
    second.dispose()


def test_foreign_key(db):
    with Session(db) as s:
        s.add(HostedZone(user_id="missing", domain_name="example.com", zone_type="public"))
        with pytest.raises(IntegrityError):
            s.commit()


def test_cascade(db):
    zone_id = populate(db)
    with Session(db) as s:
        s.delete(s.get(HostedZone, zone_id))
        s.commit()
        assert s.scalar(select(RecordSet)) is None


@pytest.mark.parametrize("kind,ttl", [("A",300),("A",-1),("INVALID",300)])
def test_record_constraints(db, kind, ttl):
    zone_id = populate(db)
    with Session(db) as s:
        s.add(RecordSet(zone_id=zone_id, name="example.com" if ttl == 300 else "www.example.com", record_type=kind, values=["192.0.2.2"], ttl=ttl))
        with pytest.raises(IntegrityError):
            s.commit()


def test_future_schema_rejected(db):
    with db.begin() as c:
        c.exec_driver_sql("PRAGMA user_version=99")
    with pytest.raises(RuntimeError):
        migrate(db)
