from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from jose import JWTError, jwt

from app.models.db import get_db
from app.models.claim_model import Claim
from app.models.user_model import User
from app.utils.auth_utils import SECRET_KEY, ALGORITHM

router = APIRouter(prefix="/claims", tags=["Claims"])


# ── Helper: extract user from Bearer token ────────────────────────────────────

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


# ── GET /claims/my-claims ─────────────────────────────────────────────────────

@router.get("/my-claims")
def my_claims(
    request: Request,
    db:      Session = Depends(get_db),
):
    current_user = get_current_user(request, db)

    claims = db.query(Claim).filter(Claim.user_id == current_user.id).order_by(Claim.id.desc()).all()

    result = []
    for c in claims:
        result.append({
            "id":            c.id,
            "filename":      getattr(c, "filename",      None) or "—",
            "employee_name": getattr(c, "employee_name", None) or "—",
            "employee_id":   getattr(c, "employee_id",   None) or "—",
            "department":    getattr(c, "department",    None) or "—",
            "hospital":      getattr(c, "hospital",      None) or "—",
            "amount":        getattr(c, "amount",        None) or "—",
            "date":          str(c.created_at.date()) if hasattr(c, "created_at") and c.created_at else "—",
            "status":        getattr(c, "status",        None) or "pending",
            "fraud_score":   getattr(c, "fraud_score",   0)    or 0,
            "bill_number":   getattr(c, "bill_number",   None) or "—",
            "gstin":         getattr(c, "gstin",         None) or "—",
            "diagnosis":     getattr(c, "diagnosis",     None) or "—",
            "risk_level":    getattr(c, "risk_level",    None) or "—",
        })

    return {"claims": result, "total": len(result)}


# ── GET /claims/{claim_id} ────────────────────────────────────────────────────

@router.get("/{claim_id}")
def get_claim(
    claim_id: int,
    request:  Request,
    db:       Session = Depends(get_db),
):
    current_user = get_current_user(request, db)

    claim = db.query(Claim).filter(
        Claim.id      == claim_id,
        Claim.user_id == current_user.id
    ).first()

    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found.")

    return {
        "id":            claim.id,
        "filename":      getattr(claim, "filename",      None) or "—",
        "employee_name": getattr(claim, "employee_name", None) or "—",
        "employee_id":   getattr(claim, "employee_id",   None) or "—",
        "department":    getattr(claim, "department",    None) or "—",
        "hospital":      getattr(claim, "hospital",      None) or "—",
        "amount":        getattr(claim, "amount",        None) or "—",
        "date":          str(claim.created_at.date()) if hasattr(claim, "created_at") and claim.created_at else "—",
        "status":        getattr(claim, "status",        None) or "pending",
        "fraud_score":   getattr(claim, "fraud_score",   0)    or 0,
        "bill_number":   getattr(claim, "bill_number",   None) or "—",
        "gstin":         getattr(claim, "gstin",         None) or "—",
        "diagnosis":     getattr(claim, "diagnosis",     None) or "—",
        "risk_level":    getattr(claim, "risk_level",    None) or "—",
    }