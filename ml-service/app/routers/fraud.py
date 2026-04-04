"""
KAVACH — Fraud Scoring Router
POST /predict/fraud-score — Multi-layer fraud probability scoring.
"""

from fastapi import APIRouter, HTTPException
from ..schemas.schemas import FraudRequest, FraudResponse
from ..models.fraud_model import predict_fraud_score

router = APIRouter(prefix="/predict", tags=["Fraud Detection"])


@router.post("/fraud-score", response_model=FraudResponse)
async def score_fraud(request: FraudRequest):
    """
    Calculate fraud probability for a claim using multi-layer analysis.
    
    Layer 1: Isolation Forest — individual behavioral deviation
    Layer 2: Zone population statistics — community baseline
    
    Returns fraud_score (0–1), decision (auto_approve/manual_review/auto_reject),
    layer scores, and a human-readable explanation.
    """
    try:
        features = request.model_dump()
        result = predict_fraud_score(features)
        return FraudResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Fraud scoring failed: {str(e)}")
