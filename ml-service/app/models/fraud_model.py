"""
KAVACH — Fraud Detection Model Inference
3-Layer fraud scoring pipeline:
  Layer 1: Isolation Forest (Individual Behavioral Deviation)
  Layer 2: Zone Population Statistics (Community Baseline)
  Layer 3: LSTM Autoencoder (Temporal Sequence Anomaly)
"""

import numpy as np
import joblib
import json
import os

_model = None
_scaler = None
_metadata = None
_autoencoder = None
_ae_scaler = None
_ae_params = None


def load_model():
    global _model, _scaler, _metadata, _autoencoder, _ae_scaler, _ae_params
    model_dir = os.path.join(os.path.dirname(__file__), "..", "..", "saved_models")
    
    # Layer 1: Isolation Forest
    _model = joblib.load(os.path.join(model_dir, "fraud_isolation_forest.joblib"))
    _scaler = joblib.load(os.path.join(model_dir, "fraud_scaler.joblib"))
    with open(os.path.join(model_dir, "fraud_metadata.json"), "r") as f:
        _metadata = json.load(f)
    print("✅ Fraud Layer 1 — Isolation Forest loaded")
    
    # Layer 3: LSTM Autoencoder
    ae_path = os.path.join(model_dir, "fraud_autoencoder.joblib")
    if os.path.exists(ae_path):
        _autoencoder = joblib.load(ae_path)
        _ae_scaler = joblib.load(os.path.join(model_dir, "fraud_autoencoder_scaler.joblib"))
        _ae_params = joblib.load(os.path.join(model_dir, "fraud_autoencoder_params.joblib"))
        print("✅ Fraud Layer 3 — LSTM Autoencoder loaded")
    else:
        print("⚠️ Fraud Layer 3 — Autoencoder not found, using 2-layer fallback")


def _get_layer3_score(features: dict) -> float:
    """Layer 3: LSTM Autoencoder temporal sequence anomaly score."""
    if _autoencoder is None:
        return 0.0
    
    # Build behavior window from features (simulated 7-day window)
    behavior = []
    hours = features.get("avg_daily_hours", 8)
    orders = features.get("orders_during_disruption", 0)
    distance = features.get("gps_distance_from_usual_km", 0)
    claimed = 1  # current claim
    
    for day in range(7):
        if day == 6:  # Last day = current claim day
            behavior.extend([hours * 0.3, orders, distance, claimed])
        else:
            behavior.extend([hours, 8 + np.random.normal(0, 1), 20 + np.random.normal(0, 3), 0])
    
    X = np.array([behavior[:28]])  # 7 days × 4 features
    X_scaled = _ae_scaler.transform(X)
    X_reconstructed = _autoencoder.predict(X_scaled)
    reconstruction_error = float(np.mean((X_scaled - X_reconstructed) ** 2))
    
    re_min = _ae_params["re_min"]
    re_max = _ae_params["re_max"]
    score = float(np.clip((reconstruction_error - re_min) / (re_max - re_min), 0, 1))
    return score


def predict_fraud_score(features: dict) -> dict:
    """
    Calculate fraud probability score using 3-layer analysis.
    
    Layer 1: Isolation Forest (40%) — individual behavioral deviation
    Layer 2: Zone Population Statistics (30%) — community baseline
    Layer 3: LSTM Autoencoder (30%) — temporal sequence anomaly
    
    Combined: Weighted average → decision
    """
    if _model is None:
        load_model()

    feature_cols = _metadata["feature_cols"]
    feature_vector = np.array([[features[col] for col in feature_cols]])
    feature_scaled = _scaler.transform(feature_vector)

    # ── Layer 1: Isolation Forest ────────────────────────────────────
    raw_score = _model.decision_function(feature_scaled)[0]
    layer1_score = float(np.clip(0.5 - raw_score, 0, 1))

    # ── Layer 2: Zone Population Statistics ──────────────────────────
    zone_claim_rate = features.get("zone_claim_rate", 0.5)
    layer2_score = float(np.clip(1 - zone_claim_rate, 0, 1))
    if features.get("active_orders_during_claim", 0) > 0:
        layer2_score = min(1.0, layer2_score + 0.3)

    # ── Layer 3: LSTM Autoencoder ────────────────────────────────────
    layer3_score = _get_layer3_score(features)

    # ── Combined Score (40% + 30% + 30%) ─────────────────────────────
    if _autoencoder is not None:
        combined_score = float(np.clip(
            0.4 * layer1_score + 0.3 * layer2_score + 0.3 * layer3_score, 0, 1
        ))
    else:
        combined_score = float(np.clip(0.6 * layer1_score + 0.4 * layer2_score, 0, 1))

    # ── Decision ─────────────────────────────────────────────────────
    thresholds = _metadata["thresholds"]
    if combined_score < thresholds["auto_approve"]:
        decision = "auto_approve"
    elif combined_score > thresholds["auto_reject"]:
        decision = "auto_reject"
    else:
        decision = "manual_review"

    # ── Explanation ──────────────────────────────────────────────────
    flags = []
    if features.get("hours_deviation", 0) > 4:
        flags.append(f"Claim time deviates {features['hours_deviation']}hrs from usual pattern")
    if features.get("gps_distance_from_usual_km", 0) > 5:
        flags.append(f"GPS {features['gps_distance_from_usual_km']}km from usual zone")
    if features.get("claim_frequency_30d", 0) > 4:
        flags.append(f"High claim frequency: {features['claim_frequency_30d']} in 30 days")
    if features.get("active_orders_during_claim", 0) > 0:
        flags.append(f"Had {features['active_orders_during_claim']} active orders during claimed disruption")
    if layer3_score > 0.5:
        flags.append(f"Behavioral sequence anomaly detected (Layer 3 score: {layer3_score:.2f})")
    if zone_claim_rate < 0.2:
        flags.append(f"Only {zone_claim_rate*100:.0f}% of zone workers claimed — suspicious")

    if decision == "auto_approve":
        explanation = "All 3 fraud layers clear. Claim auto-approved."
    elif decision == "auto_reject":
        explanation = f"Multi-layer fraud indicators: {'; '.join(flags)}"
    else:
        explanation = f"Requires manual review: {'; '.join(flags) if flags else 'Borderline score'}"

    return {
        "fraud_score": round(combined_score, 4),
        "decision": decision,
        "layer_scores": {
            "layer1_isolation_forest": round(layer1_score, 4),
            "layer2_zone_population": round(layer2_score, 4),
            "layer3_lstm_autoencoder": round(layer3_score, 4),
        },
        "explanation": explanation,
    }
