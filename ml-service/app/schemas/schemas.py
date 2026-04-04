"""
KAVACH — Pydantic Schemas for ML API
Request/Response models for all prediction endpoints.
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


# ── Premium Prediction ──────────────────────────────────────────────────────

class SeasonEnum(str, Enum):
    monsoon = "monsoon"
    summer = "summer"
    winter = "winter"
    normal = "normal"


class PremiumRequest(BaseModel):
    zone_flood_risk: float = Field(..., ge=0, le=1, description="Zone flood risk score (0–1)")
    zone_aqi_avg: float = Field(..., ge=0, description="Average AQI in zone")
    zone_heat_index: float = Field(..., ge=15, description="Heat index in °C")
    forecast_rain_7d_mm: float = Field(..., ge=0, description="7-day rain forecast in mm")
    forecast_max_temp: float = Field(..., description="Forecast max temperature °C")
    worker_daily_hours: float = Field(..., ge=1, le=18, description="Worker's average daily hours")
    platform_demand_score: float = Field(..., ge=0, le=1, description="Platform demand score (0–1)")
    trust_score: float = Field(..., ge=0, le=1, description="Worker's trust score (0–1)")
    weeks_active: int = Field(..., ge=0, description="Weeks the worker has been active")
    season: SeasonEnum = Field(..., description="Current season")

    model_config = {
        "json_schema_extra": {
            "examples": [{
                "zone_flood_risk": 0.7,
                "zone_aqi_avg": 110,
                "zone_heat_index": 34,
                "forecast_rain_7d_mm": 45.2,
                "forecast_max_temp": 36,
                "worker_daily_hours": 10,
                "platform_demand_score": 0.8,
                "trust_score": 0.75,
                "weeks_active": 24,
                "season": "monsoon"
            }]
        }
    }


class PremiumResponse(BaseModel):
    premium_amount: float = Field(..., description="Recommended weekly premium in ₹")
    tier: str = Field(..., description="Shield Lite / Shield Core / Shield Max")
    max_coverage: int = Field(..., description="Maximum weekly coverage in ₹")
    risk_factors: dict = Field(..., description="Breakdown of risk factor contributions")


# ── Fraud Scoring ────────────────────────────────────────────────────────────

class FraudRequest(BaseModel):
    hours_deviation: float = Field(..., ge=0, description="Hours deviation from usual pattern")
    claim_frequency_30d: int = Field(..., ge=0, description="Number of claims in last 30 days")
    zone_match: int = Field(..., ge=0, le=1, description="1 if claim is in usual zone, 0 otherwise")
    gps_distance_from_usual_km: float = Field(..., ge=0, description="GPS distance from usual area in km")
    active_orders_during_claim: int = Field(..., ge=0, description="Active orders during claimed disruption")
    zone_claim_rate: float = Field(..., ge=0, le=1, description="Fraction of zone workers who also claimed")
    time_since_last_claim_days: int = Field(..., ge=0, description="Days since last claim")
    worker_daily_hours: float = Field(..., ge=0, description="Worker's average daily hours")

    model_config = {
        "json_schema_extra": {
            "examples": [{
                "hours_deviation": 1,
                "claim_frequency_30d": 1,
                "zone_match": 1,
                "gps_distance_from_usual_km": 0.5,
                "active_orders_during_claim": 0,
                "zone_claim_rate": 0.85,
                "time_since_last_claim_days": 21,
                "worker_daily_hours": 10
            }]
        }
    }


class FraudDecisionEnum(str, Enum):
    auto_approve = "auto_approve"
    manual_review = "manual_review"
    auto_reject = "auto_reject"


class FraudResponse(BaseModel):
    fraud_score: float = Field(..., description="Fraud probability score (0–1)")
    decision: FraudDecisionEnum = Field(..., description="Automated decision")
    layer_scores: dict = Field(..., description="Individual layer scores")
    explanation: str = Field(..., description="Human-readable explanation")


# ── Trigger Event ─────────────────────────────────────────────────────────────

class TriggerTypeEnum(str, Enum):
    heavy_rain = "heavy_rain"
    extreme_heat = "extreme_heat"
    severe_aqi = "severe_aqi"
    curfew_strike = "curfew_strike"
    app_downtime = "app_downtime"
    dense_fog = "dense_fog"


class TriggerCheckRequest(BaseModel):
    zone_id: str = Field(..., description="Zone identifier")
    trigger_type: TriggerTypeEnum = Field(..., description="Type of trigger to check")
    current_value: float = Field(..., description="Current reading (rainfall mm/hr, temp °C, AQI, etc.)")
    duration_hours: float = Field(..., ge=0, description="Duration of the event in hours")


class TriggerCheckResponse(BaseModel):
    triggered: bool = Field(..., description="Whether the trigger threshold was met")
    trigger_type: str
    payout_range: List[int] = Field(..., description="Min and max daily payout in ₹")
    confidence: float = Field(..., description="Trigger confidence percentage")
    details: str = Field(..., description="Explanation of trigger evaluation")


# ── Health Check ──────────────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str
    models_loaded: dict
    version: str
