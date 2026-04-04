"""
KAVACH — Parametric Trigger Evaluation
Rule-based trigger engine for 6 automated parametric events.
No ML model needed — these are threshold-based triggers with cross-validation logic.
"""


# Trigger threshold definitions
TRIGGERS = {
    "heavy_rain": {
        "name": "Heavy Rain Alert",
        "emoji": "🌧️",
        "condition": "Rainfall ≥ 15mm/hr sustained for 45+ minutes",
        "threshold_value": 15,    # mm/hr
        "threshold_duration": 0.75,  # hours (45 min)
        "payout_range": [250, 400],
        "confidence": 0.94,
    },
    "extreme_heat": {
        "name": "Extreme Heat Index",
        "emoji": "🌡️",
        "condition": "Feels-like temperature ≥ 45°C for 3+ consecutive hours",
        "threshold_value": 45,    # °C
        "threshold_duration": 3,  # hours
        "payout_range": [150, 300],
        "confidence": 0.89,
    },
    "severe_aqi": {
        "name": "Severe AQI Pollution",
        "emoji": "🏭",
        "condition": "AQI > 400 (Severe category) for 4+ hours",
        "threshold_value": 400,   # AQI
        "threshold_duration": 4,  # hours
        "payout_range": [200, 350],
        "confidence": 0.91,
    },
    "curfew_strike": {
        "name": "Government Curfew / Strike",
        "emoji": "🚧",
        "condition": "Declared zone closure, Section 144, or verified labor strike",
        "threshold_value": 1,     # binary (1 = active)
        "threshold_duration": 0,  # immediate
        "payout_range": [300, 500],
        "confidence": 0.97,
    },
    "app_downtime": {
        "name": "Platform App Downtime",
        "emoji": "📵",
        "condition": "App unavailable > 2 continuous hours in region",
        "threshold_value": 1,     # binary (1 = down)
        "threshold_duration": 2,  # hours
        "payout_range": [100, 200],
        "confidence": 0.99,
    },
    "dense_fog": {
        "name": "Dense Fog Alert",
        "emoji": "🌫️",
        "condition": "Visibility < 50m sustained for 3+ hours",
        "threshold_value": 50,    # meters (trigger if BELOW this)
        "threshold_duration": 3,  # hours
        "payout_range": [150, 250],
        "confidence": 0.92,
        "inverted": True,  # triggers when value is BELOW threshold
    },
}


def evaluate_trigger(trigger_type: str, current_value: float, duration_hours: float, zone_id: str = "") -> dict:
    """
    Evaluate whether a parametric trigger condition is met.
    
    Args:
        trigger_type: One of the TRIGGERS keys
        current_value: Current reading (rainfall mm/hr, temp °C, AQI, visibility m, etc.)
        duration_hours: How long the condition has been sustained
        zone_id: Zone identifier for logging
        
    Returns:
        dict with triggered (bool), payout_range, confidence, details
    """
    if trigger_type not in TRIGGERS:
        return {
            "triggered": False,
            "trigger_type": trigger_type,
            "payout_range": [0, 0],
            "confidence": 0,
            "details": f"Unknown trigger type: {trigger_type}",
        }

    trigger = TRIGGERS[trigger_type]
    
    # Check if condition is met
    is_inverted = trigger.get("inverted", False)
    
    if is_inverted:
        # For fog: triggers when value is BELOW threshold
        value_met = current_value < trigger["threshold_value"]
    elif trigger_type in ("curfew_strike", "app_downtime"):
        # Binary triggers
        value_met = current_value >= 1
    else:
        # Normal: triggers when value exceeds threshold
        value_met = current_value >= trigger["threshold_value"]
    
    duration_met = duration_hours >= trigger["threshold_duration"]
    triggered = value_met and duration_met

    # Build details
    if triggered:
        details = (
            f"{trigger['emoji']} {trigger['name']} TRIGGERED in zone {zone_id}. "
            f"Reading: {current_value} (threshold: {trigger['threshold_value']}), "
            f"Duration: {duration_hours}h (min: {trigger['threshold_duration']}h). "
            f"Payout: ₹{trigger['payout_range'][0]}–₹{trigger['payout_range'][1]}/day."
        )
    else:
        reasons = []
        if not value_met:
            if is_inverted:
                reasons.append(f"value {current_value} ≥ threshold {trigger['threshold_value']}")
            else:
                reasons.append(f"value {current_value} < threshold {trigger['threshold_value']}")
        if not duration_met:
            reasons.append(f"duration {duration_hours}h < required {trigger['threshold_duration']}h")
        details = f"{trigger['name']}: NOT triggered — {', '.join(reasons)}."

    return {
        "triggered": triggered,
        "trigger_type": trigger_type,
        "payout_range": trigger["payout_range"],
        "confidence": trigger["confidence"],
        "details": details,
    }
