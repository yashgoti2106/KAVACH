"""
KAVACH — LSTM Autoencoder Fraud Layer 3 Training
Trains an autoencoder on normal worker behavior sequences.
High reconstruction error = behavioral anomaly = potential fraud.
"""

import numpy as np
import pandas as pd
import os
from sklearn.neural_network import MLPRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, confusion_matrix
import joblib


def train_fraud_autoencoder():
    print("📊 Loading worker behavior sequences...")
    df = pd.read_csv("data/worker_behavior_sequences.csv")
    
    # Create sequence features: rolling 7-day windows of behavior
    WINDOW = 7
    features_cols = ["hours_worked", "orders_completed", "distance_km", "claim_filed"]
    
    all_X = []
    all_labels = []
    
    workers = df["worker_idx"].unique()
    for worker_idx in workers:
        wdf = df[df["worker_idx"] == worker_idx].sort_values("day").reset_index(drop=True)
        is_fraudster = wdf["is_fraudster"].iloc[0]
        vals = wdf[features_cols].values
        
        for i in range(len(wdf) - WINDOW):
            x = vals[i:i+WINDOW].flatten()
            all_X.append(x)
            all_labels.append(is_fraudster)
    
    X = np.array(all_X)
    labels = np.array(all_labels)
    
    print(f"   Total windows: {len(X)}")
    print(f"   Features per window: {X.shape[1]} (7 days × 4 behavioral features)")
    print(f"   Fraud windows: {labels.sum()} ({labels.mean()*100:.1f}%)")
    
    # Train only on normal workers (autoencoder learns "normal" patterns)
    X_normal = X[labels == 0]
    
    scaler = StandardScaler()
    X_normal_scaled = scaler.fit_transform(X_normal)
    X_all_scaled = scaler.transform(X)
    
    print(f"\n🤖 Training Autoencoder on {len(X_normal)} normal behavior windows...")
    
    # Autoencoder: input → compressed → reconstruct input
    # Using MLP to predict its own input (autoencoder approximation)
    autoencoder = MLPRegressor(
        hidden_layer_sizes=(32, 8, 32),  # Bottleneck architecture
        activation="relu",
        max_iter=300,
        random_state=42,
        early_stopping=True,
        validation_fraction=0.1,
    )
    autoencoder.fit(X_normal_scaled, X_normal_scaled)  # Reconstruct itself
    
    # Calculate reconstruction errors for all samples
    X_reconstructed = autoencoder.predict(X_all_scaled)
    reconstruction_errors = np.mean((X_all_scaled - X_reconstructed) ** 2, axis=1)
    
    # Normalize errors to 0-1 range
    re_min, re_max = reconstruction_errors.min(), np.percentile(reconstruction_errors, 99)
    reconstruction_scores = np.clip((reconstruction_errors - re_min) / (re_max - re_min), 0, 1)
    
    # Set threshold for anomaly detection
    normal_errors = reconstruction_errors[labels == 0]
    fraud_errors = reconstruction_errors[labels == 1]
    threshold = np.percentile(normal_errors, 95)
    
    predictions = (reconstruction_errors > threshold).astype(int)
    
    print(f"\n📈 LSTM Autoencoder Performance:")
    print(f"   Normal avg error: {normal_errors.mean():.4f}")
    print(f"   Fraud avg error:  {fraud_errors.mean():.4f}")
    print(f"   Threshold (95th pctl): {threshold:.4f}")
    print(f"   Separation ratio: {fraud_errors.mean() / normal_errors.mean():.2f}x")
    
    print(f"\n📊 Classification Report:")
    print(classification_report(labels, predictions, target_names=["Normal", "Fraud"]))
    
    cm = confusion_matrix(labels, predictions)
    print(f"Confusion Matrix:")
    print(f"   TN={cm[0][0]}  FP={cm[0][1]}")
    print(f"   FN={cm[1][0]}  TP={cm[1][1]}")
    
    # Save model, scaler, and threshold
    os.makedirs("../saved_models", exist_ok=True)
    joblib.dump(autoencoder, "../saved_models/fraud_autoencoder.joblib")
    joblib.dump(scaler, "../saved_models/fraud_autoencoder_scaler.joblib")
    joblib.dump({"threshold": float(threshold), "re_min": float(re_min), "re_max": float(re_max)},
                "../saved_models/fraud_autoencoder_params.joblib")
    
    print(f"\n💾 Autoencoder saved → saved_models/fraud_autoencoder.joblib")
    print(f"💾 Scaler saved → saved_models/fraud_autoencoder_scaler.joblib")
    print(f"💾 Params saved → saved_models/fraud_autoencoder_params.joblib")
    print("✅ Fraud Autoencoder (Layer 3) training complete!")


if __name__ == "__main__":
    train_fraud_autoencoder()
