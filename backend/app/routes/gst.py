from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.models.db import get_db
from app.models.claim_model import Claim
from app.services.gst_service import validate_gst_format
from app.services.gst_scoring import calculate_gst_score

router = APIRouter(prefix="/gst", tags=["GST"])


# ─────────────────────────────────────────────
# STEP 1: Validate GST format from DB
# GET /gst/validate/{claim_id}
# Reads gst_number already stored in claim by OCR layer
# ─────────────────────────────────────────────
@router.get("/validate/{claim_id}")
def validate_gst(claim_id: int, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    gst_number = claim.gst_number or ""

    result = validate_gst_format(gst_number)

    # Update gst_result in DB
    claim.gst_result = "Valid" if result["valid_format"] else "Invalid"
    db.commit()

    return {
        "claim_id": claim_id,
        "gst_number": gst_number,
        "hospital_name": claim.hospital_name,
        "format_valid": result["valid_format"],
        "confidence": result["confidence"],
        "explanation": result["explanation"],
        "verify_url": "https://www.gst.gov.in/",
        "gst_result": claim.gst_result,
    }


# ─────────────────────────────────────────────
# STEP 2: HR submits verification result
# POST /gst/verify/{claim_id}?hr_valid=true&hr_name_match=true
# Updates fraud_score and risk_level in DB
# ─────────────────────────────────────────────
@router.post("/verify/{claim_id}")
def verify_gst(
    claim_id: int,
    hr_valid: bool = Query(...),
    hr_name_match: bool = Query(...),
    db: Session = Depends(get_db),
):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    if not claim.gst_number:
        raise HTTPException(
            status_code=400,
            detail="GST not found in this claim. OCR may not have extracted it.",
        )

    format_result = validate_gst_format(claim.gst_number)
    result = calculate_gst_score(format_result, hr_valid, hr_name_match)

    # Accumulate fraud score
    current_score = claim.fraud_score or 0.0
    new_score = min(current_score + result["gst_fraud_score"], 100)
    claim.fraud_score = new_score

    # Update gst_result based on HR input
    claim.gst_result = "Valid" if hr_valid and hr_name_match else "Invalid"

    # Risk level
    if claim.fraud_score > 70:
        claim.risk_level = "High"
    elif claim.fraud_score > 40:
        claim.risk_level = "Medium"
    else:
        claim.risk_level = "Low"

    db.commit()

    return {
        "claim_id": claim_id,
        "gst_score_added": result["gst_fraud_score"],
        "explanation": result["explanation"],
        "cumulative_fraud_score": claim.fraud_score,
        "risk_level": claim.risk_level,
        "gst_result": claim.gst_result,
    }