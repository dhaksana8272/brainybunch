# import pandas as pd

# # Training data — item costs labeled as normal (0) or anomaly (1)
# data = {
#     "item": [
#         "paracetamol", "paracetamol", "paracetamol", "paracetamol", "paracetamol",
#         "insulin", "insulin", "insulin", "insulin", "insulin",
#         "mri", "mri", "mri", "mri", "mri",
#         "blood test", "blood test", "blood test", "blood test", "blood test",
#         "aspirin", "aspirin", "aspirin", "aspirin", "aspirin",
#         "consultation", "consultation", "consultation", "consultation", "consultation",
#         "xray", "xray", "xray", "xray", "xray",
#         "amoxicillin", "amoxicillin", "amoxicillin", "amoxicillin", "amoxicillin",
#         "ibuprofen", "ibuprofen", "ibuprofen", "ibuprofen", "ibuprofen",
#         "ecg", "ecg", "ecg", "ecg", "ecg",
#     ],
#     "amount": [
#         10, 20, 30, 500, 1000,        # paracetamol
#         200, 400, 600, 5000, 8000,    # insulin
#         5000, 8000, 12000, 50000, 80000, # mri
#         100, 500, 1000, 5000, 8000,   # blood test
#         5, 15, 25, 300, 800,          # aspirin
#         300, 500, 800, 5000, 9000,    # consultation
#         400, 800, 1200, 5000, 9000,   # xray
#         50, 100, 150, 1000, 3000,     # amoxicillin
#         20, 50, 70, 500, 2000,        # ibuprofen
#         200, 400, 700, 3000, 7000,    # ecg
#     ],
#     "label": [
#         0, 0, 0, 1, 1,   # paracetamol
#         0, 0, 0, 1, 1,   # insulin
#         0, 0, 0, 1, 1,   # mri
#         0, 0, 0, 1, 1,   # blood test
#         0, 0, 0, 1, 1,   # aspirin
#         0, 0, 0, 1, 1,   # consultation
#         0, 0, 0, 1, 1,   # xray
#         0, 0, 0, 1, 1,   # amoxicillin
#         0, 0, 0, 1, 1,   # ibuprofen
#         0, 0, 0, 1, 1,   # ecg
#     ]
# }

# def get_dataframe():
#     return pd.DataFrame(data)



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

        # =========================
        # MEDICINES FROM BILL IMAGE
        # =========================

        # Glycomet 500 SR
        "glycomet 500sr", "glycomet 500sr", "glycomet 500sr",
        "glycomet 500sr", "glycomet 500sr",

        # Ayas 10mg
        "ayas 10mg", "ayas 10mg", "ayas 10mg",
        "ayas 10mg", "ayas 10mg",

        # Prolomet XL 25
        "prolomet xl 25", "prolomet xl 25", "prolomet xl 25",
        "prolomet xl 25", "prolomet xl 25",

        # Neurobion Forte
        "neurobion forte", "neurobion forte", "neurobion forte",
        "neurobion forte", "neurobion forte",

        # Alprax 0.5
        "alprax 0.5", "alprax 0.5", "alprax 0.5",
        "alprax 0.5", "alprax 0.5",

        # Aceflam P
        "aceflam p", "aceflam p", "aceflam p",
        "aceflam p", "aceflam p",

        # Fair & Love cream
        "fair and love 25gm", "fair and love 25gm",
        "fair and love 25gm", "fair and love 25gm",
        "fair and love 25gm",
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

        # =========================
        # IMAGE MEDICINES AMOUNTS
        # =========================

        # Glycomet 500 SR
        134, 150, 170, 900, 1500,

        # Ayas 10mg
        159, 180, 220, 1200, 2500,

        # Prolomet XL 25
        276, 300, 350, 1800, 4000,

        # Neurobion Forte
        136, 150, 200, 900, 2000,

        # Alprax 0.5
        47, 60, 80, 700, 1500,

        # Aceflam P
        172, 200, 250, 1500, 3000,

        # Fair & Love
        72, 90, 120, 700, 1600,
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

        # =========================
        # IMAGE MEDICINES LABELS
        # =========================

        # Glycomet
        0, 0, 0, 1, 1,

        # Ayas
        0, 0, 0, 1, 1,

        # Prolomet
        0, 0, 0, 1, 1,

        # Neurobion
        0, 0, 0, 1, 1,

        # Alprax
        0, 0, 0, 1, 1,

        # Aceflam
        0, 0, 0, 1, 1,

        # Fair & Love
        0, 0, 0, 1, 1,
    ]
}

def get_dataframe():
    return pd.DataFrame(data)