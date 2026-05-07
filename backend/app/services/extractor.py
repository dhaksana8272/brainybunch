import re

def extract_all(text):

    data = {}

    # -----------------------------
    # 1. PHARMACY NAME
    # -----------------------------
    lines = text.split("\n")

    for line in lines[:5]:  # check top lines only
        if "PHARMACY" in line.upper():
            name = line.strip()

            # Remove unwanted prefixes like AN., M/S., etc.
            name = re.sub(r'^(AN\.?|M\/S\.?|MS\.?)\s*', '', name, flags=re.IGNORECASE)

            # Keep only letters + spaces + PHARMACY
            name = re.sub(r'[^A-Za-z\s]', '', name)

            # Normalize spaces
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
    name = re.search(r"Name\s*[:\-]?\s*([A-Z]+)", text, re.IGNORECASE)
    data["customer"] = name.group(1) if name else ""

    # -----------------------------
    # 5. DATE
    # -----------------------------
    date = re.search(r"Date\s*[:\-]?\s*([0-9\-]+)", text, re.IGNORECASE)
    data["date"] = date.group(1) if date else ""

    # -----------------------------
    # 6. TOTAL AMOUNT (IMPORTANT)
    # -----------------------------
    totals = re.findall(r"([0-9]+\.[0-9]{2})", text)

    if totals:
        data["total"] = totals[-1]   # last value = actual total
    else:
        data["total"] = ""

    return data