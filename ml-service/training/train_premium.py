"""
KAVACH — XGBoost Premium Model Training
Trains a dynamic premium pricing model that outputs ₹29–₹79 based on risk factors.
"""

import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib
import os


def train_premium_model():
    data_dir = os.path.join(os.path.dirname(__file__), "data")
    model_dir = os.path.join(os.path.dirname(__file__), "..", "saved_models")
    os.makedirs(model_dir, exist_ok=True)

    print("📊 Loading premium training data...")
    df = pd.read_csv(os.path.join(data_dir, "premium_training.csv"))
    print(f"   Samples: {len(df)}")

    # Feature columns
    feature_cols = [
        "zone_flood_risk",
        "zone_aqi_avg",
        "zone_heat_index",
        "forecast_rain_7d_mm",
        "forecast_max_temp",
        "worker_daily_hours",
        "platform_demand_score",
        "trust_score",
        "weeks_active",
    ]

    # Encode season as numeric
    season_map = {"normal": 0, "winter": 1, "summer": 2, "monsoon": 3}
    df["season_encoded"] = df["season"].map(season_map)
    feature_cols.append("season_encoded")

    X = df[feature_cols]
    y = df["premium_amount"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    print("\n🤖 Training XGBoost Regressor...")
    model = xgb.XGBRegressor(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        reg_alpha=0.1,
        reg_lambda=1.0,
        random_state=42,
    )

    model.fit(
        X_train, y_train,
        eval_set=[(X_test, y_test)],
        verbose=False,
    )

    # Evaluate
    y_pred = model.predict(X_test)
    y_pred_clipped = np.clip(y_pred, 29, 79)
    mae = mean_absolute_error(y_test, y_pred_clipped)
    r2 = r2_score(y_test, y_pred_clipped)

    print(f"\n📈 Model Performance:")
    print(f"   MAE: ₹{mae:.2f}")
    print(f"   R² Score: {r2:.4f}")
    print(f"   Predictions range: ₹{y_pred_clipped.min():.0f} – ₹{y_pred_clipped.max():.0f}")

    # Feature importance
    print(f"\n📊 Feature Importance:")
    importances = model.feature_importances_
    for feat, imp in sorted(zip(feature_cols, importances), key=lambda x: -x[1]):
        print(f"   {feat}: {imp:.3f}")

    # Save model + metadata
    model_path = os.path.join(model_dir, "premium_xgb.joblib")
    joblib.dump(model, model_path)
    print(f"\n💾 Model saved → {model_path}")

    # Save feature column list for inference
    metadata = {
        "feature_cols": feature_cols,
        "season_map": season_map,
        "mae": float(mae),
        "r2": float(r2),
        "premium_range": [29, 79],
    }
    import json
    with open(os.path.join(model_dir, "premium_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print("✅ Premium model training complete!")
    return model


if __name__ == "__main__":
    train_premium_model()
