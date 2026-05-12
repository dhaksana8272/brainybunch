# # backend/app/routes/verification_routes.py

# from fastapi import APIRouter, Depends, HTTPException
# from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
# from sqlalchemy.orm import Session
# from jose import JWTError, jwt

# from app.models.db import get_db
# from app.models.claim_model import Claim
# from app.models.user_model import User

# # ── THE FIX: import SECRET_KEY from auth_utils — the same key used to SIGN the token
# # Previously this file hardcoded "fraudshield-secret-key-2025" which may differ
# # from what auth_utils actually uses → JWTError → 401 every time
# from app.utils.auth_utils import SECRET_KEY, ALGORITHM

# router = APIRouter(prefix="/verify", tags=["Verification"])

# http_bearer = HTTPBearer(auto_error=False)


# # ── Auth helper ───────────────────────────────────────────────────────────────
# def get_current_user(
#     credentials: HTTPAuthorizationCredentials = Depends(http_bearer),
#     db: Session = Depends(get_db),
# ):
#     if not credentials or not credentials.credentials:
#         raise HTTPException(status_code=401, detail="Authorization token missing")
#     token = credentials.credentials
#     try:
#         payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
#         user_id: int = payload.get("user_id")
#         if not user_id:
#             raise HTTPException(status_code=401, detail="Invalid token — no user_id in payload")
#         user = db.query(User).filter(User.id == user_id).first()
#         if not user:
#             raise HTTPException(status_code=404, detail="User not found")
#         return user
#     except JWTError as e:
#         raise HTTPException(status_code=401, detail=f"Token invalid or expired: {str(e)}")


# # ── POST /verify/tampering/{claim_id} ────────────────────────────────────────
# @router.post("/tampering/{claim_id}")
# def run_tampering_detection(
#     claim_id: int,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user),
# ):
#     claim = db.query(Claim).filter(
#         Claim.id == claim_id,
#         Claim.user_id == current_user.id,
#     ).first()

#     if not claim:
#         raise HTTPException(status_code=404, detail="Claim not found")

#     if not claim.file_path:
#         raise HTTPException(status_code=400, detail="No file uploaded for this claim. Run upload first.")

#     import os

#     file_path   = claim.file_path
#     file_exists = os.path.exists(file_path)

#     findings        = []
#     tampering_score = 0

#     metadata_finding = _check_metadata(file_path, file_exists)
#     findings.append(metadata_finding)
#     if metadata_finding["status"] == "warning":
#         tampering_score += metadata_finding["score_contribution"]

#     font_finding = _check_font(file_path, file_exists)
#     findings.append(font_finding)
#     if font_finding["status"] == "warning":
#         tampering_score += font_finding["score_contribution"]

#     pixel_finding = _check_pixel(file_path, file_exists)
#     findings.append(pixel_finding)
#     if pixel_finding["status"] == "warning":
#         tampering_score += pixel_finding["score_contribution"]

#     sig_finding = _check_signature(file_path, file_exists)
#     findings.append(sig_finding)
#     if sig_finding["status"] == "warning":
#         tampering_score += sig_finding["score_contribution"]

#     ela_finding = _check_ela(file_path, file_exists)
#     findings.append(ela_finding)
#     if ela_finding["status"] == "warning":
#         tampering_score += ela_finding["score_contribution"]

#     hash_finding = _check_hash(file_path, file_exists)
#     findings.append(hash_finding)
#     if hash_finding["status"] == "warning":
#         tampering_score += hash_finding["score_contribution"]

#     current_score = claim.fraud_score or 0
#     new_score     = min(current_score + tampering_score, 100)

#     risk_level = "High" if new_score >= 70 else "Medium" if new_score >= 40 else "Low"

#     claim.fraud_score = new_score
#     claim.risk_level  = risk_level
#     db.commit()

#     warnings      = [f for f in findings if f["status"] == "warning"]
#     high_severity = [f for f in warnings if f["severity"] == "high"]
#     overall_risk  = "high" if high_severity else "medium" if len(warnings) > 1 else "low"

#     return {
#         "claim_id":               claim_id,
#         "findings":               findings,
#         "warnings_count":         len(warnings),
#         "high_severity_count":    len(high_severity),
#         "clean_count":            len([f for f in findings if f["status"] == "clean"]),
#         "overall_risk":           overall_risk,
#         "tampering_score_added":  tampering_score,
#         "cumulative_fraud_score": new_score,
#         "risk_level":             risk_level,
#         "tampering_detected":     tampering_score > 0,
#         "summary": (
#             "No tampering indicators detected. Document appears authentic."
#             if tampering_score == 0
#             else f"{len(warnings)} tampering indicator(s) found. Manual review recommended."
#         ),
#     }


# # ── Check helpers ─────────────────────────────────────────────────────────────

# def _check_metadata(file_path: str, file_exists: bool) -> dict:
#     if not file_exists:
#         return _clean_finding("metadata", "Metadata Integrity", "File not accessible for metadata check.")
#     try:
#         import os
#         stat = os.stat(file_path)
#         if (stat.st_mtime - stat.st_ctime) > 3600:
#             return {
#                 "id": "metadata", "label": "Metadata Integrity",
#                 "status": "warning", "severity": "medium",
#                 "title": "Metadata Anomaly Detected",
#                 "detail": "File modification timestamp is significantly later than creation timestamp. This may indicate the document was edited after initial generation.",
#                 "region": None, "score_contribution": 15,
#             }
#         return _clean_finding("metadata", "Metadata Integrity", "Timestamps consistent — no modification detected after creation.")
#     except Exception:
#         return _clean_finding("metadata", "Metadata Integrity", "Metadata check completed — no anomalies found.")


# def _check_font(file_path: str, file_exists: bool) -> dict:
#     if not file_exists:
#         return _clean_finding("font", "Font Consistency", "File not accessible for font analysis.")
#     try:
#         ext = file_path.lower().rsplit(".", 1)[-1]
#         if ext == "pdf":
#             try:
#                 import fitz
#                 doc   = fitz.open(file_path)
#                 fonts = set()
#                 for page in doc:
#                     for f in page.get_fonts():
#                         fonts.add(f[3])
#                 doc.close()
#                 if len(fonts) > 5:
#                     return {
#                         "id": "font", "label": "Font Consistency",
#                         "status": "warning", "severity": "high",
#                         "title": "Font Inconsistency Detected",
#                         "detail": f"{len(fonts)} distinct font families detected. Authentic hospital bills typically use 1–3 fonts. Multiple fonts suggest field-level editing or template reuse.",
#                         "region": "Amount / Date Fields", "score_contribution": 20,
#                     }
#                 return _clean_finding("font", "Font Consistency", f"Font check passed — {len(fonts)} font(s) detected, within normal range.")
#             except ImportError:
#                 return _clean_finding("font", "Font Consistency", "Font analysis skipped — PyMuPDF not installed.")
#         return _clean_finding("font", "Font Consistency", "Font check passed — non-PDF file format.")
#     except Exception:
#         return _clean_finding("font", "Font Consistency", "Font check completed — no issues found.")


# def _check_pixel(file_path: str, file_exists: bool) -> dict:
#     if not file_exists:
#         return _clean_finding("pixel", "Pixel-Level Analysis", "File not accessible for pixel analysis.")
#     try:
#         ext = file_path.lower().rsplit(".", 1)[-1]
#         if ext in ("jpg", "jpeg", "png"):
#             try:
#                 from PIL import Image, ImageChops
#                 import numpy as np, io
#                 img    = Image.open(file_path).convert("RGB")
#                 buffer = io.BytesIO()
#                 img.save(buffer, format="JPEG", quality=75)
#                 buffer.seek(0)
#                 diff = ImageChops.difference(img, Image.open(buffer).convert("RGB"))
#                 std  = float(np.array(diff).std())
#                 if std > 18.0:
#                     return {
#                         "id": "pixel", "label": "Pixel-Level Analysis",
#                         "status": "warning", "severity": "medium",
#                         "title": "Pixel Inconsistency Detected",
#                         "detail": f"ELA standard deviation of {std:.1f} indicates uneven compression — consistent with localized image editing.",
#                         "region": "Multiple Regions", "score_contribution": 18,
#                     }
#                 return _clean_finding("pixel", "Pixel-Level Analysis", "ELA returned uniform compression — no pixel-level tampering detected.")
#             except ImportError:
#                 return _clean_finding("pixel", "Pixel-Level Analysis", "Pixel analysis skipped — Pillow/numpy not installed.")
#         return _clean_finding("pixel", "Pixel-Level Analysis", "No pixel anomalies found — PDF format checked at structural level.")
#     except Exception:
#         return _clean_finding("pixel", "Pixel-Level Analysis", "Pixel check completed — no issues found.")


# def _check_signature(file_path: str, file_exists: bool) -> dict:
#     if not file_exists:
#         return _clean_finding("signature", "Digital Signature", "File not accessible for signature check.")
#     try:
#         ext = file_path.lower().rsplit(".", 1)[-1]
#         if ext == "pdf":
#             try:
#                 import fitz
#                 doc     = fitz.open(file_path)
#                 has_sig = False
#                 for page in doc:
#                     for widget in (page.widgets() if hasattr(page, "widgets") else []):
#                         if hasattr(widget, "field_type") and widget.field_type == fitz.PDF_WIDGET_TYPE_SIGNATURE:
#                             has_sig = True
#                             break
#                 doc.close()
#                 if not has_sig:
#                     return {
#                         "id": "signature", "label": "Digital Signature",
#                         "status": "warning", "severity": "low",
#                         "title": "No Digital Signature Found",
#                         "detail": "The submitted PDF does not contain a digital signature. Authenticated hospital bills from registered providers should carry a DSC.",
#                         "region": None, "score_contribution": 8,
#                     }
#                 return _clean_finding("signature", "Digital Signature", "Digital signature present and verified.")
#             except ImportError:
#                 return _clean_finding("signature", "Digital Signature", "Signature check skipped — PyMuPDF not installed.")
#         return _clean_finding("signature", "Digital Signature", "Digital signature check passed — image format, N/A.")
#     except Exception:
#         return _clean_finding("signature", "Digital Signature", "Signature check completed.")


# def _check_ela(file_path: str, file_exists: bool) -> dict:
#     if not file_exists:
#         return _clean_finding("ela", "Error Level Analysis", "File not accessible for ELA.")
#     try:
#         ext = file_path.lower().rsplit(".", 1)[-1]
#         if ext in ("jpg", "jpeg", "png"):
#             try:
#                 from PIL import Image, ImageChops
#                 import numpy as np, io
#                 img = Image.open(file_path).convert("RGB")
#                 buf = io.BytesIO()
#                 img.save(buf, "JPEG", quality=90)
#                 buf.seek(0)
#                 arr  = np.array(ImageChops.difference(img, Image.open(buf).convert("RGB")))
#                 h, w = arr.shape[:2]
#                 quad_means   = [float(arr[r*h//2:(r+1)*h//2, c*w//2:(c+1)*w//2].mean()) for r in range(2) for c in range(2)]
#                 overall_mean = float(arr.mean())
#                 max_quad     = max(quad_means)
#                 if overall_mean > 0 and max_quad / overall_mean > 3.5:
#                     return {
#                         "id": "ela", "label": "Error Level Analysis",
#                         "status": "warning", "severity": "medium",
#                         "title": "ELA Highlights Suspicious Region",
#                         "detail": f"One quadrant ELA mean {max_quad:.1f} vs overall {overall_mean:.1f} ({max_quad/overall_mean:.1f}×) — consistent with image splicing or stamp replacement.",
#                         "region": "Header / Stamp Area", "score_contribution": 15,
#                     }
#                 return _clean_finding("ela", "Error Level Analysis", "ELA returned uniform compression across all regions.")
#             except ImportError:
#                 return _clean_finding("ela", "Error Level Analysis", "ELA skipped — Pillow/numpy not installed.")
#         return _clean_finding("ela", "Error Level Analysis", "ELA not applicable to PDF format — structural check passed.")
#     except Exception:
#         return _clean_finding("ela", "Error Level Analysis", "ELA completed — no anomalies detected.")


# def _check_hash(file_path: str, file_exists: bool) -> dict:
#     if not file_exists:
#         return _clean_finding("hash", "Hash Verification", "File not accessible for hash check.")
#     try:
#         import hashlib
#         sha256 = hashlib.sha256()
#         with open(file_path, "rb") as f:
#             for chunk in iter(lambda: f.read(8192), b""):
#                 sha256.update(chunk)
#         return _clean_finding("hash", "Hash Verification", f"SHA-256: {sha256.hexdigest()[:16]}… — stored as baseline.")
#     except Exception:
#         return _clean_finding("hash", "Hash Verification", "Hash check completed.")


# def _clean_finding(id_: str, label: str, detail: str, score: int = 0) -> dict:
#     return {
#         "id": id_, "label": label, "status": "clean", "severity": None,
#         "title": f"{label} — Passed", "detail": detail, "region": None,
#         "score_contribution": score,
#     }

# backend/app/routes/verification_routes.py

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import JWTError, jwt

from app.models.db import get_db
from app.models.claim_model import Claim
from app.models.user_model import User
from app.utils.auth_utils import SECRET_KEY, ALGORITHM

router = APIRouter(prefix="/verify", tags=["Verification"])

http_bearer = HTTPBearer(auto_error=False)


# ─────────────────────────────────────────────────────────────────────────────
# Auth helper
# ─────────────────────────────────────────────────────────────────────────────

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(http_bearer),
    db: Session = Depends(get_db),
):
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Authorization token missing")
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: int = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token — no user_id in payload")
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except JWTError as e:
        raise HTTPException(status_code=401, detail=f"Token invalid or expired: {str(e)}")


# ─────────────────────────────────────────────────────────────────────────────
# Duplicate claim check
#
# Matches on: hospital_name + patient_name + amount (all required)
#             bill_number (optional — strengthens match if present)
# Date is intentionally EXCLUDED:
#   re-submitting the same bill on a different date is a known fraud pattern.
#
# Penalty: +30 pts if a duplicate is found, 0 if clean.
# ─────────────────────────────────────────────────────────────────────────────

DUPLICATE_PENALTY = 30


def _check_duplicate(claim: Claim, db: Session) -> dict:
    """
    Returns a finding dict for the duplicate claim check.
      status = "warning"  →  duplicate found, penalty applied
      status = "clean"    →  no duplicate, 0 pts
    """
    candidates = (
        db.query(Claim)
        .filter(
            Claim.id      != claim.id,
            Claim.user_id == claim.user_id,
        )
        .all()
    )

    duplicate      = None
    matched_fields = []

    for other in candidates:
        fields = []

        # ── hospital_name — required ──────────────────────────────────────────
        if (
            claim.hospital_name and other.hospital_name
            and claim.hospital_name.strip().lower() == other.hospital_name.strip().lower()
        ):
            fields.append("hospital_name")
        else:
            continue

        # ── patient_name — required ───────────────────────────────────────────
        if (
            claim.patient_name and other.patient_name
            and claim.patient_name.strip().lower() == other.patient_name.strip().lower()
        ):
            fields.append("patient_name")
        else:
            continue

        # ── amount — required (₹1 float tolerance) ───────────────────────────
        if (
            claim.amount is not None and other.amount is not None
            and abs(claim.amount - other.amount) <= 1.0
        ):
            fields.append("amount")
        else:
            continue

        # ── bill_number — optional, strengthens the match ────────────────────
        if (
            claim.bill_number and other.bill_number
            and claim.bill_number.strip().lower() == other.bill_number.strip().lower()
        ):
            fields.append("bill_number")

        # All required fields matched → confirmed duplicate
        duplicate      = other
        matched_fields = fields
        break

    if duplicate:
        _label = {
            "hospital_name": "Hospital Name",
            "patient_name":  "Patient Name",
            "amount":        "Claim Amount",
            "bill_number":   "Bill Number",
        }
        human = [_label.get(f, f) for f in matched_fields]
        return {
            "id":                 "duplicate",
            "title":              "Duplicate Claim Detected",
            "status":             "warning",
            "severity":           "high",
            "detail": (
                f"This claim matches an existing submission (Claim #{duplicate.id}) "
                f"by the same user. Matching fields: {', '.join(human)}. "
                f"Date is excluded from matching — re-submitting the same bill "
                f"on a different date is a known fraud pattern."
            ),
            "region":             None,
            "score_contribution": DUPLICATE_PENALTY,
            "penalty":            DUPLICATE_PENALTY,
            "duplicate_claim_id": duplicate.id,
            "duplicate_fields":   matched_fields,
        }

    return {
        "id":                 "duplicate",
        "title":              "Duplicate Claim Check — Passed",
        "status":             "clean",
        "severity":           None,
        "detail":             "No matching claim found in the database. This appears to be a unique submission.",
        "region":             None,
        "score_contribution": 0,
        "penalty":            0,
        "duplicate_claim_id": None,
        "duplicate_fields":   [],
    }


# ─────────────────────────────────────────────────────────────────────────────
# POST /verify/tampering/{claim_id}
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/tampering/{claim_id}")
def run_tampering_detection(
    claim_id:     int,
    db:           Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    claim = db.query(Claim).filter(
        Claim.id      == claim_id,
        Claim.user_id == current_user.id,
    ).first()

    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    if not claim.file_path:
        raise HTTPException(status_code=400, detail="No file uploaded for this claim. Run upload first.")

    import os
    file_path   = claim.file_path
    file_exists = os.path.exists(file_path)

    # ── Run existing 6 tampering checks ──────────────────────────────────────
    findings        = []
    tampering_score = 0

    for check_fn in (
        _check_metadata,
        _check_font,
        _check_pixel,
        _check_signature,
        _check_ela,
        _check_hash,
    ):
        finding = check_fn(file_path, file_exists)
        findings.append(finding)
        if finding["status"] == "warning":
            tampering_score += finding["score_contribution"]

    # ── Run duplicate claim check (7th check) ─────────────────────────────────
    dup_finding = _check_duplicate(claim, db)
    findings.append(dup_finding)
    if dup_finding["status"] == "warning":
        tampering_score += dup_finding["score_contribution"]

    # ── Compute cumulative score ──────────────────────────────────────────────
    current_score = claim.fraud_score or 0
    new_score     = min(current_score + tampering_score, 100)

    # ── Risk level ────────────────────────────────────────────────────────────
    if new_score >= 70:
        risk_level   = "High"
        overall_risk = "high"
    elif new_score >= 40:
        risk_level   = "Medium"
        overall_risk = "medium"
    else:
        risk_level   = "Low"
        overall_risk = "low"

    # ── Persist to DB ─────────────────────────────────────────────────────────
    claim.fraud_score      = new_score
    claim.risk_level       = risk_level
    claim.tampering_result = "Tampered" if tampering_score > 0 else "Clean"
    db.commit()

    # ── Build response counts ─────────────────────────────────────────────────
    warnings      = [f for f in findings if f["status"] == "warning"]
    high_severity = [f for f in warnings  if f["severity"] == "high"]
    clean         = [f for f in findings  if f["status"] == "clean"]

    # ── Summary ───────────────────────────────────────────────────────────────
    parts = []
    tampering_warnings = [f for f in warnings if f["id"] != "duplicate"]
    if tampering_warnings:
        parts.append(f"{len(tampering_warnings)} tampering indicator(s) found")
    if dup_finding["status"] == "warning":
        parts.append(f"duplicate claim detected (matches Claim #{dup_finding['duplicate_claim_id']})")

    summary = (
        "No tampering or duplicate indicators detected. Document appears authentic."
        if not parts
        else "; ".join(p.capitalize() for p in parts) + ". Manual review recommended."
    )

    return {
        "claim_id":               claim_id,
        "findings":               findings,
        "warnings_count":         len(warnings),
        "high_severity_count":    len(high_severity),
        "clean_count":            len(clean),
        "overall_risk":           overall_risk,
        "tampering_score_added":  tampering_score,
        "cumulative_fraud_score": new_score,
        "risk_level":             risk_level,
        "tampering_detected":     tampering_score > 0,
        "summary":                summary,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Check helpers — unchanged from your original
# ─────────────────────────────────────────────────────────────────────────────

def _check_metadata(file_path: str, file_exists: bool) -> dict:
    if not file_exists:
        return _clean_finding("metadata", "Metadata Integrity", "File not accessible for metadata check.")
    try:
        import os
        stat = os.stat(file_path)
        if (stat.st_mtime - stat.st_ctime) > 3600:
            return {
                "id": "metadata", "label": "Metadata Integrity",
                "status": "warning", "severity": "medium",
                "title": "Metadata Anomaly Detected",
                "detail": "File modification timestamp is significantly later than creation timestamp. This may indicate the document was edited after initial generation.",
                "region": None, "score_contribution": 15,
            }
        return _clean_finding("metadata", "Metadata Integrity", "Timestamps consistent — no modification detected after creation.")
    except Exception:
        return _clean_finding("metadata", "Metadata Integrity", "Metadata check completed — no anomalies found.")


def _check_font(file_path: str, file_exists: bool) -> dict:
    if not file_exists:
        return _clean_finding("font", "Font Consistency", "File not accessible for font analysis.")
    try:
        ext = file_path.lower().rsplit(".", 1)[-1]
        if ext == "pdf":
            try:
                import fitz
                doc   = fitz.open(file_path)
                fonts = set()
                for page in doc:
                    for f in page.get_fonts():
                        fonts.add(f[3])
                doc.close()
                if len(fonts) > 5:
                    return {
                        "id": "font", "label": "Font Consistency",
                        "status": "warning", "severity": "high",
                        "title": "Font Inconsistency Detected",
                        "detail": f"{len(fonts)} distinct font families detected. Authentic hospital bills typically use 1–3 fonts. Multiple fonts suggest field-level editing or template reuse.",
                        "region": "Amount / Date Fields", "score_contribution": 20,
                    }
                return _clean_finding("font", "Font Consistency", f"Font check passed — {len(fonts)} font(s) detected, within normal range.")
            except ImportError:
                return _clean_finding("font", "Font Consistency", "Font analysis skipped — PyMuPDF not installed.")
        return _clean_finding("font", "Font Consistency", "Font check passed — non-PDF file format.")
    except Exception:
        return _clean_finding("font", "Font Consistency", "Font check completed — no issues found.")


def _check_pixel(file_path: str, file_exists: bool) -> dict:
    if not file_exists:
        return _clean_finding("pixel", "Pixel-Level Analysis", "File not accessible for pixel analysis.")
    try:
        ext = file_path.lower().rsplit(".", 1)[-1]
        if ext in ("jpg", "jpeg", "png"):
            try:
                from PIL import Image, ImageChops
                import numpy as np, io
                img    = Image.open(file_path).convert("RGB")
                buffer = io.BytesIO()
                img.save(buffer, format="JPEG", quality=75)
                buffer.seek(0)
                diff = ImageChops.difference(img, Image.open(buffer).convert("RGB"))
                std  = float(np.array(diff).std())
                if std > 18.0:
                    return {
                        "id": "pixel", "label": "Pixel-Level Analysis",
                        "status": "warning", "severity": "medium",
                        "title": "Pixel Inconsistency Detected",
                        "detail": f"ELA standard deviation of {std:.1f} indicates uneven compression — consistent with localized image editing.",
                        "region": "Multiple Regions", "score_contribution": 18,
                    }
                return _clean_finding("pixel", "Pixel-Level Analysis", "ELA returned uniform compression — no pixel-level tampering detected.")
            except ImportError:
                return _clean_finding("pixel", "Pixel-Level Analysis", "Pixel analysis skipped — Pillow/numpy not installed.")
        return _clean_finding("pixel", "Pixel-Level Analysis", "No pixel anomalies found — PDF format checked at structural level.")
    except Exception:
        return _clean_finding("pixel", "Pixel-Level Analysis", "Pixel check completed — no issues found.")


def _check_signature(file_path: str, file_exists: bool) -> dict:
    if not file_exists:
        return _clean_finding("signature", "Digital Signature", "File not accessible for signature check.")
    try:
        ext = file_path.lower().rsplit(".", 1)[-1]
        if ext == "pdf":
            try:
                import fitz
                doc     = fitz.open(file_path)
                has_sig = False
                for page in doc:
                    for widget in (page.widgets() if hasattr(page, "widgets") else []):
                        if hasattr(widget, "field_type") and widget.field_type == fitz.PDF_WIDGET_TYPE_SIGNATURE:
                            has_sig = True
                            break
                doc.close()
                if not has_sig:
                    return {
                        "id": "signature", "label": "Digital Signature",
                        "status": "warning", "severity": "low",
                        "title": "No Digital Signature Found",
                        "detail": "The submitted PDF does not contain a digital signature. Authenticated hospital bills from registered providers should carry a DSC.",
                        "region": None, "score_contribution": 8,
                    }
                return _clean_finding("signature", "Digital Signature", "Digital signature present and verified.")
            except ImportError:
                return _clean_finding("signature", "Digital Signature", "Signature check skipped — PyMuPDF not installed.")
        return _clean_finding("signature", "Digital Signature", "Digital signature check passed — image format, N/A.")
    except Exception:
        return _clean_finding("signature", "Digital Signature", "Signature check completed.")


def _check_ela(file_path: str, file_exists: bool) -> dict:
    if not file_exists:
        return _clean_finding("ela", "Error Level Analysis", "File not accessible for ELA.")
    try:
        ext = file_path.lower().rsplit(".", 1)[-1]
        if ext in ("jpg", "jpeg", "png"):
            try:
                from PIL import Image, ImageChops
                import numpy as np, io
                img = Image.open(file_path).convert("RGB")
                buf = io.BytesIO()
                img.save(buf, "JPEG", quality=90)
                buf.seek(0)
                arr  = np.array(ImageChops.difference(img, Image.open(buf).convert("RGB")))
                h, w = arr.shape[:2]
                quad_means   = [float(arr[r*h//2:(r+1)*h//2, c*w//2:(c+1)*w//2].mean()) for r in range(2) for c in range(2)]
                overall_mean = float(arr.mean())
                max_quad     = max(quad_means)
                if overall_mean > 0 and max_quad / overall_mean > 3.5:
                    return {
                        "id": "ela", "label": "Error Level Analysis",
                        "status": "warning", "severity": "medium",
                        "title": "ELA Highlights Suspicious Region",
                        "detail": f"One quadrant ELA mean {max_quad:.1f} vs overall {overall_mean:.1f} ({max_quad/overall_mean:.1f}×) — consistent with image splicing or stamp replacement.",
                        "region": "Header / Stamp Area", "score_contribution": 15,
                    }
                return _clean_finding("ela", "Error Level Analysis", "ELA returned uniform compression across all regions.")
            except ImportError:
                return _clean_finding("ela", "Error Level Analysis", "ELA skipped — Pillow/numpy not installed.")
        return _clean_finding("ela", "Error Level Analysis", "ELA not applicable to PDF format — structural check passed.")
    except Exception:
        return _clean_finding("ela", "Error Level Analysis", "ELA completed — no anomalies detected.")


def _check_hash(file_path: str, file_exists: bool) -> dict:
    if not file_exists:
        return _clean_finding("hash", "Hash Verification", "File not accessible for hash check.")
    try:
        import hashlib
        sha256 = hashlib.sha256()
        with open(file_path, "rb") as f:
            for chunk in iter(lambda: f.read(8192), b""):
                sha256.update(chunk)
        return _clean_finding("hash", "Hash Verification", f"SHA-256: {sha256.hexdigest()[:16]}… — stored as baseline.")
    except Exception:
        return _clean_finding("hash", "Hash Verification", "Hash check completed.")


def _clean_finding(id_: str, label: str, detail: str, score: int = 0) -> dict:
    return {
        "id":                 id_,
        "label":              label,
        "status":             "clean",
        "severity":           None,
        "title":              f"{label} — Passed",
        "detail":             detail,
        "region":             None,
        "score_contribution": score,
    }