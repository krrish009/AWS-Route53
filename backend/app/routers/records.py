from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from typing_extensions import Annotated

from ..auth import require_user
from ..database import get_db
from ..dns_validation import normalize_record_name, normalize_values
from ..models import HostedZone, RecordSet, User
from .zones import owned_zone

router = APIRouter(prefix="/api/zones/{zone_id}/records", tags=["DNS records"])
RecordType = Literal["A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA"]
ReadableType = Literal["A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA", "SOA"]
RecordValue = Annotated[str, StringConstraints(min_length=1, max_length=4096)]
Values = Annotated[list[RecordValue], Field(min_length=1, max_length=100)]
TTL = Annotated[int, Field(strict=True, ge=0, le=2147483647)]
Name = Annotated[str, Field(max_length=254)]


class RecordCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Name = ""
    record_type: RecordType
    values: Values
    ttl: TTL = 300


class RecordUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Name | None = None
    record_type: RecordType | None = None
    values: Values | None = None
    ttl: TTL | None = None

    @model_validator(mode="after")
    def validate_patch(self):
        if not self.model_fields_set or any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Provide at least one non-null field")
        return self


class RecordRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    zone_id: str
    name: str
    record_type: ReadableType
    values: list[str]
    ttl: int
    created_at: datetime
    updated_at: datetime
    protected: bool


class RecordPage(BaseModel):
    items: list[RecordRead]
    total: int
    page: int
    page_size: int


def protected_record(zone: HostedZone, record: RecordSet) -> bool:
    return record.name == zone.domain_name and record.record_type in ("NS", "SOA")


def present(zone: HostedZone, record: RecordSet) -> RecordRead:
    return RecordRead(
        id=record.id, zone_id=record.zone_id, name=record.name,
        record_type=record.record_type, values=record.values, ttl=record.ttl,
        created_at=record.created_at, updated_at=record.updated_at,
        protected=protected_record(zone, record),
    )


def owned_record(zone: HostedZone, record_id: str, db: Session) -> RecordSet:
    record = db.scalar(select(RecordSet).where(RecordSet.zone_id == zone.id, RecordSet.id == record_id))
    if record is None:
        raise HTTPException(404, "DNS record not found")
    return record


def begin_write(db: Session):
    connection = db.connection()
    if not connection.connection.driver_connection.in_transaction:
        connection.exec_driver_sql("BEGIN IMMEDIATE")


def validate_record(db: Session, zone: HostedZone, name: str, record_type: str, values: list[str], exclude_id: str | None = None):
    try:
        name = normalize_record_name(name, zone.domain_name)
        values = normalize_values(record_type, values)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    if record_type == "CNAME" and name == zone.domain_name:
        raise HTTPException(422, "CNAME cannot be created at the hosted zone apex")
    if record_type == "NS" and name == zone.domain_name:
        raise HTTPException(409, "Default apex NS record is protected")
    conditions = [RecordSet.zone_id == zone.id, RecordSet.name == name]
    if exclude_id is not None:
        conditions.append(RecordSet.id != exclude_id)
    existing = list(db.scalars(select(RecordSet.record_type).where(*conditions)))
    if record_type in existing:
        raise HTTPException(409, "A record set with this name and type already exists")
    if existing and (record_type == "CNAME" or "CNAME" in existing):
        raise HTTPException(409, "CNAME cannot coexist with other record types at the same name")
    return name, values


def commit_record(db: Session):
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Record conflicts with existing data") from exc


@router.get("", response_model=RecordPage)
def list_records(zone_id: str, user: User = Depends(require_user), db: Session = Depends(get_db),
                 search: str = Query("", max_length=254), record_type: ReadableType | None = None,
                 page: int = Query(1, ge=1, le=1000000), page_size: int = Query(20, ge=1, le=100),
                 sort_by: Literal["name", "record_type", "ttl", "created_at"] = "name",
                 sort_order: Literal["asc", "desc"] = "asc"):
    zone = owned_zone(zone_id, user, db)
    conditions = [RecordSet.zone_id == zone.id]
    if search.strip():
        term = search.strip().lower()
        conditions.append(or_(*[func.lower(column).contains(term, autoescape=True) for column in
                               (RecordSet.name, RecordSet.record_type, cast(RecordSet.values, String))]))
    if record_type:
        conditions.append(RecordSet.record_type == record_type)
    total = db.scalar(select(func.count()).select_from(RecordSet).where(*conditions)) or 0
    column = getattr(RecordSet, sort_by)
    order = column.asc() if sort_order == "asc" else column.desc()
    rows = db.scalars(select(RecordSet).where(*conditions).order_by(order, RecordSet.id)
                      .offset((page - 1) * page_size).limit(page_size))
    return RecordPage(items=[present(zone, record) for record in rows], total=total, page=page, page_size=page_size)


@router.post("", response_model=RecordRead, status_code=201)
def create_record(zone_id: str, body: RecordCreate, user: User = Depends(require_user), db: Session = Depends(get_db)):
    begin_write(db)
    zone = owned_zone(zone_id, user, db)
    name, values = validate_record(db, zone, body.name, body.record_type, body.values)
    record = RecordSet(zone_id=zone.id, name=name, record_type=body.record_type, values=values, ttl=body.ttl)
    db.add(record)
    commit_record(db)
    return present(zone, record)


@router.get("/{record_id}", response_model=RecordRead)
def get_record(zone_id: str, record_id: str, user: User = Depends(require_user), db: Session = Depends(get_db)):
    zone = owned_zone(zone_id, user, db)
    return present(zone, owned_record(zone, record_id, db))


@router.patch("/{record_id}", response_model=RecordRead)
def update_record(zone_id: str, record_id: str, body: RecordUpdate, user: User = Depends(require_user), db: Session = Depends(get_db)):
    begin_write(db)
    zone = owned_zone(zone_id, user, db)
    record = owned_record(zone, record_id, db)
    if protected_record(zone, record):
        raise HTTPException(409, "Default apex NS and SOA records are protected")
    patch = body.model_dump(exclude_unset=True)
    record_type = patch.get("record_type", record.record_type)
    name, values = validate_record(db, zone, patch.get("name", record.name), record_type,
                                   patch.get("values", record.values), record.id)
    record.name = name
    record.record_type = record_type
    record.values = values
    record.ttl = patch.get("ttl", record.ttl)
    commit_record(db)
    return present(zone, record)


@router.delete("/{record_id}", status_code=204)
def delete_record(zone_id: str, record_id: str, user: User = Depends(require_user), db: Session = Depends(get_db)):
    begin_write(db)
    zone = owned_zone(zone_id, user, db)
    record = owned_record(zone, record_id, db)
    if protected_record(zone, record):
        raise HTTPException(409, "Default apex NS and SOA records are protected")
    db.delete(record)
    db.commit()
    return Response(status_code=204)
