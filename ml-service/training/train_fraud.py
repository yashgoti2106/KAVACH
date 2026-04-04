"""
KAVACH — Isolation Forest Fraud Detection Training
Trains a fraud detection model using Isolation Forest for behavioral anomaly detection.
This is Layer 1 of the 3-layer fraud scoring pipeline.
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, confusion_matrix
import joblib
import json
import os


def train_fraud_model():
    data_dir = os.path.join(os.path.dirname(__file__), "data")
    model_dir = os.path.join(os.path.dirname(__file__), "..", "saved_models")
    os.makedirs(model_dir, exist_ok=True)

    print("📊 Loading fraud training data...")
    df = pd.read_csv(os.path.join(data_dir, "fraud_training.csv"))
    print(f"   Samples: {len(df)}")
    print(f"   Fraud: {df['is_fraud'].sum()} ({df['is_fraud'].mean()*100:.1f}%)")
    print(f"   Normal: {(1 - df['is_fraud']).sum()}")

    feature_cols = [
        "hours_deviation",
        "claim_frequency_30d",
        "zone_match",
        "gps_distance_from_usual_km",
        "active_orders_during_claim",
        "zone_claim_rate",
        "time_since_last_claim_days",
        "worker_daily_hours",
    ]

    X = df[feature_cols]
    y_true = df["is_fraud"]

    # Scale features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    print("\n🤖 Training Isolation Forest...")
    model = IsolationForest(
        n_estimators=200,
        contamination=0.08,  # matches our synthetic fraud rate
        max_samples="auto",
        max_features=1.0,
        random_state=42,
        n_jobs=-1,
    )

    model.fit(X_scaled)

    # Get anomaly scores (-1 = anomaly, 1 = normal)
    raw_scores = model.decision_function(X_scaled)
    predictions = model.predict(X_scaled)  # -1 = anomaly, 1 = normal

    # Convert to fraud probability (0–1 scale, higher = more suspicious)
    # decision_function returns negative for anomalies, positive for normal
    # We normalize to [0, 1] where 1 = most suspicious
    fraud_scores = 1 - (raw_scores - raw_scores.min()) / (raw_scores.max() - raw_scores.min())

    # Evaluate using our 3-tier threshold system
    y_pred_auto_approve = (fraud_scores < 0.3).astype(int)  # auto-approve
    y_pred_fraud = (fraud_scores > 0.7).astype(int)  # auto-reject
    y_pred_review = ((fraud_scores >= 0.3) & (fraud_scores <= 0.7)).astype(int)  # manual review

    print(f"\n📈 Fraud Score Distribution:")
    print(f"   Auto-approve (score < 0.3): {y_pred_auto_approve.sum()} ({y_pred_auto_approve.mean()*100:.1f}%)")
    print(f"   Manual review (0.3–0.7):    {y_pred_review.sum()} ({y_pred_review.mean()*100:.1f}%)")
    print(f"   Auto-reject (score > 0.7):  {y_pred_fraud.sum()} ({y_pred_fraud.mean()*100:.1f}%)")

    # Classification report (mapping -1 → fraud, 1 → normal)
    y_pred_binary = (predictions == -1).astype(int)
    print(f"\n📊 Classification Report:")
    print(classification_report(y_true, y_pred_binary, target_names=["Normal", "Fraud"]))

    # Confusion Matrix
    cm = confusion_matrix(y_true, y_pred_binary)
    print(f"Confusion Matrix:")
    print(f"   TN={cm[0][0]}  FP={cm[0][1]}")
    print(f"   FN={cm[1][0]}  TP={cm[1][1]}")

    # Save model + scaler
    model_path = os.path.join(model_dir, "fraud_isolation_forest.joblib")
    scaler_path = os.path.join(model_dir, "fraud_scaler.joblib")
    joblib.dump(model, model_path)
    joblib.dump(scaler, scaler_path)
    print(f"\n💾 Model saved → {model_path}")
    print(f"💾 Scaler saved → {scaler_path}")

    # Save metadata
    metadata = {
        "feature_cols": feature_cols,
        "thresholds": {
            "auto_approve": 0.3,
            "manual_review": [0.3, 0.7],
            "auto_reject": 0.7,
        },
        "contamination": 0.08,
        "score_range": [0, 1],
    }
    with open(os.path.join(model_dir, "fraud_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print("✅ Fraud detection model training complete!")
    return model, scaler


if __name__ == "__main__":
    train_fraud_model()
