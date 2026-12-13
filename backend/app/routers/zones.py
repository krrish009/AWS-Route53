import re
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..auth import require_user
from ..database import get_db
from ..models import HostedZone, RecordSet, User

router = APIRouter(prefix="/api/zones", tags=["hosted zones"])
ZoneType = Literal["public", "private"]
LABEL = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?")


def normalize_domain(value: str) -> str:
    value = value.strip()
    if value.endswith("."):
        value = value[:-1]
    try:
        value = value.encode("idna").decode("ascii").lower()
    except UnicodeError as exc:
        raise ValueError("Invalid domain name") from exc
    if not value or len(value) > 253 or not all(LABEL.fullmatch(label) for label in value.split(".")):
        raise ValueError("Enter a valid domain name")
    return value


class ZoneCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    domain_name: str = Field(min_length=1, max_length=254)
    zone_type: ZoneType = "public"
    description: str = Field(default="", max_length=256)

    @field_validator("domain_name")
    @classmethod
    def validate_domain(cls, value):
        return normalize_domain(value)


class ZoneUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    description: str = Field(max_length=256)


class ZoneRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    domain_name: str
    zone_type: ZoneType
    description: str
    record_count: int
    created_at: datetime
    updated_at: datetime


class ZonePage(BaseModel):
    items: list[ZoneRead]
    total: int
    page: int
    page_size: int


def owned_zone(zone_id: str, user: User, db: Session) -> HostedZone:
    zone = db.scalar(select(HostedZone).where(HostedZone.id == zone_id, HostedZone.user_id == user.id))
    if zone is None:
        raise HTTPException(404, "Hosted zone not found")
    return zone


def present(zone: HostedZone, count: int) -> ZoneRead:
    return ZoneRead(id=zone.id, domain_name=zone.domain_name, zone_type=zone.zone_type,
                    description=zone.description, record_count=count,
                    created_at=zone.created_at, updated_at=zone.updated_at)


def count_records(db: Session, zone_id: str) -> int:
    return db.scalar(select(func.count()).select_from(RecordSet).where(RecordSet.zone_id == zone_id)) or 0


@router.get("", response_model=ZonePage)
def list_zones(user: User = Depends(require_user), db: Session = Depends(get_db),
               search: str = Query("", max_length=254), zone_type: ZoneType | None = None,
               page: int = Query(1, ge=1, le=1000000), page_size: int = Query(20, ge=1, le=100),
               sort_by: Literal["domain_name", "zone_type", "created_at", "record_count", "description", "id"] = "domain_name",
               sort_order: Literal["asc", "desc"] = "asc"):
    conditions = [HostedZone.user_id == user.id]
    if search.strip():
        term = search.strip().lower()
        conditions.append(or_(*[func.lower(column).contains(term, autoescape=True) for column in
                               (HostedZone.domain_name, HostedZone.description, HostedZone.id)]))
    if zone_type:
        conditions.append(HostedZone.zone_type == zone_type)
    total = db.scalar(select(func.count()).select_from(HostedZone).where(*conditions)) or 0
    counts = select(RecordSet.zone_id, func.count().label("n")).group_by(RecordSet.zone_id).subquery()
    count = func.coalesce(counts.c.n, 0)
    sort = count if sort_by == "record_count" else getattr(HostedZone, sort_by)
    ordering = sort.asc() if sort_order == "asc" else sort.desc()
    rows = db.execute(select(HostedZone, count).outerjoin(counts, counts.c.zone_id == HostedZone.id)
                      .where(*conditions).order_by(ordering, HostedZone.id).offset((page - 1) * page_size).limit(page_size))
    return ZonePage(items=[present(zone, n) for zone, n in rows], total=total, page=page, page_size=page_size)


@router.post("", response_model=ZoneRead, status_code=201)
def create_zone(body: ZoneCreate, user: User = Depends(require_user), db: Session = Depends(get_db)):
    zone = HostedZone(user_id=user.id, **body.model_dump())
    db.add(zone)
    db.flush()
    # Reserved example.net targets are simulation data, not delegated name servers.
    servers = [f"ns{i}.example.net." for i in range(1, 5)]
    db.add_all([
        RecordSet(zone_id=zone.id, name=zone.domain_name, record_type="NS", values=servers, ttl=172800),
        RecordSet(zone_id=zone.id, name=zone.domain_name, record_type="SOA",
                  values=[f"{servers[0]} hostmaster.example.net. 1 7200 900 1209600 86400"], ttl=900),
    ])
    db.commit()
    return present(zone, 2)


@router.get("/{zone_id}", response_model=ZoneRead)
def get_zone(zone_id: str, user: User = Depends(require_user), db: Session = Depends(get_db)):
    zone = owned_zone(zone_id, user, db)
    return present(zone, count_records(db, zone.id))


@router.patch("/{zone_id}", response_model=ZoneRead)
def update_zone(zone_id: str, body: ZoneUpdate, user: User = Depends(require_user), db: Session = Depends(get_db)):
    zone = owned_zone(zone_id, user, db)
    zone.description = body.description
    db.commit()
    return present(zone, count_records(db, zone.id))


@router.delete("/{zone_id}", status_code=204)
def delete_zone(zone_id: str, user: User = Depends(require_user), db: Session = Depends(get_db)):
    connection = db.connection()
    if not connection.connection.driver_connection.in_transaction:
        connection.exec_driver_sql("BEGIN IMMEDIATE")
    zone = owned_zone(zone_id, user, db)
    remaining = db.scalar(select(func.count()).select_from(RecordSet).where(
        RecordSet.zone_id == zone.id,
        ~((RecordSet.name == zone.domain_name) & RecordSet.record_type.in_(["NS", "SOA"]))
    ))
    if remaining:
        raise HTTPException(409, "Delete non-default records before deleting the hosted zone")
    db.delete(zone)
    db.commit()
    return Response(status_code=204)
