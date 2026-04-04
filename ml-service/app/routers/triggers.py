"""
KAVACH — Trigger Check Router
POST /predict/trigger-check — Parametric trigger evaluation.
"""

from fastapi import APIRouter, HTTPException
from ..schemas.schemas import TriggerCheckRequest, TriggerCheckResponse
from ..models.trigger_engine import evaluate_trigger

router = APIRouter(prefix="/predict", tags=["Parametric Triggers"])


@router.post("/trigger-check", response_model=TriggerCheckResponse)
async def check_trigger(request: TriggerCheckRequest):
    """
    Evaluate whether a parametric trigger condition is met for a given zone.
    
    Supports 6 trigger types: heavy_rain, extreme_heat, severe_aqi,
    curfew_strike, app_downtime, dense_fog.
    
    Returns whether the trigger fired, payout range, confidence, and details.
    """
    try:
        result = evaluate_trigger(
            trigger_type=request.trigger_type.value,
            current_value=request.current_value,
            duration_hours=request.duration_hours,
            zone_id=request.zone_id,
        )
        return TriggerCheckResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Trigger check failed: {str(e)}")
