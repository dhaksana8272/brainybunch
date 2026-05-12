# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session

# from app.models.db import get_db
# from app.models.claim_model import Claim

# router = APIRouter(prefix="/score", tags=["Score"])


# @router.get("/{claim_id}")
# def get_score(claim_id: int, db: Session = Depends(get_db)):

#     # 🔹 Fetch claim
#     claim = db.query(Claim).filter(Claim.id == claim_id).first()

#     if not claim:
#         raise HTTPException(status_code=404, detail="Claim not found")

#     # ── Derive score breakdown from what's in DB ──────────────────────────────
#     # Each layer accumulates fraud_score; risk_level is set by the last layer.
#     # We reconstruct a per-layer view from the fields available on the model.

#     fraud_score  = claim.fraud_score  or 0
#     risk_level   = claim.risk_level   or "Low"
#     gst_result   = claim.gst_result   or "Unknown"
#     cost_result  = claim.cost_result  or "Unknown"
#     email_status = claim.email_status or "Pending"
#     amount       = claim.amount       or 0
#     hospital     = claim.hospital_name or "N/A"
#     filename     = claim.filename     or "N/A"

#     # ── Risk bucketing (100-point scale, higher = safer) ─────────────────────
#     # fraud_score in DB is accumulated penalty; invert for display
#     display_score = max(0, min(100, 100 - fraud_score))

#     if display_score >= 75:
#         risk_label = "LOW RISK"
#         risk_color = "green"
#     elif display_score >= 50:
#         risk_label = "MEDIUM RISK"
#         risk_color = "yellow"
#     else:
#         risk_label = "HIGH RISK"
#         risk_color = "red"

#     # ── Build per-layer breakdown ─────────────────────────────────────────────
#     score_breakdown = [
#         {
#             "label":  "GST Compliance",
#             "icon":   "🏷️",
#             "weight": 25,
#             "result": gst_result,
#             "score":  90 if gst_result == "Valid" else 40 if gst_result == "Invalid" else 60,
#             "detail": f"GST validation result: {gst_result}",
#         },
#         {
#             "label":  "Cost Intelligence",
#             "icon":   "💰",
#             "weight": 25,
#             "result": cost_result,
#             "score":  90 if cost_result == "Low"
#                       else 70 if cost_result == "Medium"
#                       else 45 if cost_result == "High"
#                       else 20 if cost_result == "Critical"
#                       else 60,
#             "detail": f"Cost risk level: {cost_result}",
#         },
#         {
#             "label":  "Email Verification",
#             "icon":   "📧",
#             "weight": 20,
#             "result": email_status,
#             "score":  95 if email_status == "Sent"
#                       else 50 if email_status == "Pending"
#                       else 60,
#             "detail": f"Verification email status: {email_status}",
#         },
#         {
#             "label":  "Document Upload",
#             "icon":   "📄",
#             "weight": 15,
#             "result": "Uploaded" if filename != "N/A" else "Missing",
#             "score":  85 if filename != "N/A" else 0,
#             "detail": f"File: {filename}",
#         },
#         {
#             "label":  "Claim Amount",
#             "icon":   "💊",
#             "weight": 15,
#             "result": "Normal" if amount <= 100000 else "High",
#             "score":  80 if amount <= 50000 else 60 if amount <= 100000 else 35,
#             "detail": f"Claimed amount: ₹{amount:,.0f}",
#         },
#     ]

#     # ── AI suggestion based on risk + signals ─────────────────────────────────
#     signals = []
#     if gst_result == "Invalid":
#         signals.append("GST number failed validation")
#     if cost_result in ("High", "Critical"):
#         signals.append(f"cost risk flagged as {cost_result}")
#     if amount > 100000:
#         signals.append(f"high claim amount ₹{amount:,.0f}")
#     if email_status != "Sent":
#         signals.append("verification email not yet confirmed")

#     if not signals:
#         ai_suggestion = (
#             f"All verification layers passed with no anomalies. "
#             f"Fraud score is {display_score}/100 ({risk_label}). "
#             f"This claim appears clean and can be approved."
#         )
#     elif risk_label == "HIGH RISK":
#         ai_suggestion = (
#             f"High fraud risk detected (score {display_score}/100). "
#             f"Key concerns: {'; '.join(signals)}. "
#             f"Immediate manual review is strongly recommended before any payment."
#         )
#     else:
#         ai_suggestion = (
#             f"Moderate risk detected (score {display_score}/100). "
#             f"Flagged signals: {'; '.join(signals)}. "
#             f"Manual review is advised to verify the flagged items before approving."
#         )

#     return {
#         "claim_id":       claim.id,
#         "filename":       filename,
#         "hospital_name":  hospital,
#         "amount":         amount,
#         "fraud_score":    fraud_score,
#         "display_score":  display_score,
#         "risk_level":     risk_level,
#         "risk_label":     risk_label,
#         "risk_color":     risk_color,
#         "email_status":   email_status,
#         "gst_result":     gst_result,
#         "cost_result":    cost_result,
#         "ai_suggestion":  ai_suggestion,
#         "score_breakdown": score_breakdown,
#         "message":        "Score fetched successfully",
#     }


# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session

# from app.models.db import get_db
# from app.models.claim_model import Claim



# router = APIRouter(prefix="/score", tags=["Score"])


# @router.get("/{claim_id}")
# def get_score(claim_id: int, db: Session = Depends(get_db)):

#     claim = db.query(Claim).filter(Claim.id == claim_id).first()
#     if not claim:
#         raise HTTPException(status_code=404, detail="Claim not found")

#     # ── Read strictly from DB — no computed values ────────────────────────────
#     fraud_score  = claim.fraud_score  or 0   # PRIMARY output (raw accumulated penalty)
#     risk_level   = claim.risk_level   or "Low"
#     gst_result   = claim.gst_result   or "Unknown"
#     cost_result  = claim.cost_result  or "Unknown"
#     email_status = claim.email_status or "Pending"
#     amount       = claim.amount       or 0
#     hospital     = claim.hospital_name or "N/A"
#     filename     = claim.filename      or "N/A"
#     decision     = getattr(claim, "decision", None)  # None until HR decides

#     # ── Risk label from raw fraud_score (higher = more fraud) ─────────────────
#     if fraud_score <= 25:
#         risk_label = "LOW RISK"
#         risk_color = "green"
#     elif fraud_score <= 50:
#         risk_label = "MEDIUM RISK"
#         risk_color = "yellow"
#     else:
#         risk_label = "HIGH RISK"
#         risk_color = "red"

#     # ── Score breakdown — Document Upload excluded ────────────────────────────
#     score_breakdown = [
#         {
#             "label":   "GST Compliance",
#             "icon":    "🏷️",
#             "weight":  30,
#             "result":  gst_result,
#             "penalty": 0 if gst_result == "Valid" else 30 if gst_result == "Invalid" else 10,
#             "detail":  f"GST validation result: {gst_result}",
#         },
#         {
#             "label":   "Cost Intelligence",
#             "icon":    "💰",
#             "weight":  30,
#             "result":  cost_result,
#             "penalty": (0  if cost_result == "Low"
#                         else 10 if cost_result == "Medium"
#                         else 25 if cost_result == "High"
#                         else 40 if cost_result == "Critical"
#                         else 10),
#             "detail":  f"Cost risk level: {cost_result}",
#         },
#         {
#             "label":   "Email Verification",
#             "icon":    "📧",
#             "weight":  20,
#             "result":  email_status,
#             "penalty": 0 if email_status == "Sent" else 15 if email_status == "Pending" else 10,
#             "detail":  f"Verification email status: {email_status}",
#         },
#         {
#             "label":   "Claim Amount",
#             "icon":    "💊",
#             "weight":  20,
#             "result":  "Normal" if amount <= 100000 else "High",
#             "penalty": 0 if amount <= 50000 else 10 if amount <= 100000 else 25,
#             "detail":  f"Claimed amount: ₹{amount:,.0f}",
#         },
#     ]

#     # ── AI suggestion ─────────────────────────────────────────────────────────
#     signals = []
#     if gst_result == "Invalid":
#         signals.append("GST number failed validation")
#     if cost_result in ("High", "Critical"):
#         signals.append(f"cost risk flagged as {cost_result}")
#     if amount > 100000:
#         signals.append(f"high claim amount ₹{amount:,.0f}")
#     if email_status != "Sent":
#         signals.append("verification email not yet confirmed")

#     if not signals:
#         ai_suggestion = (
#             f"All verification layers passed with no anomalies. "
#             f"Fraud score is {fraud_score}/100 ({risk_label}). "
#             f"This claim appears clean and can be approved."
#         )
#     elif risk_label == "HIGH RISK":
#         ai_suggestion = (
#             f"High fraud risk detected (fraud score {fraud_score}/100). "
#             f"Key concerns: {'; '.join(signals)}. "
#             f"Immediate manual review is strongly recommended before any payment."
#         )
#     else:
#         ai_suggestion = (
#             f"Moderate risk detected (fraud score {fraud_score}/100). "
#             f"Flagged signals: {'; '.join(signals)}. "
#             f"Manual review is advised to verify flagged items before approving."
#         )

#     return {
#         "claim_id":        claim.id,
#         "filename":        filename,
#         "hospital_name":   hospital,
#         "amount":          amount,
#         "fraud_score":     fraud_score,
#         "risk_level":      risk_level,
#         "risk_label":      risk_label,
#         "risk_color":      risk_color,
#         "email_status":    email_status,
#         "gst_result":      gst_result,
#         "cost_result":     cost_result,
#         "decision":        decision,
#         "ai_suggestion":   ai_suggestion,
#         "score_breakdown": score_breakdown,
#         "message":         "Score fetched successfully",
#     }


# @router.patch("/{claim_id}/decision")
# def update_decision(claim_id: int, payload: dict, db: Session = Depends(get_db)):
#     """Persist HR decision to DB so dashboard reflects it."""
#     claim = db.query(Claim).filter(Claim.id == claim_id).first()
#     if not claim:
#         raise HTTPException(status_code=404, detail="Claim not found")

#     allowed = {"approve", "review", "reject"}
#     dec = payload.get("decision")
#     if dec not in allowed:
#         raise HTTPException(status_code=422, detail=f"decision must be one of {allowed}")

#     if hasattr(claim, "decision"):
#         claim.decision = dec
#         db.commit()
#         db.refresh(claim)

#     return {"claim_id": claim_id, "decision": dec, "message": "Decision updated"}

#4:19 - 11/5/26
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from app.models.db import get_db
from app.models.claim_model import Claim

router = APIRouter(prefix="/score", tags=["Score"])


# ── Email penalty map — source of truth ───────────────────────────────────────
#
#   email_status values written by your email layer:
#     "Pending"     → email not yet sent at all            → 15 pts penalty
#     "Sent"        → email dispatched, no reply yet       →  0 pts (give benefit of doubt)
#     "Confirmed"   → hospital/pharmacy confirmed bill     →  0 pts (best case)
#     "No Response" → deadline passed, no reply            → 20 pts (suspicious)
#
#   Any unexpected value is treated as "Pending" (10 pts as a safe default).
# ─────────────────────────────────────────────────────────────────────────────
EMAIL_PENALTY_MAP = {
    "Confirmed":   0,
    "Sent":        0,
    "Pending":    15,
    "No Response": 20,
}

def email_penalty(status: str) -> int:
    """Return penalty points for a given email_status value from DB."""
    return EMAIL_PENALTY_MAP.get(status, 10)   # 10 = safe default for unknown values

def email_detail(status: str) -> str:
    """Human-readable explanation shown in the score breakdown card."""
    details = {
        "Confirmed":   "Hospital / pharmacy confirmed the bill via email — no penalty.",
        "Sent":        "Verification email sent and awaiting reply — no penalty yet.",
        "Pending":     "Verification email has not been sent yet — moderate penalty applied.",
        "No Response": "No reply received before the deadline — high penalty applied.",
    }
    return details.get(status, f"Email status '{status}' is unrecognised — default penalty applied.")


# ── GET /score/{claim_id} ─────────────────────────────────────────────────────

@router.get("/{claim_id}")
def get_score(claim_id: int, db: Session = Depends(get_db)):

    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    # ── Read all values strictly from DB ─────────────────────────────────────
    fraud_score  = claim.fraud_score  or 0
    risk_level   = claim.risk_level   or "Low"
    gst_result   = claim.gst_result   or "Unknown"
    cost_result  = claim.cost_result  or "Unknown"
    email_status = claim.email_status or "Pending"
    amount       = claim.amount       or 0
    hospital     = claim.hospital_name or "N/A"
    filename     = claim.filename      or "N/A"
    decision     = claim.decision      # None until HR acts

    # ── Risk label derived from fraud_score (higher = more fraud) ────────────
    if fraud_score <= 25:
        risk_label = "LOW RISK"
        risk_color = "green"
    elif fraud_score <= 50:
        risk_label = "MEDIUM RISK"
        risk_color = "yellow"
    else:
        risk_label = "HIGH RISK"
        risk_color = "red"

    # ── GST penalty ───────────────────────────────────────────────────────────
    gst_penalty = (
        0  if gst_result == "Valid"   else
        30 if gst_result == "Invalid" else
        10   # Unknown
    )
    gst_detail = (
        "GST number validated successfully — no penalty."        if gst_result == "Valid"   else
        "GST number failed validation — high penalty applied."   if gst_result == "Invalid" else
        f"GST result '{gst_result}' is unrecognised — default penalty applied."
    )

    # ── Cost penalty ──────────────────────────────────────────────────────────
    cost_penalty = (
        0  if cost_result == "Low"      else
        10 if cost_result == "Medium"   else
        25 if cost_result == "High"     else
        40 if cost_result == "Critical" else
        10   # Unknown
    )
    cost_detail = (
        "Costs are within normal range — no penalty."            if cost_result == "Low"      else
        "Moderate cost anomaly detected — small penalty applied." if cost_result == "Medium"   else
        "High cost anomaly — significant penalty applied."        if cost_result == "High"     else
        "Critical cost anomaly — maximum penalty applied."        if cost_result == "Critical" else
        f"Cost result '{cost_result}' is unrecognised — default penalty applied."
    )

    # ── Amount penalty ────────────────────────────────────────────────────────
    amount_penalty = (
        0  if amount <= 50_000   else
        10 if amount <= 100_000  else
        25
    )
    amount_detail = (
        f"Claim amount ₹{amount:,.0f} is within the normal range — no penalty."      if amount <= 50_000  else
        f"Claim amount ₹{amount:,.0f} is moderately high — small penalty applied."   if amount <= 100_000 else
        f"Claim amount ₹{amount:,.0f} is unusually high — significant penalty applied."
    )

    # ── Email penalty — fetched from DB, not hardcoded ────────────────────────
    em_penalty = email_penalty(email_status)
    em_detail  = email_detail(email_status)

    # ── Score breakdown ───────────────────────────────────────────────────────
    score_breakdown = [
        {
            "label":   "GST Compliance",
            "icon":    "🏷️",
            "weight":  30,
            "result":  gst_result,
            "penalty": gst_penalty,
            "detail":  gst_detail,
        },
        {
            "label":   "Cost Intelligence",
            "icon":    "💰",
            "weight":  30,
            "result":  cost_result,
            "penalty": cost_penalty,
            "detail":  cost_detail,
        },
        {
            "label":   "Email Verification",
            "icon":    "📧",
            "weight":  20,
            "result":  email_status,
            "penalty": em_penalty,
            "detail":  em_detail,
        },
        {
            "label":   "Claim Amount",
            "icon":    "💊",
            "weight":  20,
            "result":  "Normal" if amount <= 100_000 else "High",
            "penalty": amount_penalty,
            "detail":  amount_detail,
        },
    ]

    # ── AI suggestion ─────────────────────────────────────────────────────────
    signals = []
    if gst_result == "Invalid":
        signals.append("GST number failed validation")
    if cost_result in ("High", "Critical"):
        signals.append(f"cost risk flagged as {cost_result}")
    if amount > 100_000:
        signals.append(f"high claim amount ₹{amount:,.0f}")
    if email_status == "No Response":
        signals.append("no reply received from hospital before the deadline")
    elif email_status == "Pending":
        signals.append("verification email has not been sent yet")

    if not signals:
        ai_suggestion = (
            f"All verification layers passed with no anomalies. "
            f"Fraud score is {fraud_score}/100 ({risk_label}). "
            f"This claim appears clean and can be approved."
        )
    elif risk_label == "HIGH RISK":
        ai_suggestion = (
            f"High fraud risk detected (fraud score {fraud_score}/100). "
            f"Key concerns: {'; '.join(signals)}. "
            f"Immediate manual review is strongly recommended before any payment."
        )
    else:
        ai_suggestion = (
            f"Moderate risk detected (fraud score {fraud_score}/100). "
            f"Flagged signals: {'; '.join(signals)}. "
            f"Manual review is advised to verify flagged items before approving."
        )

    return {
        "claim_id":        claim.id,
        "filename":        filename,
        "hospital_name":   hospital,
        "amount":          amount,
        "fraud_score":     fraud_score,
        "risk_level":      risk_level,
        "risk_label":      risk_label,
        "risk_color":      risk_color,
        "email_status":    email_status,
        "gst_result":      gst_result,
        "cost_result":     cost_result,
        "decision":        decision,
        "ai_suggestion":   ai_suggestion,
        "score_breakdown": score_breakdown,
        "message":         "Score fetched successfully",
    }


# ── Decision schema ───────────────────────────────────────────────────────────

class DecisionPayload(BaseModel):
    decision: str   # "approve" | "reject" | "review"


# ── PATCH /score/{claim_id}/decision ──────────────────────────────────────────

@router.patch("/{claim_id}/decision")
def update_decision(
    claim_id: int,
    payload: DecisionPayload,
    db: Session = Depends(get_db),
):
    """
    Persist the HR decision to the DB.

    Two columns are updated together so the dashboard counts stay correct:

      decision  → "approve" | "reject" | "review"   (HR action, shown as badge)
      status    → "approved" | "rejected" | "pending" (used by legacy count queries)

    Dashboard stat cards filter on `status`, so mapping decision → status here
    means the Total / Approved / Flagged / Pending counts update automatically
    without any frontend changes.
    """
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    allowed = {"approve", "reject", "review"}
    dec = payload.decision
    if dec not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"decision must be one of {sorted(allowed)}"
        )

    # ── Map decision → status so dashboard count filters work ─────────────────
    status_map = {
        "approve": "approved",
        "reject":  "rejected",
        "review":  "pending",   # still "pending" until a final call is made
    }

    claim.decision = dec
    claim.status   = status_map[dec]
    db.commit()
    db.refresh(claim)

    return {
        "claim_id": claim_id,
        "decision": dec,
        "status":   claim.status,
        "message":  "Decision updated successfully",
    }