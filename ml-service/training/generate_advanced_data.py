"""
KAVACH — LSTM Disruption Predictor (Model 2)
Generates synthetic time-series weather data and trains an LSTM model
to forecast 7-day zone-level disruption risk.
"""

import numpy as np
import pandas as pd
import os
import json

def generate_weather_timeseries(n_zones=12, n_days=365):
    """Generate 365 days of synthetic weather data for each zone."""
    np.random.seed(42)
    
    zones = {
        "BLR-KRM": {"base_rain": 5, "base_temp": 28, "base_aqi": 60, "monsoon_mult": 4.0},
        "BLR-INR": {"base_rain": 4, "base_temp": 27, "base_aqi": 55, "monsoon_mult": 3.5},
        "BLR-WHT": {"base_rain": 6, "base_temp": 28, "base_aqi": 65, "monsoon_mult": 4.5},
        "MUM-DRV": {"base_rain": 8, "base_temp": 30, "base_aqi": 80, "monsoon_mult": 5.0},
        "MUM-AND": {"base_rain": 7, "base_temp": 30, "base_aqi": 75, "monsoon_mult": 4.5},
        "MUM-BDR": {"base_rain": 6, "base_temp": 29, "base_aqi": 70, "monsoon_mult": 4.0},
        "DEL-NOI": {"base_rain": 3, "base_temp": 32, "base_aqi": 200, "monsoon_mult": 3.0},
        "DEL-CP":  {"base_rain": 3, "base_temp": 33, "base_aqi": 220, "monsoon_mult": 2.5},
        "DEL-GGN": {"base_rain": 3, "base_temp": 34, "base_aqi": 250, "monsoon_mult": 2.5},
        "HYD-HIB": {"base_rain": 4, "base_temp": 33, "base_aqi": 65, "monsoon_mult": 3.0},
        "CHN-T-NAG": {"base_rain": 6, "base_temp": 32, "base_aqi": 50, "monsoon_mult": 4.0},
        "PUN-KTH": {"base_rain": 3, "base_temp": 28, "base_aqi": 55, "monsoon_mult": 3.0},
    }
    
    all_data = []
    
    for zone_id, params in zones.items():
        for day in range(n_days):
            month = (day // 30) % 12 + 1
            
            # Seasonal patterns
            is_monsoon = month in [6, 7, 8, 9]
            is_summer = month in [4, 5]
            is_winter = month in [11, 12, 1, 2]
            
            # Rain (mm/hr peak) - seasonal with random spikes
            rain_base = params["base_rain"] * (params["monsoon_mult"] if is_monsoon else 1.0)
            rain = max(0, rain_base + np.random.normal(0, rain_base * 0.5))
            if np.random.random() < 0.05:  # 5% chance of extreme event
                rain *= 2.5
            
            # Temperature
            temp_mod = 8 if is_summer else (-3 if is_winter else 0)
            temp = params["base_temp"] + temp_mod + np.random.normal(0, 3)
            
            # AQI - worse in winter for Delhi
            aqi_mod = 1.8 if (is_winter and "DEL" in zone_id) else 1.0
            aqi = params["base_aqi"] * aqi_mod + np.random.normal(0, params["base_aqi"] * 0.3)
            aqi = max(20, aqi)
            
            # Visibility (km) - low in fog/smog
            visibility = max(0.01, 10 - (aqi / 80) + np.random.normal(0, 2))
            if is_winter and "DEL" in zone_id and np.random.random() < 0.15:
                visibility = max(0.01, np.random.uniform(0.02, 0.1))  # Dense fog
            
            # Disruption score (target) - combines all factors
            disruption = 0.0
            if rain > 15: disruption += min(0.4, (rain - 15) / 30)
            if temp > 45: disruption += min(0.3, (temp - 45) / 10)
            if aqi > 300: disruption += min(0.3, (aqi - 300) / 200)
            if visibility < 0.05: disruption += 0.3
            disruption = min(1.0, disruption + np.random.normal(0, 0.05))
            disruption = max(0.0, disruption)
            
            all_data.append({
                "zone_id": zone_id,
                "day": day,
                "month": month,
                "rain_mm_hr": round(rain, 2),
                "temperature_c": round(temp, 1),
                "aqi": round(aqi, 0),
                "visibility_km": round(visibility, 2),
                "is_monsoon": int(is_monsoon),
                "is_summer": int(is_summer),
                "is_winter": int(is_winter),
                "disruption_risk": round(disruption, 4),
            })
    
    df = pd.DataFrame(all_data)
    os.makedirs("data", exist_ok=True)
    df.to_csv("data/weather_timeseries.csv", index=False)
    print(f"🌤️ Generated {len(df)} weather records for {len(zones)} zones")
    return df


def generate_news_headlines(n_samples=2000):
    """Generate synthetic news headlines for DistilBERT training."""
    np.random.seed(42)
    
    disruption_templates = [
        "Transport workers strike paralyzes {city} for second day",
        "Heavy rains cause massive waterlogging in {area}, traffic halted",
        "Section 144 imposed in {city} amid protests",
        "Cyclone {name} makes landfall near {city}, all outdoor activity suspended",
        "Bandh called in {city}, public transport shut down",
        "Severe flooding in {area} forces evacuation of thousands",
        "Government announces curfew in {city} following violent protests",
        "Delivery services suspended as {city} faces unprecedented rainfall",
        "AQI hits {aqi} in {city}, government orders all outdoor work to stop",
        "Strike by auto and taxi unions leaves {city} commuters stranded",
        "Bridge collapse in {area} disrupts all traffic movement",
        "Power grid failure hits {city}, mobile networks down for hours",
        "Heatwave emergency declared in {city} as temperatures cross {temp}°C",
        "Schools and offices shut as cyclonic storm approaches {city}",
        "Army deployed in {city} after communal tensions, curfew imposed",
        "Flash floods wash away roads in {area}, rescue operations underway",
        "General strike called by trade unions disrupts life in {city}",
        "Dense fog blankets {city}, flights and trains cancelled",
        "Earthquake tremors felt in {city}, residents rush outdoors",
        "Water crisis deepens in {city}, tanker mafia operations increase",
    ]
    
    normal_templates = [
        "{city} startup raises Rs {amount} crore in Series A funding",
        "New metro line opens in {city}, commuters rejoice",
        "India vs Australia: Bowlers strike early in morning session",
        "Stock market hits record high on strong FII inflows",
        "{city} celebrates annual food festival with celebrity chefs",
        "Zomato reports strong quarterly earnings, stock surges",
        "New flyover inaugurated in {area}, easing traffic congestion",
        "Weather remains pleasant in {city}, ideal for outdoor activities",
        "Tech industry hiring picks up in {city} as demand grows",
        "Cultural festival attracts thousands of visitors to {city}",
        "Swiggy launches new 10-minute delivery service in {city}",
        "Real estate prices stable in {area} market",
        "Electric vehicle adoption grows rapidly in {city}",
        "Monsoon forecast normal this year, says IMD chief",
        "Weekend getaway destinations near {city} see tourist rush",
        "Cricket striker scores double century in test match",
        "Bollywood star spotted at restaurant in {area}",
        "Air quality improves in {city} after rain showers",
        "New hospital opens in {area} with world-class facilities",
        "Marathon runners strike personal bests at {city} event",
    ]
    
    cities = ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Pune", "Noida", "Gurgaon"]
    areas = ["Koramangala", "Dharavi", "Andheri", "HITEC City", "Sector 18", "T. Nagar", "Kothrud", "Connaught Place"]
    cyclone_names = ["Biparjoy", "Mandous", "Tauktae", "Amphan", "Fani"]
    
    data = []
    
    for i in range(n_samples):
        if i < n_samples // 2:
            # Disruption headline
            template = np.random.choice(disruption_templates)
            headline = template.format(
                city=np.random.choice(cities),
                area=np.random.choice(areas),
                name=np.random.choice(cyclone_names),
                aqi=np.random.randint(400, 550),
                temp=np.random.randint(45, 52),
                amount=np.random.randint(10, 500),
            )
            data.append({"headline": headline, "label": 1, "category": "disruption"})
        else:
            # Normal headline
            template = np.random.choice(normal_templates)
            headline = template.format(
                city=np.random.choice(cities),
                area=np.random.choice(areas),
                amount=np.random.randint(5, 200),
            )
            data.append({"headline": headline, "label": 0, "category": "normal"})
    
    np.random.shuffle(data)
    df = pd.DataFrame(data)
    df.to_csv("data/news_headlines.csv", index=False)
    print(f"📰 Generated {len(df)} news headlines (50% disruption, 50% normal)")
    return df


def generate_worker_behavior_sequences(n_workers=500, n_days=90):
    """Generate synthetic worker behavior sequences for LSTM Autoencoder training."""
    np.random.seed(42)
    
    all_sequences = []
    
    for worker_idx in range(n_workers):
        # Worker baseline patterns
        avg_hours = 6 + np.random.random() * 8
        avg_orders = 8 + np.random.random() * 12
        avg_distance = 15 + np.random.random() * 30
        is_fraudster = np.random.random() < 0.08  # 8% fraud rate
        
        for day in range(n_days):
            # Normal behavior with daily variance
            hours = max(0, avg_hours + np.random.normal(0, 1.5))
            orders = max(0, avg_orders + np.random.normal(0, 3))
            distance = max(0, avg_distance + np.random.normal(0, 5))
            claim_today = 0
            
            # Simulate occasional disruptions
            if np.random.random() < 0.03:  # 3% disruption days
                hours *= 0.3
                orders *= 0.2
                claim_today = 1
            
            # Fraudster behavior - anomalous patterns
            if is_fraudster and day > 60 and np.random.random() < 0.15:
                # Fraudster claims during high-activity periods
                claim_today = 1
                # Keep hours/orders normal (unlike genuine disruption)
                hours = avg_hours + np.random.normal(0, 0.5)
                orders = avg_orders + np.random.normal(0, 1)
            
            all_sequences.append({
                "worker_idx": worker_idx,
                "day": day,
                "hours_worked": round(hours, 2),
                "orders_completed": int(orders),
                "distance_km": round(distance, 1),
                "claim_filed": claim_today,
                "is_fraudster": int(is_fraudster),
            })
    
    df = pd.DataFrame(all_sequences)
    df.to_csv("data/worker_behavior_sequences.csv", index=False)
    fraud_workers = df.groupby("worker_idx")["is_fraudster"].first().sum()
    print(f"👤 Generated behavior sequences: {n_workers} workers × {n_days} days")
    print(f"   Fraudsters: {fraud_workers} ({fraud_workers/n_workers*100:.1f}%)")
    return df


if __name__ == "__main__":
    print("\n🔧 Generating LSTM training data...")
    generate_weather_timeseries()
    
    print("\n🔧 Generating DistilBERT training data...")
    generate_news_headlines()
    
    print("\n🔧 Generating LSTM Autoencoder behavioral data...")
    generate_worker_behavior_sequences()
    
    print("\n✅ All additional training data generated!")
