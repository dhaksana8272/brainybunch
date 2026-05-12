#email_sender.py
import smtplib
import uuid
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

SMTP_HOST     = "smtp.gmail.com"
SMTP_PORT     = 587
SMTP_USER     = "dhaksana8272@gmail.com"
SMTP_PASSWORD = "ouihftsopoznbbku"


def send_verification_email(
    to_email: str,
    patient_name: str,
    hospital_name: str,
    bill_number: str,
    amount: str,
    date: str,
) -> str | None:
    try:
        msg = MIMEMultipart()
        msg["From"]       = SMTP_USER
        msg["To"]         = to_email
        msg["Subject"]    = f"Verification Request — Bill No: {bill_number} | Patient: {patient_name}"
        msg["Message-ID"] = f"<{uuid.uuid4()}@mailmonitor>"

        body = f"""Dear {hospital_name} Claims Team,

We are writing to formally verify the authenticity of the following medical bill:

  Bill Number   : {bill_number}
  Patient Name  : {patient_name}
  Date          : {date}
  Total Amount  : ₹{amount}

Kindly confirm:
  1. Whether the above bill was issued by your hospital.
  2. Whether the patient was admitted during the stated period.
  3. Whether the total amount is accurate.

Please reply with your official confirmation.

Regards,
FraudShield AI — Verification Team"""

        msg.attach(MIMEText(body, "plain"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(SMTP_USER, to_email, msg.as_string())

        return msg["Message-ID"]

    except Exception as e:
        print(f"Email error: {e}")
        return None