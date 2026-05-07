import pickle
import os
import numpy as np

# Load model and encoder
MODEL_PATH = "backend/app/models/cost_model.pkl"
ENCODER_PATH = "backend/app/models/cost_encoder.pkl"

with open(MODEL_PATH, "rb") as f:
    model = pickle.load(f)

with open(ENCODER_PATH, "rb") as f:
    label_encoder = pickle.load(f)

KNOWN_ITEMS = list(label_encoder.classes_)


def predict_cost_anomaly(item_name: str, amount: float) -> dict:
    """Use Random Forest to predict if cost is anomalous."""
    item_lower = item_name.lower()

    # Match to known item
    matched_item = None
    for known in KNOWN_ITEMS:
        if known in item_lower:
            matched_item = known
            break

    if not matched_item:
        return {
            "item": item_name,
            "billed": amount,
            "matched_item": None,
            "prediction": "unknown",
            "anomaly_score": 50,
            "flag": False,
            "reason": "Item not in training data"
        }

    # Encode and predict
    item_encoded = label_encoder.transform([matched_item])[0]
    import pandas as pd
    features = pd.DataFrame([[item_encoded, amount]], columns=["item_encoded", "amount"])

    prediction = model.predict(features)[0]
    proba = model.predict_proba(features)[0]

    anomaly_score = round(float(proba[1]) * 100, 2)  # convert numpy float
    is_anomaly = bool(prediction == 1)  # convert numpy.bool to Python bool

    return {
        "item": item_name,
        "billed": amount,
        "matched_item": matched_item,
        "prediction": "anomaly" if is_anomaly else "normal",
        "anomaly_score": anomaly_score,
        "flag": is_anomaly,
        "reason": (
            f"ML detected abnormal cost for {matched_item}"
            if is_anomaly else
            f"Cost is within normal range for {matched_item}"
        )
    }


def run_cost_layer(data: dict) -> dict:
    items = data.get("items", [])
    results = []
    flags = []
    explanation = []
    anomaly_scores = []

    for entry in items:
        item_name = entry.get("name", "")
        amount = entry.get("amount", 0)

        result = predict_cost_anomaly(item_name, amount)
        results.append(result)

        if result["flag"]:
            flags.append(f"ANOMALY: {result['reason']} — ₹{amount}")
            explanation.append(
                f"{item_name} flagged by ML model with "
                f"{result['anomaly_score']}% anomaly confidence"
            )
            anomaly_scores.append(result["anomaly_score"])

    anomaly_count = len(flags)
    pattern_flag = anomaly_count >= 2

    # Risk score from ML anomaly scores
    if anomaly_scores:
        risk_score = min(round(sum(anomaly_scores) / len(anomaly_scores)
                         + (5 * anomaly_count)), 100)
    else:
        risk_score = 10

    # Risk label
    if risk_score >= 80:
        cost_risk = "critical"
    elif risk_score >= 60:
        cost_risk = "high"
    elif risk_score >= 40:
        cost_risk = "medium"
    else:
        cost_risk = "low"

    confidence_score = min(70 + (anomaly_count * 9), 99)

    if anomaly_count == 0:
        summary = "ML model detected no cost anomalies. All items within normal range."
    elif anomaly_count == 1:
        summary = "ML model detected one cost anomaly. Possible isolated overbilling."
    else:
        summary = "ML model detected multiple anomalies indicating potential systematic overbilling or fraud."

    return {
        "cost_analysis": results,
        "flags": flags,
        "anomaly_count": anomaly_count,
        "pattern_flag": pattern_flag,
        "explanation": explanation,
        "summary": summary,
        "risk_score": risk_score,
        "cost_risk": cost_risk,
        "confidence_score": confidence_score
    }