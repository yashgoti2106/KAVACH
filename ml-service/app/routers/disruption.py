"""
KAVACH — Disruption Forecast Router
POST /predict/disruption → 7-day zone risk forecast using LSTM model
"""

from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
from ..models import disruption_model

router = APIRouter(prefix="/predict", tags=["Disruption Forecast"])


class WeatherDay(BaseModel):
    rain_mm_hr: float = 0
    temperature_c: float = 30
    aqi: float = 100
    visibility_km: float = 5
    month: int = 7


class DisruptionRequest(BaseModel):
    zone_id: str
    weather_data: List[WeatherDay]  # 7 days of weather forecast


@router.post("/disruption")
async def predict_disruption(request: DisruptionRequest):
    """
    Predict 7-day disruption risk for a delivery zone.
    Uses LSTM time-series model trained on historical weather data.
    """
    weather_dicts = [w.model_dump() for w in request.weather_data]
    result = disruption_model.predict_disruption(request.zone_id, weather_dicts)
    return {"prediction": result, "model": "LSTM Disruption Predictor"}
