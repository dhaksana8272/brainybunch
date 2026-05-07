# HSN/SAC codes mapped to medical categories
HSN_DATABASE = {
    # Medicines
    "3004": "medical",
    "3003": "medical",
    "3002": "medical",
    "3006": "medical",

    # Medical devices
    "9018": "medical",
    "9019": "medical",
    "9021": "medical",

    # Surgical items
    "3005": "medical",
    "9020": "medical",

    # Non-medical / suspicious
    "3301": "non-medical",  # Essential oils
    "3304": "non-medical",  # Beauty products
    "2106": "non-medical",  # Food supplements
    "3307": "non-medical",  # Personal care
}

SAC_DATABASE = {
    # Hospital services
    "999311": "medical",  # Inpatient services
    "999312": "medical",  # Outpatient services
    "999313": "medical",  # Dental
    "999314": "medical",  # Ambulance

    # Non-medical services
    "999715": "non-medical",  # Canteen
    "998554": "non-medical",  # Housekeeping
}