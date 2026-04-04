"""
KAVACH — Synthetic Data Generator
Generates realistic training data for XGBoost premium model and Isolation Forest fraud detection.
"""

import pandas as pd
import numpy as np
import os
import json

np.random.seed(42)

# ── Zone definitions (real Indian delivery zones) ──────────────────────────────

ZONES = [
    {"zone_id": "BLR-KRM", "city": "Bengaluru", "area": "Koramangala", "base_flood_risk": 0.6, "base_aqi": 80, "base_heat": 32},
    {"zone_id": "BLR-INR", "city": "Bengaluru", "area": "Indiranagar", "base_flood_risk": 0.5, "base_aqi": 75, "base_heat": 31},
    {"zone_id": "BLR-WHT", "city": "Bengaluru", "area": "Whitefield", "base_flood_risk": 0.7, "base_aqi": 90, "base_heat": 33},
    {"zone_id": "MUM-DRV", "city": "Mumbai", "area": "Dharavi", "base_flood_risk": 0.85, "base_aqi": 110, "base_heat": 34},
    {"zone_id": "MUM-AND", "city": "Mumbai", "area": "Andheri", "base_flood_risk": 0.75, "base_aqi": 100, "base_heat": 33},
    {"zone_id": "MUM-BDR", "city": "Mumbai", "area": "Bandra", "base_flood_risk": 0.65, "base_aqi": 95, "base_heat": 33},
    {"zone_id": "DEL-NOI", "city": "Delhi NCR", "area": "Noida Sec 18", "base_flood_risk": 0.4, "base_aqi": 280, "base_heat": 40},
    {"zone_id": "DEL-CP",  "city": "Delhi NCR", "area": "Connaught Place", "base_flood_risk": 0.35, "base_aqi": 260, "base_heat": 39},
    {"zone_id": "DEL-GGN", "city": "Delhi NCR", "area": "Gurgaon", "base_flood_risk": 0.5, "base_aqi": 300, "base_heat": 41},
    {"zone_id": "HYD-HIB", "city": "Hyderabad", "area": "HITEC City", "base_flood_risk": 0.55, "base_aqi": 85, "base_heat": 36},
    {"zone_id": "CHN-T-NAG", "city": "Chennai", "area": "T. Nagar", "base_flood_risk": 0.8, "base_aqi": 70, "base_heat": 35},
    {"zone_id": "PUN-KTH", "city": "Pune", "area": "Kothrud", "base_flood_risk": 0.45, "base_aqi": 65, "base_heat": 31},
]


def generate_premium_data(n_samples=5000):
    """Generate training data for XGBoost premium pricing model."""
    records = []

    for _ in range(n_samples):
        zone = np.random.choice(ZONES)

        # Zone risk features (with seasonal variation)
        season = np.random.choice(["monsoon", "summer", "winter", "normal"], p=[0.3, 0.25, 0.2, 0.25])
        season_multiplier = {"monsoon": 1.5, "summer": 1.3, "winter": 1.1, "normal": 1.0}[season]

        zone_flood_risk = min(1.0, zone["base_flood_risk"] * season_multiplier * np.random.uniform(0.8, 1.2))
        zone_aqi_avg = max(0, zone["base_aqi"] * season_multiplier * np.random.uniform(0.7, 1.3))
        zone_heat_index = max(20, zone["base_heat"] * (1.2 if season == "summer" else 1.0) * np.random.uniform(0.9, 1.1))

        # Weather forecast features
        forecast_rain_7d = max(0, np.random.exponential(15) * zone_flood_risk * season_multiplier)  # mm
        forecast_max_temp = zone_heat_index + np.random.normal(0, 3)

        # Worker features
        worker_daily_hours = np.random.uniform(4, 14)
        platform_demand_score = np.random.uniform(0.3, 1.0)
        trust_score = np.random.uniform(0.3, 1.0)
        weeks_active = np.random.randint(1, 104)

        # Calculate target premium (₹29–₹79) based on risk formula
        base_premium = 29
        risk_score = (
            zone_flood_risk * 15 +
            (zone_aqi_avg / 500) * 10 +
            ((zone_heat_index - 25) / 20) * 8 +
            (forecast_rain_7d / 50) * 12 +
            (worker_daily_hours / 14) * 6 -
            trust_score * 8 +
            np.random.normal(0, 3)  # noise
        )
        premium = np.clip(base_premium + risk_score, 29, 79)

        records.append({
            "zone_id": zone["zone_id"],
            "city": zone["city"],
            "season": season,
            "zone_flood_risk": round(zone_flood_risk, 3),
            "zone_aqi_avg": round(zone_aqi_avg, 1),
            "zone_heat_index": round(zone_heat_index, 1),
            "forecast_rain_7d_mm": round(forecast_rain_7d, 1),
            "forecast_max_temp": round(forecast_max_temp, 1),
            "worker_daily_hours": round(worker_daily_hours, 1),
            "platform_demand_score": round(platform_demand_score, 3),
            "trust_score": round(trust_score, 3),
            "weeks_active": weeks_active,
            "premium_amount": round(premium, 2),
        })

    df = pd.DataFrame(records)
    return df


def generate_fraud_data(n_samples=3000):
    """Generate training data for Isolation Forest fraud detection."""
    records = []

    for _ in range(n_samples):
        is_fraud = np.random.random() < 0.08  # 8% fraud rate

        if is_fraud:
            # Fraudulent claim patterns
            claim_hour = np.random.choice([3, 4, 5, 14, 15])  # unusual hours
            usual_start_hour = np.random.randint(17, 22)  # usually evening worker
            hours_deviation = abs(claim_hour - usual_start_hour)  # large deviation
            claim_frequency_30d = np.random.randint(5, 15)  # too many claims
            zone_match = np.random.choice([0, 1], p=[0.6, 0.4])  # often wrong zone
            gps_distance_from_usual_km = np.random.uniform(5, 25)  # far from usual
            active_orders_during_claim = np.random.choice([0, 1, 2], p=[0.3, 0.4, 0.3])  # sometimes has orders
            zone_claim_rate = np.random.uniform(0.01, 0.15)  # low zone claim rate (others didnt claim)
            time_since_last_claim_days = np.random.randint(1, 5)  # very recent
            worker_daily_hours = np.random.uniform(2, 6)  # low hours
        else:
            # Normal claim patterns
            usual_start_hour = np.random.randint(10, 20)
            claim_hour = usual_start_hour + np.random.randint(-2, 3)
            hours_deviation = abs(claim_hour - usual_start_hour)
            claim_frequency_30d = np.random.randint(0, 4)
            zone_match = np.random.choice([0, 1], p=[0.05, 0.95])
            gps_distance_from_usual_km = np.random.uniform(0, 3)
            active_orders_during_claim = 0  # no orders during genuine disruption
            zone_claim_rate = np.random.uniform(0.4, 0.95)  # most of zone claimed
            time_since_last_claim_days = np.random.randint(7, 90)
            worker_daily_hours = np.random.uniform(6, 14)

        records.append({
            "claim_hour": claim_hour,
            "usual_start_hour": usual_start_hour,
            "hours_deviation": hours_deviation,
            "claim_frequency_30d": claim_frequency_30d,
            "zone_match": zone_match,
            "gps_distance_from_usual_km": round(gps_distance_from_usual_km, 2),
            "active_orders_during_claim": active_orders_during_claim,
            "zone_claim_rate": round(zone_claim_rate, 3),
            "time_since_last_claim_days": time_since_last_claim_days,
            "worker_daily_hours": round(worker_daily_hours, 1),
            "is_fraud": int(is_fraud),
        })

    df = pd.DataFrame(records)
    return df


def generate_workers_data(n_workers=500):
    """Generate worker profiles for the database seed."""
    workers = []
    first_names = ["Ravi", "Amit", "Suresh", "Meena", "Priya", "Arjun", "Deepak", "Vijay", "Rajesh",
                   "Sunita", "Kiran", "Mohan", "Lakshmi", "Ganesh", "Rahul", "Pooja", "Sanjay",
                   "Anita", "Mahesh", "Neha", "Arun", "Geeta", "Ramesh", "Kavita", "Dinesh"]
    last_names = ["Kumar", "Sharma", "Patel", "Singh", "Yadav", "Verma", "Gupta", "Joshi",
                  "Reddy", "Nair", "Pillai", "Das", "Mishra", "Thakur", "Chauhan", "Pandey"]

    for i in range(n_workers):
        zone = np.random.choice(ZONES)
        workers.append({
            "worker_id": f"WKR-{i+1:05d}",
            "name": f"{np.random.choice(first_names)} {np.random.choice(last_names)}",
            "phone": f"+91{np.random.randint(70000, 99999)}{np.random.randint(10000, 99999)}",
            "zone_id": zone["zone_id"],
            "city": zone["city"],
            "area": zone["area"],
            "platform": np.random.choice(["Zomato", "Swiggy", "Both"], p=[0.4, 0.4, 0.2]),
            "avg_daily_hours": round(np.random.uniform(6, 14), 1),
            "monthly_earnings": int(np.random.uniform(12000, 28000)),
            "trust_score": round(np.random.uniform(0.3, 1.0), 3),
            "weeks_active": np.random.randint(1, 104),
            "plan": np.random.choice(["Shield Lite", "Shield Core", "Shield Max"], p=[0.3, 0.5, 0.2]),
        })

    return pd.DataFrame(workers)


if __name__ == "__main__":
    data_dir = os.path.join(os.path.dirname(__file__), "data")
    os.makedirs(data_dir, exist_ok=True)

    print("🔧 Generating synthetic premium training data...")
    premium_df = generate_premium_data(5000)
    premium_df.to_csv(os.path.join(data_dir, "premium_training.csv"), index=False)
    print(f"   ✅ {len(premium_df)} samples → data/premium_training.csv")
    print(f"   Premium range: ₹{premium_df['premium_amount'].min():.0f} – ₹{premium_df['premium_amount'].max():.0f}")
    print(f"   Mean: ₹{premium_df['premium_amount'].mean():.1f}")

    print("\n🔧 Generating synthetic fraud detection data...")
    fraud_df = generate_fraud_data(3000)
    fraud_df.to_csv(os.path.join(data_dir, "fraud_training.csv"), index=False)
    fraud_count = fraud_df["is_fraud"].sum()
    print(f"   ✅ {len(fraud_df)} samples → data/fraud_training.csv")
    print(f"   Fraud cases: {fraud_count} ({fraud_count/len(fraud_df)*100:.1f}%)")

    print("\n🔧 Generating worker profiles...")
    workers_df = generate_workers_data(500)
    workers_df.to_csv(os.path.join(data_dir, "workers.csv"), index=False)
    print(f"   ✅ {len(workers_df)} workers → data/workers.csv")
    print(f"   Zones: {workers_df['zone_id'].nunique()}")
    print(f"   Cities: {', '.join(workers_df['city'].unique())}")

    # Save zone definitions as JSON
    with open(os.path.join(data_dir, "zones.json"), "w") as f:
        json.dump(ZONES, f, indent=2)
    print(f"\n   ✅ {len(ZONES)} zones → data/zones.json")

    print("\n✅ All synthetic data generated successfully!")
