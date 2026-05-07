import pandas as pd

# Training data — item costs labeled as normal (0) or anomaly (1)
data = {
    "item": [
        "paracetamol", "paracetamol", "paracetamol", "paracetamol", "paracetamol",
        "insulin", "insulin", "insulin", "insulin", "insulin",
        "mri", "mri", "mri", "mri", "mri",
        "blood test", "blood test", "blood test", "blood test", "blood test",
        "aspirin", "aspirin", "aspirin", "aspirin", "aspirin",
        "consultation", "consultation", "consultation", "consultation", "consultation",
        "xray", "xray", "xray", "xray", "xray",
        "amoxicillin", "amoxicillin", "amoxicillin", "amoxicillin", "amoxicillin",
        "ibuprofen", "ibuprofen", "ibuprofen", "ibuprofen", "ibuprofen",
        "ecg", "ecg", "ecg", "ecg", "ecg",
    ],
    "amount": [
        10, 20, 30, 500, 1000,        # paracetamol
        200, 400, 600, 5000, 8000,    # insulin
        5000, 8000, 12000, 50000, 80000, # mri
        100, 500, 1000, 5000, 8000,   # blood test
        5, 15, 25, 300, 800,          # aspirin
        300, 500, 800, 5000, 9000,    # consultation
        400, 800, 1200, 5000, 9000,   # xray
        50, 100, 150, 1000, 3000,     # amoxicillin
        20, 50, 70, 500, 2000,        # ibuprofen
        200, 400, 700, 3000, 7000,    # ecg
    ],
    "label": [
        0, 0, 0, 1, 1,   # paracetamol
        0, 0, 0, 1, 1,   # insulin
        0, 0, 0, 1, 1,   # mri
        0, 0, 0, 1, 1,   # blood test
        0, 0, 0, 1, 1,   # aspirin
        0, 0, 0, 1, 1,   # consultation
        0, 0, 0, 1, 1,   # xray
        0, 0, 0, 1, 1,   # amoxicillin
        0, 0, 0, 1, 1,   # ibuprofen
        0, 0, 0, 1, 1,   # ecg
    ]
}

def get_dataframe():
    return pd.DataFrame(data)