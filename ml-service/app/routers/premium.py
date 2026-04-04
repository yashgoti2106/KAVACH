"""
KAVACH — Premium Prediction Router
POST /predict/premium — Dynamic weekly premium calculation.
"""

from fastapi import APIRouter, HTTPException
from ..schemas.schemas import PremiumRequest, PremiumResponse
from ..models.premium_model import predict_premium

router = APIRouter(prefix="/predict", tags=["Premium"])


@router.post("/premium", response_model=PremiumResponse)
async def calculate_premium(request: PremiumRequest):
    """
    Calculate dynamic weekly premium for a worker based on risk factors.
    
    Returns the recommended premium amount (₹29–₹79), tier (Shield Lite/Core/Max),
    maximum weekly coverage, and a breakdown of risk factor contributions.
    """
    try:
        features = request.model_dump()
        features["season"] = features["season"].value if hasattr(features["season"], "value") else features["season"]
        result = predict_premium(features)
        return PremiumResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Premium prediction failed: {str(e)}")
