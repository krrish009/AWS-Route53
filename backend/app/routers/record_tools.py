import json
import re

import dns.exception
import dns.name
import dns.rdatatype
import dns.zone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import require_user
from ..database import get_db
from ..dns_validation import RECORD_TYPES
from ..models import RecordSet, User
from .records import RecordCreate, begin_write, commit_record, present, protected_record, validate_record
from .zones import owned_zone

router = APIRouter(prefix="/api/zones/{zone_id}/record-tools", tags=["record tools"])


class ImportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str = Field(min_length=1, max_length=262144)


class BulkDeleteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ids: list[str] = Field(min_length=1, max_length=100)


@router.post("/import", status_code=201)
def import_bind(zone_id: str, body: ImportRequest, user: User = Depends(require_user), db: Session = Depends(get_db)):
    begin_write(db)
    zone = owned_zone(zone_id, user, db)
    # Do not allow filesystem includes or unbounded $GENERATE expansion.
    if re.search(r"(?im)^\s*\$(?!ORIGIN\b|TTL\b)", body.text):
        raise HTTPException(422, "Only $ORIGIN and $TTL directives are supported")
    origin = dns.name.from_text(zone.domain_name + ".")
    try:
        parsed = dns.zone.from_text(body.text, origin=origin, relativize=False,
                                    check_origin=False, allow_include=False)
    except (dns.exception.DNSException, ValueError, UnicodeError, OverflowError) as exc:
        raise HTTPException(422, "Invalid BIND zone file: " + str(exc)) from exc
    count = 0
    skipped = 0
    for owner, rdataset in parsed.iterate_rdatasets():
        name = owner.to_text()
        kind = dns.rdatatype.to_text(rdataset.rdtype)
        if owner == origin and kind in ("NS", "SOA"):
            skipped += 1
            continue
        if kind not in RECORD_TYPES:
            raise HTTPException(422, "Unsupported record type: " + kind)
        if count >= 500:
            raise HTTPException(422, "Import supports up to 500 record sets")
        try:
            body_record = RecordCreate(name=name, record_type=kind, ttl=rdataset.ttl,
                                       values=[value.to_text() for value in rdataset])
        except ValueError as exc:
            raise HTTPException(422, "Invalid record set: " + name) from exc
        canonical, values = validate_record(db, zone, body_record.name, kind, body_record.values)
        db.add(RecordSet(zone_id=zone.id, name=canonical, record_type=kind, ttl=body_record.ttl, values=values))
        db.flush()
        count += 1
    commit_record(db)
    return {"created": count, "skipped_defaults": skipped}


@router.post("/bulk-delete")
def bulk_delete(zone_id: str, body: BulkDeleteRequest, user: User = Depends(require_user), db: Session = Depends(get_db)):
    begin_write(db)
    zone = owned_zone(zone_id, user, db)
    ids = set(body.ids)
    rows = list(db.scalars(select(RecordSet).where(RecordSet.zone_id == zone.id, RecordSet.id.in_(ids))))
    if len(rows) != len(ids):
        raise HTTPException(404, "One or more records were not found")
    if any(protected_record(zone, row) for row in rows):
        raise HTTPException(409, "Default apex records are protected")
    for row in rows:
        db.delete(row)
    db.commit()
    return {"deleted": len(rows)}


@router.get("/export")
def export_zone(zone_id: str, format: str = "json", user: User = Depends(require_user), db: Session = Depends(get_db)):
    zone = owned_zone(zone_id, user, db)
    rows = list(db.scalars(select(RecordSet).where(RecordSet.zone_id == zone.id)
                          .order_by(RecordSet.name, RecordSet.record_type)))
    if format == "json":
        content = json.dumps({"domain_name": zone.domain_name, "records": [
            present(zone, row).model_dump(mode="json") for row in rows
        ]}, indent=2, ensure_ascii=False)
        return {"filename": zone.domain_name + ".json", "content": content}
    if format == "bind":
        lines = ["; Route 53 educational demo", "$ORIGIN " + zone.domain_name + "."]
        for row in rows:
            for value in row.values:
                lines.append(f"{row.name}. {row.ttl} IN {row.record_type} {value}")
        return {"filename": zone.domain_name + ".zone", "content": "\n".join(lines) + "\n"}
    raise HTTPException(422, "Format must be json or bind")
