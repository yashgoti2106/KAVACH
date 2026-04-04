/**
 * KAVACH — Async Trigger Poller Service (PostgreSQL + Redis)
 * Polls weather & AQI for all zones every 30 minutes.
 * When a trigger fires, auto-creates claims for affected workers.
 * FULLY AUTOMATIC — no admin approval, fixed payouts.
 */

const { getAllZoneWeather } = require("./weatherService");
const { prisma } = require("../config/database");
const { cacheSet, cacheGet } = require("../config/redis");
const axios = require("axios");

const ML_SERVICE = process.env.ML_SERVICE_URL || "http://localhost:8000";
let pollingInterval = null;
let lastPollResults = {};

// Fixed payout table — same as claims.js
const FIXED_PAYOUTS = {
  "Shield Lite":  { heavy_rain: 200, extreme_heat: 150, severe_aqi: 200, curfew_strike: 250, app_downtime: 100, dense_fog: 150 },
  "Shield Core":  { heavy_rain: 350, extreme_heat: 250, severe_aqi: 300, curfew_strike: 400, app_downtime: 175, dense_fog: 250 },
  "Shield Max":   { heavy_rain: 500, extreme_heat: 400, severe_aqi: 450, curfew_strike: 600, app_downtime: 250, dense_fog: 350 },
};

function startTriggerPoller() {
  const POLL_INTERVAL_MS = 30 * 60 * 1000;

  console.log("🔄 Async Trigger Poller started (every 30 min)");
  console.log("   ├── Polling OpenWeatherMap API for 12 zones");
  console.log("   ├── Auto-creating claims (stored in PostgreSQL)");
  console.log("   └── Caching results in Redis (Upstash)\n");

  setTimeout(() => pollAllZones(), 10000);
  pollingInterval = setInterval(() => pollAllZones(), POLL_INTERVAL_MS);
  return pollingInterval;
}

function stopTriggerPoller() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    console.log("🛑 Trigger Poller stopped");
  }
}

async function pollAllZones() {
  console.log(`\n⏰ [${new Date().toLocaleTimeString()}] Trigger poll starting...`);

  try {
    const zoneWeather = await getAllZoneWeather();
    let totalTriggers = 0;
    let totalClaims = 0;

    for (const [zoneId, weather] of Object.entries(zoneWeather)) {
      const triggers = weather.triggers || {};
      const aqiTrigger = weather.aqi_data?.triggers?.severe_aqi || false;

      const triggerChecks = [
        { type: "heavy_rain", fired: triggers.heavy_rain, value: weather.rain_mm_hr, duration: 1 },
        { type: "extreme_heat", fired: triggers.extreme_heat, value: weather.feels_like_c, duration: 3 },
        { type: "dense_fog", fired: triggers.dense_fog, value: weather.visibility_km * 1000, duration: 2 },
        { type: "severe_aqi", fired: aqiTrigger, value: weather.aqi_data?.aqi || 0, duration: 4 },
      ];

      for (const check of triggerChecks) {
        if (check.fired) {
          totalTriggers++;
          console.log(`   🔴 TRIGGER FIRED: ${check.type} in ${zoneId} (value: ${check.value})`);

          const eventId = `TRG-${Date.now().toString(36).toUpperCase()}`;
          try {
            const mlRes = await axios.post(`${ML_SERVICE}/predict/trigger-check`, {
              zone_id: zoneId, trigger_type: check.type,
              current_value: check.value, duration_hours: check.duration,
            });

            await prisma.triggerEvent.create({
              data: {
                event_id: eventId, zone_id: zoneId, trigger_type: check.type,
                current_value: check.value, duration_hours: check.duration,
                triggered: true, payout_min: mlRes.data.payout_range[0],
                payout_max: mlRes.data.payout_range[1], confidence: mlRes.data.confidence,
                details: mlRes.data.details, source: "async_poller",
              },
            });

            const claims = await autoCreateClaims(zoneId, check.type, mlRes.data);
            totalClaims += claims.length;
          } catch (err) {
            console.error(`     ML service error for ${zoneId}:`, err.message);
          }
        }
      }
    }

    lastPollResults = {
      timestamp: new Date().toISOString(),
      zones_polled: Object.keys(zoneWeather).length,
      triggers_fired: totalTriggers,
      claims_created: totalClaims,
      weather_data: Object.fromEntries(
        Object.entries(zoneWeather).map(([k, v]) => [k, {
          temp: v.temperature_c, rain: v.rain_mm_hr,
          aqi: v.aqi_data?.aqi, visibility: v.visibility_km,
          condition: v.weather_condition, source: v.source,
        }])
      ),
    };

    // Cache poll results in Redis
    await cacheSet("poller:last_results", lastPollResults, 1800);

    console.log(`   ✅ Poll complete: ${Object.keys(zoneWeather).length} zones, ${totalTriggers} triggers, ${totalClaims} claims\n`);
  } catch (err) {
    console.error("   ❌ Poll failed:", err.message);
  }
}

async function autoCreateClaims(zoneId, triggerType, triggerResult) {
  const zoneWorkers = await prisma.worker.findMany({ where: { zone_id: zoneId, status: "active" } });
  const claims = [];

  for (const worker of zoneWorkers) {
    const policy = await prisma.policy.findFirst({ where: { worker_id: worker.worker_id, status: "active" } });
    if (!policy) continue;

    // Fixed payout — determined by plan tier and trigger type
    const planPayouts = FIXED_PAYOUTS[policy.plan] || FIXED_PAYOUTS["Shield Core"];
    const payout = Math.min(planPayouts[triggerType] || 200, policy.max_coverage);

    let fraudScore = 0.1;
    let fraudDecision = "auto_approve";
    try {
      const fraudRes = await axios.post(`${ML_SERVICE}/predict/fraud-score`, {
        claim_amount: payout,
        avg_daily_hours: worker.avg_daily_hours,
        hours_deviation: 0,
        claim_frequency_30d: 1,
        zone_claim_rate: zoneWorkers.length > 5 ? 0.8 : 0.5,
        gps_distance_from_usual_km: 0,
        active_orders_during_claim: 0,
        platform_active: 0,
        monthly_earnings: worker.monthly_earnings,
        trust_score: worker.trust_score,
      });
      fraudScore = fraudRes.data.fraud_score;
      fraudDecision = fraudRes.data.decision;
    } catch {}

    // FULLY AUTOMATIC: approve or reject only, no manual review
    const claimStatus = fraudScore < 0.7 ? "approved" : "rejected";

    const claim = await prisma.claim.create({
      data: {
        claim_id: `CLM-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1000)}`,
        worker_id: worker.worker_id,
        policy_id: policy.policy_id,
        trigger_type: triggerType,
        trigger_value: triggerResult.payout_range[0],
        payout_amount: claimStatus === "approved" ? payout : 0,
        fraud_score: fraudScore,
        fraud_decision: claimStatus === "approved" ? "auto_approve" : "auto_reject",
        status: claimStatus,
      },
    });

    claims.push(claim);
  }

  return claims;
}

async function getLastPollResults() {
  // Try Redis first
  const cached = await cacheGet("poller:last_results");
  return cached || lastPollResults;
}

module.exports = { startTriggerPoller, stopTriggerPoller, pollAllZones, getLastPollResults };
