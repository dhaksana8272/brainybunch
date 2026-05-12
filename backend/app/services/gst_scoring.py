def calculate_gst_score(format_result, hr_valid, hr_name_match):
    """
    Explainable AI fraud scoring for GST layer
    """

    score = 0
    explanation = []

    # Format check
    if format_result["valid_format"]:
        score += 0
        explanation.append("GST format is valid")
    else:
        score += 30
        explanation.append("Invalid GST format detected")

    # HR verification
    if hr_valid:
        explanation.append("GST verified as active by HR")
    else:
        score += 40
        explanation.append("GST marked invalid by HR")

    # Name match
    if hr_name_match:
        explanation.append("Vendor name matches GST record")
    else:
        score += 30
        explanation.append("Vendor name mismatch with GST")

    return {
        "gst_fraud_score": score,
        "explanation": explanation
    }