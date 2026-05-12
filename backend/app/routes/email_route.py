# backend/app/routes/email_route.py

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from jose import JWTError, jwt

from app.models.db import get_db
from app.models.claim_model import Claim
from app.models.user_model import User
from app.utils.auth_utils import SECRET_KEY, ALGORITHM
from app.utils.email_sender import send_verification_email

# Import the shared toast store from scheduler
from app.utils.schedular import PENDING_TOASTS

router = APIRouter(prefix="/email", tags=["Email"])


# ── Auth helper ───────────────────────────────────────────────────────────────
def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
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


# ── POST /email/send/{claim_id} ───────────────────────────────────────────────
@router.post("/send/{claim_id}")
def send_email(
    claim_id: int,
    request: Request,
    to_email: str,
    db: Session = Depends(get_db),
):
    current_user = get_current_user(request, db)

    claim = db.query(Claim).filter(
        Claim.id == claim_id,
        Claim.user_id == current_user.id,
    ).first()

    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    message_id = send_verification_email(
        to_email      = to_email,
        patient_name  = claim.patient_name  or "Unknown",
        hospital_name = claim.hospital_name or "Unknown",
        bill_number   = claim.bill_number   or "Unknown",
        amount        = str(claim.amount    or "Unknown"),
        date          = claim.date          or "Unknown",
    )

    if not message_id:
        raise HTTPException(status_code=500, detail="Email sending failed")

    claim.message_id      = message_id
    claim.email_status    = "Pending"
    claim.email_sent_time = datetime.utcnow()
    claim.deadline        = datetime.utcnow() + timedelta(minutes=5)
    db.commit()

    return {
        "message":      "Verification email sent",
        "claim_id":     claim.id,
        "email_status": claim.email_status,
        "deadline":     claim.deadline,
        "sent_to":      to_email,
    }


# ── GET /email/toast/{claim_id} ───────────────────────────────────────────────
# Frontend polls this every 15 s from any page.
# Returns the toast payload once, then deletes it (fire-once).
@router.get("/toast/{claim_id}")
def get_toast(claim_id: int):
    toast = PENDING_TOASTS.pop(claim_id, None)   # consume & remove
    if toast:
        return {"has_toast": True, **toast}
    return {"has_toast": False}


# ── POST /email/reply/yes/{claim_id} ─────────────────────────────────────────
# YES → email verified, 0 fraud score added
@router.post("/reply/yes/{claim_id}")
def reply_yes(claim_id: int, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    claim.email_status = "Verified"
    # ✅ No score change — hospital confirmed, trust is established
    db.commit()

    return {
        "message":      "Hospital confirmed admission",
        "email_status": claim.email_status,
        "fraud_score":  claim.fraud_score,
    }


# ── POST /email/reply/no/{claim_id} ──────────────────────────────────────────
# NO → rejected, +20 fraud score
@router.post("/reply/no/{claim_id}")
def reply_no(claim_id: int, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    claim.email_status = "Rejected"
    claim.fraud_score  = (claim.fraud_score or 0) + 20

    if claim.fraud_score > 70:
        claim.risk_level = "High"
    elif claim.fraud_score > 40:
        claim.risk_level = "Medium"
    else:
        claim.risk_level = "Low"

    db.commit()

    return {
        "message":      "Hospital denied admission",
        "email_status": claim.email_status,
        "fraud_score":  claim.fraud_score,
    }