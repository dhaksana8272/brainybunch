from app.services.ocr_service import extract_text
from app.services.extractor import extract_all

image_path = "uploads/bill.jpg"

text = extract_text(image_path)

print("\nOCR OUTPUT:\n")
print(text)

data = extract_all(text)

print("\nEXTRACTED DATA:\n")

print(f"pharmacy: {data.get('pharmacy', '')}")
print(f"gst: {data.get('gst', '')}")
print(f"bill_no: {data.get('bill_no', '')}")
print(f"customer: {data.get('customer', '')}")
print(f"date: {data.get('date', '')}")
print(f"total: {data.get('total', '')}")