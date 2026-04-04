"""
KAVACH — Premium Model Inference
Loads the trained XGBoost model and provides prediction functions.
"""

import numpy as np
import joblib
import json
import os

_model = None
_metadata = None


def load_model():
    global _model, _metadata
    model_dir = os.path.join(os.path.dirname(__file__), "..", "..", "saved_models")
    _model = joblib.load(os.path.join(model_dir, "premium_xgb.joblib"))
    with open(os.path.join(model_dir, "premium_metadata.json"), "r") as f:
        _metadata = json.load(f)
    print("✅ Premium XGBoost model loaded")


def predict_premium(features: dict) -> dict:
    """
    Predict weekly premium amount based on risk features.
    
    Args:
        features: dict with keys matching schema fields
        
    Returns:
        dict with premium_amount, tier, max_coverage, risk_factors
    """
    if _model is None:
        load_model()

    season_map = _metadata["season_map"]
    season_encoded = season_map.get(features.get("season", "normal"), 0)

    # Build feature vector in the correct order
    feature_vector = np.array([[
        features["zone_flood_risk"],
        features["zone_aqi_avg"],
        features["zone_heat_index"],
        features["forecast_rain_7d_mm"],
        features["forecast_max_temp"],
        features["worker_daily_hours"],
        features["platform_demand_score"],
        features["trust_score"],
        features["weeks_active"],
        season_encoded,
    ]])

    raw_prediction = float(_model.predict(feature_vector)[0])
    premium = float(np.clip(raw_prediction, 29, 79))

    # Determine tier
    if premium <= 40:
        tier = "Shield Lite"
        max_coverage = 750
    elif premium <= 60:
        tier = "Shield Core"
        max_coverage = 1200
    else:
        tier = "Shield Max"
        max_coverage = 2000

    # Calculate risk factor contributions (feature importance breakdown)
    risk_factors = {
        "flood_risk_impact": round(features["zone_flood_risk"] * 15, 2),
        "aqi_impact": round((features["zone_aqi_avg"] / 500) * 10, 2),
        "heat_impact": round(((features["zone_heat_index"] - 25) / 20) * 8, 2),
        "rain_forecast_impact": round((features["forecast_rain_7d_mm"] / 50) * 12, 2),
        "hours_impact": round((features["worker_daily_hours"] / 14) * 6, 2),
        "trust_discount": round(-features["trust_score"] * 8, 2),
        "season": features.get("season", "normal"),
    }

    return {
        "premium_amount": round(premium, 2),
        "tier": tier,
        "max_coverage": max_coverage,
        "risk_factors": risk_factors,
    }
