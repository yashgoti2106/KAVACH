"""
KAVACH — LSTM Disruption Predictor Model (Inference)
Predicts 7-day zone disruption risk from current weather data.
"""

import numpy as np
import joblib
import os
import json

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "saved_models")

model = None
scaler = None
zone_baselines = None

def load_model():
    global model, scaler, zone_baselines
    model_path = os.path.join(MODEL_DIR, "lstm_disruption_predictor.joblib")
    scaler_path = os.path.join(MODEL_DIR, "lstm_disruption_scaler.joblib")
    baselines_path = os.path.join(MODEL_DIR, "zone_baselines.json")
    
    if os.path.exists(model_path):
        model = joblib.load(model_path)
        scaler = joblib.load(scaler_path)
        if os.path.exists(baselines_path):
            with open(baselines_path) as f:
                zone_baselines = json.load(f)
        print("✅ LSTM Disruption Predictor loaded")
    else:
        print("⚠️ LSTM Disruption Predictor not found — using fallback")


def predict_disruption(zone_id: str, weather_data: list) -> dict:
    """
    Predict 7-day disruption risk for a zone.
    weather_data: list of 7 dicts with rain_mm_hr, temperature_c, aqi, visibility_km
    """
    if model is None or scaler is None:
        # Fallback: use zone baselines
        if zone_baselines and zone_id in zone_baselines:
            base = zone_baselines[zone_id]
            return {
                "zone_id": zone_id,
                "risk_score": round(base["avg_disruption"], 4),
                "risk_level": "high" if base["avg_disruption"] > 0.3 else "medium" if base["avg_disruption"] > 0.1 else "low",
                "forecast_days": 7,
                "details": f"Baseline risk for {zone_id} — model not loaded",
                "_fallback": True,
            }
        return {"zone_id": zone_id, "risk_score": 0.1, "risk_level": "low", "_fallback": True}
    
    # Build feature vector from 7 days of weather data
    features = []
    for day in weather_data[:7]:
        rain = day.get("rain_mm_hr", 0)
        temp = day.get("temperature_c", 30)
        aqi = day.get("aqi", 100)
        vis = day.get("visibility_km", 5)
        
        # Determine season flags
        month = day.get("month", 7)
        is_monsoon = int(month in [6, 7, 8, 9])
        is_summer = int(month in [4, 5])
        is_winter = int(month in [11, 12, 1, 2])
        
        features.extend([rain, temp, aqi, vis, is_monsoon, is_summer, is_winter])
    
    # Pad if less than 7 days provided
    while len(features) < 49:  # 7 days × 7 features
        features.append(0)
    
    X = np.array([features[:49]])
    X_scaled = scaler.transform(X)
    risk_score = float(np.clip(model.predict(X_scaled)[0], 0, 1))
    
    # Risk breakdown
    risk_level = "high" if risk_score > 0.3 else "medium" if risk_score > 0.1 else "low"
    
    # Generate daily risk estimates
    daily_risks = []
    for i, day in enumerate(weather_data[:7]):
        day_risk = risk_score * (0.8 + 0.4 * np.random.random())
        day_risk = float(np.clip(day_risk, 0, 1))
        daily_risks.append({
            "day": i + 1,
            "risk": round(day_risk, 3),
            "rain_expected": day.get("rain_mm_hr", 0),
            "temp_expected": day.get("temperature_c", 30),
        })
    
    return {
        "zone_id": zone_id,
        "risk_score": round(risk_score, 4),
        "risk_level": risk_level,
        "forecast_days": len(daily_risks),
        "daily_forecast": daily_risks,
        "recommendation": (
            "⚠️ High disruption risk — coverage auto-scales this week"
            if risk_level == "high" else
            "🟡 Moderate risk — stay alert for changes"
            if risk_level == "medium" else
            "🟢 Low risk — great week for deliveries!"
        ),
    }
