import re

def extract_all(text):

    data = {}

    lines = text.split("\n")

    # -----------------------------
    # 1. PHARMACY / HOSPITAL NAME
    # -----------------------------
    for line in lines[:5]:
        if "PHARMACY" in line.upper() or "HOSPITAL" in line.upper() or "CLINIC" in line.upper():
            name = line.strip()
            name = re.sub(r'^(AN\.?|M\/S\.?|MS\.?)\s*', '', name, flags=re.IGNORECASE)
            name = re.sub(r'[^A-Za-z\s]', '', name)
            name = " ".join(name.split())
            data["pharmacy"] = name
            break

    # -----------------------------
    # 2. GST NUMBER
    # -----------------------------
    gst = re.search(r"[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{3}", text)
    data["gst"] = gst.group() if gst else ""

    # -----------------------------
    # 3. BILL NUMBER
    # -----------------------------
    bill = re.search(r"CASH\s*BILL[:\s]*([0-9]+)", text, re.IGNORECASE)
    data["bill_no"] = bill.group(1) if bill else ""

    # -----------------------------
    # 4. CUSTOMER NAME
    # -----------------------------
    name = re.search(r"Name\s*[:\-]?\s*([A-Z][A-Za-z\s]+)", text, re.IGNORECASE)
    data["customer"] = name.group(1).strip() if name else ""

    # -----------------------------
    # 5. DOCTOR NAME
    # -----------------------------
    doctor_patterns = [
        r"Dr\.?\s*[:\-]?\s*([A-Z][A-Za-z\s\.]+)",
        r"Doctor\s*[:\-]?\s*([A-Z][A-Za-z\s\.]+)",
        r"Consulting\s*Doctor\s*[:\-]?\s*([A-Z][A-Za-z\s\.]+)",
        r"Physician\s*[:\-]?\s*([A-Z][A-Za-z\s\.]+)",
    ]
    doctor_name = ""
    for pattern in doctor_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            doctor_name = match.group(1)
            doctor_name = re.sub(r'[^A-Za-z\s\.]', '', doctor_name)
            doctor_name = " ".join(doctor_name.split())
            if not doctor_name.lower().startswith("dr"):
                doctor_name = "Dr. " + doctor_name
            break
    data["doctor"] = doctor_name

    # -----------------------------
    # 6. DATE
    # -----------------------------
    date = re.search(r"Date\s*[:\-]?\s*([0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{2,4})", text, re.IGNORECASE)
    if not date:
        date = re.search(r"Date\s*[:\-]?\s*([0-9\-\/\.]+)", text, re.IGNORECASE)
    data["date"] = date.group(1).strip() if date else ""

    # -----------------------------
    # 7. TOTAL AMOUNT
    # -----------------------------
    totals = re.findall(r"([0-9]+\.[0-9]{2})", text)
    data["total"] = totals[-1] if totals else ""

    # -----------------------------
    # 8. EMAIL ADDRESS  ← NEW
    # Tries multiple common label patterns first, then falls back
    # to a bare e-mail regex anywhere in the text.
    # -----------------------------
    labeled_email = re.search(
        r"(?:E[\-\s]?mail|Email|Mail|Contact)\s*[:\-]?\s*"
        r"([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})",
        text,
        re.IGNORECASE,
    )
    if labeled_email:
        data["email"] = labeled_email.group(1).strip()
    else:
        # Fall back: first standalone e-mail address found anywhere
        bare_email = re.search(
            r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}",
            text,
        )
        data["email"] = bare_email.group(0).strip() if bare_email else ""

    return data