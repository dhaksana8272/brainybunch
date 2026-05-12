import re
from difflib import SequenceMatcher


# def validate_gst_format(gst_number: str):
#     """
#     AI-like GST format validation
#     """

#     # GST Pattern (India)
#     pattern = r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{3}$"

#     match = re.match(pattern, gst_number)

#     if match:
#         return {
#             "valid_format": True,
#             "confidence": 0.9,
#             "explanation": "GST format matches expected structure"
#         }
#     else:
#         return {
#             "valid_format": False,
#             "confidence": 0.2,
#             "explanation": "GST format is invalid"
#         }
def validate_gst_format(gst_number: str):

    if not gst_number:
        return {
            "valid_format": False,
            "confidence": 0.0,
            "explanation": "GST number is missing"
        }

    pattern = r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{3}$"

    match = re.match(pattern, gst_number)

    if match:
        return {
            "valid_format": True,
            "confidence": 0.9,
            "explanation": "GST format matches expected structure"
        }
    else:
        return {
            "valid_format": False,
            "confidence": 0.2,
            "explanation": "GST format is invalid"
        }

def name_similarity(bill_name: str, gst_name: str):
    """
    NLP similarity scoring
    """

    similarity = SequenceMatcher(None, bill_name.lower(), gst_name.lower()).ratio()

    return similarity