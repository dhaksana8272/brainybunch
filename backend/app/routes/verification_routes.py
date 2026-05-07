from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
from backend.app.services.hsn_service import run_hsn_layer

router = APIRouter()

class HSNRequest(BaseModel):
    hsn_codes: Optional[List[str]] = []
    items: Optional[List[str]] = []

@router.post("/verify/hsn", tags=["HSN/SAC Layer"])
def verify_hsn(request: HSNRequest):
    """
    HSN/SAC Layer — classifies items as medical or non-medical.
    Flags suspicious or unknown codes.
    """
    result = run_hsn_layer(request.dict())
    return {
        "status": "success",
        "layer": "HSN/SAC",
        "result": result
    }
from backend.app.services.cost_service import run_cost_layer

class CostItem(BaseModel):
    name: str
    amount: float

class CostRequest(BaseModel):
    items: List[CostItem]

@router.post("/verify/cost", tags=["Cost Intelligence"])
def verify_cost(request: CostRequest):
    """
    Cost Intelligence Layer — detects overpriced or underpriced items.
    Flags abnormal billing amounts.
    """
    data = {"items": [item.dict() for item in request.items]}
    result = run_cost_layer(data)
    return {
        "status": "success",
        "layer": "Cost Intelligence",
        "result": result
    }