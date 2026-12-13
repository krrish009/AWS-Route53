import secrets
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete
from sqlalchemy.orm import Session as DbSession
from ..auth import COOKIE, DEMO_ACCOUNT, DEMO_USER, DEMO_PASSWORD, create_session, current_session, require_user, secure_cookie, token_hash
from ..database import get_db
from ..models import Session, User, utc_now

router = APIRouter(prefix="/api/auth", tags=["authentication"])


class LoginRequest(BaseModel):
    account_id: str = Field(max_length=32)
    username: str = Field(max_length=100)
    password: str = Field(max_length=128)
    remember: bool = False


class Identity(BaseModel):
    id: str
    username: str
    account_id: str = DEMO_ACCOUNT


def identity(user: User):
    return Identity(id=user.id, username=user.username)


@router.post("/login", response_model=Identity)
def login(body: LoginRequest, request: Request, response: Response, db: DbSession = Depends(get_db)):
    if body.account_id != DEMO_ACCOUNT or body.username != DEMO_USER or not secrets.compare_digest(body.password.encode(), DEMO_PASSWORD.encode()):
        raise HTTPException(status_code=401, detail="Invalid demo credentials")
    db.execute(delete(Session).where(Session.expires_at <= utc_now()))
    old_token = request.cookies.get(COOKIE)
    if old_token:
        db.execute(delete(Session).where(Session.token_hash == token_hash(old_token)))
    user, token, seconds = create_session(db, body.remember)
    db.commit()
    response.set_cookie(COOKIE, token, max_age=seconds, httponly=True, secure=secure_cookie(), samesite="strict", path="/")
    response.headers["Cache-Control"] = "no-store"
    return identity(user)


@router.get("/me", response_model=Identity | None)
def me(request: Request, response: Response, optional: bool = False, db: DbSession = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    if optional:
        # A guest is a normal result when bootstrapping the browser session.
        # All protected resource endpoints continue to require a valid session.
        session = current_session(request, db)
        user = db.get(User, session.user_id) if session else None
        return identity(user) if user is not None else None
    return identity(require_user(request, db))


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, db: DbSession = Depends(get_db)):
    token = request.cookies.get(COOKIE)
    if token:
        db.execute(delete(Session).where(Session.token_hash == token_hash(token)))
        db.commit()
    response.delete_cookie(COOKIE, path="/", httponly=True, secure=secure_cookie(), samesite="strict")
    response.headers["Cache-Control"] = "no-store"
