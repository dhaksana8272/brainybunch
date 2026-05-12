from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional
import re

from app.models.db import get_db
from app.models.user_model import User
from app.utils.auth_utils import (
    hash_password, verify_password, create_access_token,
    SECRET_KEY, ALGORITHM
)
from jose import JWTError, jwt

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ── Password validation — mirrors frontend PASSWORD_RULES exactly ─────────────
def validate_password_strength(password: str) -> list[str]:
    """
    Returns a list of unmet requirements.
    Empty list = password is valid.
    """
    errors = []
    if len(password) < 8:
        errors.append("at least 8 characters")
    if not re.search(r"[A-Z]", password):
        errors.append("at least 1 uppercase letter")
    if not re.search(r"[a-z]", password):
        errors.append("at least 1 lowercase letter")
    if not re.search(r"[0-9]", password):
        errors.append("at least 1 number")
    if not re.search(r"[^A-Za-z0-9]", password):
        errors.append("at least 1 special character (e.g. @, #, $, !)")
    return errors


# ── Schemas ───────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    name:       str
    email:      EmailStr
    password:   str
    company:    Optional[str] = None
    role:       Optional[str] = None
    department: Optional[str] = None

class LoginRequest(BaseModel):
    email:    EmailStr
    password: str


# ── Helper: extract user from Bearer token ────────────────────────────────────

def get_user_from_request(request: Request, db: Session) -> User:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header.")
    token = auth_header[len("Bearer "):]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token payload.")
    except JWTError as e:
        raise HTTPException(status_code=401, detail=f"Token error: {str(e)}")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return user


# ── REGISTER ──────────────────────────────────────────────────────────────────

@router.post("/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    # 1. Check duplicate email
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered. Please login instead."
        )

    # 2. Validate password strength — backend enforces same rules as frontend
    pw_errors = validate_password_strength(data.password)
    if pw_errors:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Password must include: {', '.join(pw_errors)}."
        )

    # 3. Create user
    user = User(
        name            = data.name,
        email           = data.email,
        hashed_password = hash_password(data.password),
        role            = data.role,
        company         = data.company,
        department      = data.department,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.email, "user_id": user.id})

    return {
        "token": token,
        "user": {
            "id":         user.id,
            "name":       user.name,
            "email":      user.email,
            "role":       user.role,
            "company":    user.company,
            "department": user.department,
        }
    }


# ── LOGIN ─────────────────────────────────────────────────────────────────────

@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated. Contact your admin.")

    token = create_access_token({"sub": user.email, "user_id": user.id})

    return {
        "token": token,
        "user": {
            "id":         user.id,
            "name":       user.name,
            "email":      user.email,
            "role":       user.role,
            "company":    user.company,
            "department": user.department,
        }
    }


# ── ME — decode token → return real user from DB ──────────────────────────────

@router.get("/me")
def get_me(request: Request, db: Session = Depends(get_db)):
    user = get_user_from_request(request, db)
    return {
        "id":         user.id,
        "name":       user.name,
        "email":      user.email,
        "role":       user.role,
        "company":    user.company,
        "department": user.department,
    }