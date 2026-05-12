# backend/app/routes/cost_route.py

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from jose import JWTError, jwt

from app.models.db import get_db
from app.models.claim_model import Claim
from app.models.user_model import User
from app.utils.auth_utils import SECRET_KEY, ALGORITHM
from app.services.cost_service import run_cost_layer

router = APIRouter(prefix="/cost", tags=["Cost Intelligence"])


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


# ── POST /cost/analyze/{claim_id} ─────────────────────────────────────────────
# Reads claim from DB, builds items list from extracted fields,
# runs ML model, accumulates fraud score on top of existing score.
@router.post("/analyze/{claim_id}")
def analyze_cost(
    claim_id: int,
    request:  Request,
    db:       Session = Depends(get_db),
):
    current_user = get_current_user(request, db)

    # Fetch claim
    claim = db.query(Claim).filter(
        Claim.id == claim_id,
        Claim.user_id == current_user.id,
    ).first()

    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found.")

    # ── Build items list from extracted OCR fields ────────────────────────────
    # The extractor pulls out a single total amount + hospital name.
    # We construct meaningful items so the ML model can score them.
    # If more line-item detail is added to OCR in future, extend this list.
    items = []

    if claim.hospital_name and claim.amount:
        items.append({
            "name":   claim.hospital_name,
            "amount": float(claim.amount or 0),
        })

    # Add diagnosis as a separate item if present
    if claim.diagnosis and claim.amount:
        items.append({
            "name":   claim.diagnosis,
            "amount": float(claim.amount or 0) * 0.6,  # estimated treatment portion
        })

    # Fallback: if nothing extracted, use a generic "medical bill" item
    if not items:
        items = [{"name": "medical bill", "amount": float(claim.amount or 0)}]

    # ── Run ML cost layer ─────────────────────────────────────────────────────
    try:
        result = run_cost_layer({"items": items})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cost ML model error: {str(e)}")

    # ── Calculate fraud score to add from cost layer ──────────────────────────
    # Map cost_risk to a fraud score contribution:
    # critical → +25, high → +18, medium → +10, low → +0
    risk_score_map = {
        "critical": 25,
        "high":     18,
        "medium":   10,
        "low":       0,
    }
    fraud_score_added = risk_score_map.get(result["cost_risk"], 0)

    # Add pattern flag bonus
    if result.get("pattern_flag"):
        fraud_score_added += 10

    # ── Accumulate on top of existing fraud score from previous layers ────────
    current_fraud_score = float(claim.fraud_score or 0.0)
    new_fraud_score     = min(current_fraud_score + fraud_score_added, 100.0)

    # ── Update risk level ─────────────────────────────────────────────────────
    if new_fraud_score > 70:
        risk_level = "High"
    elif new_fraud_score > 40:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    # ── Save to DB ────────────────────────────────────────────────────────────
    claim.fraud_score  = new_fraud_score
    claim.risk_level   = risk_level
    claim.cost_result  = result["cost_risk"].capitalize()   # "Low" / "Medium" / "High" / "Critical"
    db.commit()
    db.refresh(claim)

    # ── Return full result ────────────────────────────────────────────────────
    return {
        # Cost ML results
        "cost_analysis":          result["cost_analysis"],
        "flags":                  result["flags"],
        "anomaly_count":          result["anomaly_count"],
        "pattern_flag":           result["pattern_flag"],
        "explanation":            result["explanation"],
        "summary":                result["summary"],
        "risk_score":             result["risk_score"],
        "cost_risk":              result["cost_risk"],
        "confidence_score":       result["confidence_score"],
        "items_analyzed":         items,

        # Fraud score update
        "fraud_score_added":      fraud_score_added,
        "cumulative_fraud_score": new_fraud_score,
        "risk_level":             risk_level,
        "cost_result":            claim.cost_result,

        # Claim reference
        "claim_id":               claim.id,
    }