from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.models.db import get_db
from app.models.claim_model import Claim

router = APIRouter(prefix="/process", tags=["Process"])


@router.post("/")
def process_claim(filename: str, file_path: str, db: Session = Depends(get_db)):
    
    # 🔹 Create new claim entry
    new_claim = Claim(
        filename=filename,
        file_path=file_path
    )

    db.add(new_claim)
    db.commit()
    db.refresh(new_claim)

    # 🔹 (Later) call AI services here
    # ocr_service.extract(...)
    # hsn_service.check(...)
    # cost_service.analyze(...)
    # fraud_service.calculate(...)

    return {
        "message": "Claim created successfully",
        "claim_id": new_claim.id
    }