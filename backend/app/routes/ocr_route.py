from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from jose import JWTError, jwt

from app.models.db import get_db
from app.models.claim_model import Claim
from app.models.user_model import User
from app.utils.auth_utils import SECRET_KEY, ALGORITHM
from app.services.ocr_service import extract_text
from app.services.extractor import extract_all

router = APIRouter(prefix="/ocr", tags=["OCR"])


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


@router.post("/extract/{claim_id}")
def extract_ocr(
    claim_id: int,
    request:  Request,
    db:       Session = Depends(get_db),
):
    current_user = get_current_user(request, db)

    claim = db.query(Claim).filter(
        Claim.id      == claim_id,
        Claim.user_id == current_user.id,
    ).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found.")

    if not claim.file_path or not __import__("os").path.exists(claim.file_path):
        raise HTTPException(status_code=400, detail="File not found on server.")

    # ── Run Azure OCR ─────────────────────────────────────────────────────────
    try:
        raw_text = extract_text(claim.file_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR failed: {str(e)}")

    # ── Run extractor ─────────────────────────────────────────────────────────
    extracted = extract_all(raw_text)

    # ── Persist all extracted fields to DB ────────────────────────────────────
    # hospital_email is saved here so the OCR→Email verification step can read
    # it back from the DB instead of relying on frontend state.
    claim.hospital_name  = extracted.get("pharmacy", None)
    claim.hospital_email = extracted.get("email",    None) or None   # ← NEW: store in DB
    claim.patient_name   = extracted.get("customer", None)
    claim.bill_number    = extracted.get("bill_no",  None)
    claim.gst_number     = extracted.get("gst",      None)
    claim.date           = extracted.get("date",     None)
    claim.amount         = float(extracted.get("total", 0) or 0)
    claim.doctor_name    = extracted.get("doctor",   None)
    claim.status         = "ocr_done"

    db.commit()
    db.refresh(claim)

    # ── Build entity confidence list ──────────────────────────────────────────
    entities = [
        {"type": "Hospital",      "value": claim.hospital_name  or "Not found", "confidence": 95},
        {"type": "Patient",       "value": claim.patient_name   or "Not found", "confidence": 95},
        {"type": "Bill Number",   "value": claim.bill_number    or "Not found", "confidence": 93},
        {"type": "GST Number",    "value": claim.gst_number     or "Not found", "confidence": 97},
        {"type": "Date",          "value": claim.date           or "Not found", "confidence": 92},
        {"type": "Total Amount",  "value": f"₹{claim.amount}"                 , "confidence": 96},
        {"type": "Doctor",        "value": claim.doctor_name    or "Not found", "confidence": 91},
    ]

    # Only add the email entity row when we actually found one —
    # the frontend uses hospital_email from extracted{} for the To field,
    # not this list, so there's no risk of missing data.
    if claim.hospital_email:
        entities.append(
            {"type": "Hospital Email", "value": claim.hospital_email, "confidence": 94}
        )

    return {
        "claim_id": claim.id,
        "raw_text": raw_text,
        "extracted": {
            "hospital_name":  claim.hospital_name  or "",
            "hospital_email": claim.hospital_email or "",   # ← returned to frontend
            "patient_name":   claim.patient_name   or "",
            "bill_number":    claim.bill_number    or "",
            "gst_number":     claim.gst_number     or "",
            "date":           claim.date           or "",
            "amount":         claim.amount         or 0,
            "doctor_name":    claim.doctor_name    or "",
        },
        "entities": entities,
        "status": "success",
    }