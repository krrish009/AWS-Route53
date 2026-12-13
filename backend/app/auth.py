import hashlib
import os
import secrets
from datetime import timedelta
from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session as DbSession
from .database import get_db
from .models import Session, User, utc_now

COOKIE = "route53_demo_session"
DEMO_ACCOUNT = "123456789012"
DEMO_USER = "demo-user"
DEMO_PASSWORD = "Route53Demo@123"


def secure_cookie():
    return os.getenv("COOKIE_SECURE", "false").lower() == "true"


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def current_session(request: Request, db: DbSession):
    token = request.cookies.get(COOKIE)
    if not token:
        return None
    return db.scalar(select(Session).where(Session.token_hash == token_hash(token), Session.expires_at > utc_now()))


def require_user(request: Request, db: DbSession = Depends(get_db)) -> User:
    session = current_session(request, db)
    user = db.get(User, session.user_id) if session else None
    if user is None:
        raise HTTPException(status_code=401, detail="Sign in to the demo console")
    return user


def create_session(db: DbSession, remember: bool):
    db.execute(insert(User).values(username=DEMO_USER).on_conflict_do_nothing(index_elements=[User.username]))
    user = db.scalar(select(User).where(User.username == DEMO_USER))
    token = secrets.token_urlsafe(32)
    lifetime = timedelta(days=7 if remember else 1)
    db.add(Session(user_id=user.id, token_hash=token_hash(token), expires_at=utc_now() + lifetime))
    return user, token, int(lifetime.total_seconds())
