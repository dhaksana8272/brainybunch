# backend/app/utils/schedular.py

import threading
import time
import socket
import imaplib
import email
from datetime import datetime

from app.models.db import SessionLocal
from app.models.claim_model import Claim

# ── Credentials ───────────────────────────────────────────────────────────────
IMAP_HOST           = "imap.gmail.com"
IMAP_PORT           = 993
SENDER_EMAIL        = "dhaksana8272@gmail.com"
SENDER_APP_PASSWORD = "ouihftsopoznbbku"
IMAP_TIMEOUT        = 20

# ── In-memory store: claim_id → toast payload ─────────────────────────────────
# Frontend polls GET /email/toast/{claim_id} to consume this.
# Entry is deleted after first read so the toast shows exactly once.
PENDING_TOASTS: dict[int, dict] = {}


# ─────────────────────────────────────────────────────────────────────────────
# IMAP REPLY CHECK
# ─────────────────────────────────────────────────────────────────────────────

def check_imap_replies(pending_claims: list) -> list:
    found_replies = []

    if not pending_claims:
        return found_replies

    id_map = {
        c.message_id: c.id
        for c in pending_claims
        if c.message_id
    }

    if not id_map:
        print("[IMAP] No pending claims have a message_id yet, skipping.")
        return found_replies

    old_timeout = socket.getdefaulttimeout()
    socket.setdefaulttimeout(IMAP_TIMEOUT)

    try:
        mail = imaplib.IMAP4_SSL(IMAP_HOST, IMAP_PORT)
        mail.login(SENDER_EMAIL, SENDER_APP_PASSWORD)
        mail.select("INBOX")

        status, data = mail.search(None, "ALL")

        if status != "OK" or not data or not data[0]:
            print("[IMAP] No emails found or search failed.")
            mail.logout()
            return found_replies

        all_ids    = data[0].split()
        latest_ids = all_ids[-50:]
        print(f"[IMAP] Scanning {len(latest_ids)} emails for replies...")

        for num in reversed(latest_ids):
            try:
                status, msg_data = mail.fetch(num, "(RFC822)")

                if status != "OK" or not msg_data or not msg_data[0]:
                    continue

                msg         = email.message_from_bytes(msg_data[0][1])
                in_reply_to = msg.get("In-Reply-To", "") or ""
                references  = msg.get("References",  "") or ""

                matched_mid = None
                for mid in id_map:
                    if mid.strip() in in_reply_to or mid.strip() in references:
                        matched_mid = mid
                        break

                if not matched_mid:
                    continue

                claim_id = id_map[matched_mid]
                print(f"[IMAP] Match → claim_id={claim_id}")

                body = ""
                if msg.is_multipart():
                    for part in msg.walk():
                        if part.get_content_type() == "text/plain":
                            payload = part.get_payload(decode=True)
                            if payload:
                                body = payload.decode(errors="ignore")
                                break
                else:
                    payload = msg.get_payload(decode=True)
                    if payload:
                        body = payload.decode(errors="ignore")

                text = body.lower().strip()

                if "yes" in text:
                    reply_type = "yes"
                elif "no" in text:
                    reply_type = "no"
                else:
                    reply_type = "unknown"

                print(f"[IMAP] Reply type: {reply_type} | preview: {text[:80]}")
                found_replies.append({"claim_id": claim_id, "reply_type": reply_type})

            except Exception as e:
                print(f"[IMAP] Error processing one email: {e}")
                continue

        mail.logout()

    except Exception as e:
        print(f"[IMAP] Connection error: {e}")

    finally:
        socket.setdefaulttimeout(old_timeout)

    return found_replies


# ─────────────────────────────────────────────────────────────────────────────
# SCORE HELPER
# ─────────────────────────────────────────────────────────────────────────────

def _apply_score_delta(claim: Claim, delta: int) -> None:
    """Add delta to fraud_score and recompute risk_level."""
    claim.fraud_score = (claim.fraud_score or 0) + delta
    if claim.fraud_score > 70:
        claim.risk_level = "High"
    elif claim.fraud_score > 40:
        claim.risk_level = "Medium"
    else:
        claim.risk_level = "Low"


# ─────────────────────────────────────────────────────────────────────────────
# DEADLINE CHECK
# ─────────────────────────────────────────────────────────────────────────────

def check_email_deadlines(db) -> None:
    pending = db.query(Claim).filter(Claim.email_status == "Pending").all()
    for claim in pending:
        if claim.deadline and datetime.utcnow() > claim.deadline:
            claim.email_status = "No Response"
            _apply_score_delta(claim, +10)   # no reply → +10 penalty
            print(f"[DEADLINE] claim_id={claim.id} → No Response, score={claim.fraud_score}")


# ─────────────────────────────────────────────────────────────────────────────
# REPLY CHECK
# ─────────────────────────────────────────────────────────────────────────────

def check_email_replies(db) -> None:
    pending = db.query(Claim).filter(Claim.email_status == "Pending").all()

    if not pending:
        print("[REPLY] No pending claims to check.")
        return

    replies = check_imap_replies(pending)

    for reply in replies:
        claim = db.query(Claim).filter(Claim.id == reply["claim_id"]).first()
        if not claim:
            continue

        if reply["reply_type"] == "yes":
            # ✅ YES → hospital confirmed → 0 score added (no penalty)
            claim.email_status = "Verified"
            print(f"[REPLY] claim_id={claim.id} → Verified (score unchanged: {claim.fraud_score})")

            # Queue a toast so any page the user is on shows a success notification
            PENDING_TOASTS[claim.id] = {
                "type":    "success",
                "title":   "Hospital Confirmed ✅",
                "message": f"Claim #{claim.id} — hospital replied YES. Email verified.",
            }

        elif reply["reply_type"] == "no":
            # ❌ NO → hospital denied → +20 penalty
            claim.email_status = "Rejected"
            _apply_score_delta(claim, +20)
            print(f"[REPLY] claim_id={claim.id} → Rejected, score={claim.fraud_score}")

            PENDING_TOASTS[claim.id] = {
                "type":    "error",
                "title":   "Hospital Denied ❌",
                "message": f"Claim #{claim.id} — hospital replied NO. +20 fraud score added.",
            }

        else:
            print(f"[REPLY] claim_id={claim.id} → Unknown reply body, skipping")


# ─────────────────────────────────────────────────────────────────────────────
# BACKGROUND LOOP
# ─────────────────────────────────────────────────────────────────────────────

def run_scheduler():
    while True:
        print(f"[SCHEDULER] Tick — {datetime.utcnow().isoformat()}")
        db = SessionLocal()
        try:
            check_email_deadlines(db)
            check_email_replies(db)
            db.commit()
        except Exception as e:
            db.rollback()
            print(f"[SCHEDULER] Error: {e}")
        finally:
            db.close()

        time.sleep(60)


def start_scheduler():
    thread = threading.Thread(target=run_scheduler, daemon=True)
    thread.start()