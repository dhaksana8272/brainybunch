import spacy
import re
from backend.app.data.hsn_data import HSN_DATABASE, SAC_DATABASE

nlp = spacy.load("en_core_web_sm")

MEDICAL_KEYWORDS = [
    "tablet", "capsule", "syrup", "injection", "cream", "ointment",
    "drops", "powder", "bandage", "gloves", "mask", "strip",
    "medicine", "drug", "pharmaceutical", "surgical", "diagnostic"
]

NON_MEDICAL_KEYWORDS = [
    "shampoo", "soap", "perfume", "cosmetic", "food", "beverage",
    "snack", "chocolate", "juice", "biscuit"
]


def classify_items_nlp(items: list) -> list:
    results = []
    for item in items:
        item_lower = item.lower()
        category = "unknown"

        if any(kw in item_lower for kw in MEDICAL_KEYWORDS):
            category = "medical"
        elif any(kw in item_lower for kw in NON_MEDICAL_KEYWORDS):
            category = "non-medical"
        else:
            doc = nlp(item)
            tokens = [token.lemma_.lower() for token in doc]
            if any(kw in tokens for kw in MEDICAL_KEYWORDS):
                category = "medical"
            else:
                category = "non-medical"

        results.append({
            "item": item,
            "category": category,
            "flag": category == "non-medical"
        })

    return results


def run_hsn_layer(data: dict) -> dict:
    hsn_results = []
    item_results = []
    flags = []
    explanation = []

    # Check HSN codes
    hsn_codes = data.get("hsn_codes", [])
    for code in hsn_codes:
        code = str(code).strip()

        if code in HSN_DATABASE:
            category = HSN_DATABASE[code]
            valid = True
        elif code in SAC_DATABASE:
            category = SAC_DATABASE[code]
            valid = True
        else:
            category = "unknown"
            valid = False

        flagged = not valid or category == "non-medical"

        hsn_results.append({
            "code": code,
            "type": "HSN",
            "category": category,
            "valid": valid,
            "flag": flagged
        })

        if not valid:
            flags.append(f"Invalid HSN code detected: {code}")
            explanation.append("Invalid HSN reduces trust")
        elif category == "non-medical":
            flags.append(f"Non-medical HSN detected: {code}")
            explanation.append("Presence of non-medical HSN codes")

    # Classify items via NLP
    items = data.get("items", [])
    if items:
        item_results = classify_items_nlp(items)
        for r in item_results:
            if r["flag"]:
                flags.append(f"Non-medical item in medical bill: {r['item']}")
                explanation.append("Item-category mismatch indicates anomaly")

    # Consistency check
    hsn_non_medical = any(h["flag"] for h in hsn_results)
    item_non_medical = any(i["flag"] for i in item_results)
    consistency_flag = hsn_non_medical or item_non_medical

    # Risk score
    flag_count = len(flags)
    if flag_count == 0:
        risk_score = 10
        hsn_risk = "low"
    elif flag_count <= 2:
        risk_score = 55
        hsn_risk = "medium"
    else:
        risk_score = 85
        hsn_risk = "high"

    return {
        "hsn_analysis": hsn_results,
        "item_analysis": item_results,
        "flags": flags,
        "consistency_flag": consistency_flag,
        "risk_score": risk_score,
        "hsn_risk": hsn_risk,
        "explanation": list(set(explanation))
    }