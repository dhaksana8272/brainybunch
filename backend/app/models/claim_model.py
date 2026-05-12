# claim_model.py
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.models.db import Base


class Claim(Base):
    __tablename__ = "claims"

    # ── Primary Key ───────────────────────────────────────────────────────────
    id = Column(Integer, primary_key=True, index=True)

    # ── Who submitted this claim (HR user) ────────────────────────────────────
    user_id      = Column(Integer, ForeignKey("users.id"), nullable=True)
    submitted_by = relationship("User", back_populates="claims")

    # ── Employee Details ──────────────────────────────────────────────────────
    employee_name  = Column(String(255), nullable=True)
    employee_id    = Column(String(100), nullable=True)
    employee_dept  = Column(String(255), nullable=True)
    employee_email = Column(String(255), nullable=True)

    # ── Uploaded Bill File ────────────────────────────────────────────────────
    filename  = Column(String(255), nullable=True)
    file_path = Column(String(255), nullable=True)

    # ── OCR Extracted Bill Details ────────────────────────────────────────────
    hospital_name = Column(String(255), nullable=True)
    hospital_email = Column(String(255), nullable=True)
    patient_name  = Column(String(255), nullable=True)
    bill_number   = Column(String(100), nullable=True)
    amount        = Column(Float,       nullable=True)
    date          = Column(String(50),  nullable=True)
    gst_number    = Column(String(50),  nullable=True)
    diagnosis     = Column(String(255), nullable=True)
    doctor_name   = Column(String(255), nullable=True)

    # ── Fraud Detection Results ───────────────────────────────────────────────
    fraud_score = Column(Float,      default=0.0)
    risk_level  = Column(String(50), default="Low")
    status      = Column(String(50), default="Pending")   # Pending / Approved / Flagged

    # ── Layer Results ─────────────────────────────────────────────────────────
    gst_result       = Column(String(50), nullable=True)  # Valid / Invalid
    hsn_result       = Column(String(50), nullable=True)  # Match / Mismatch
    tampering_result = Column(String(50), nullable=True)  # Clean / Tampered
    cost_result      = Column(String(50), nullable=True)  # Normal / Inflated

    # ── Email Verification ────────────────────────────────────────────────────
    email_status    = Column(String(50), default="Pending")  # Pending / Sent / Confirmed / No Response
    email_sent_time = Column(DateTime,   nullable=True)
    deadline        = Column(DateTime,   nullable=True)
    message_id      = Column(String,     nullable=True)

    # ── HR Decision (set on Fraud Score page) ─────────────────────────────────
    # Values: NULL (not yet decided) | "approve" | "reject" | "review"
    # When set, the dashboard counts update automatically — no extra table needed.
    decision = Column(String(20), nullable=True, default=None)

    # ── Reports ───────────────────────────────────────────────────────────────
    initial_report_path   = Column(String(500), nullable=True)
    secondary_report_path = Column(String(500), nullable=True)

    # ── Timestamps ───────────────────────────────────────────────────────────
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)