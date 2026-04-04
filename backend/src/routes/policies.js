/**
 * KAVACH — Policies API Routes (PostgreSQL)
 * Policy management with ML-powered dynamic premium calculation.
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");
const { prisma } = require("../config/database");

const ML_SERVICE = process.env.ML_SERVICE_URL || "http://localhost:8000";

const ZONE_RISK = {
  "BLR-KRM": { flood_risk: 0.6, aqi_avg: 80, heat_index: 32 },
  "BLR-INR": { flood_risk: 0.5, aqi_avg: 75, heat_index: 31 },
  "BLR-WHT": { flood_risk: 0.7, aqi_avg: 90, heat_index: 33 },
  "MUM-DRV": { flood_risk: 0.85, aqi_avg: 110, heat_index: 34 },
  "MUM-AND": { flood_risk: 0.75, aqi_avg: 100, heat_index: 33 },
  "MUM-BDR": { flood_risk: 0.65, aqi_avg: 95, heat_index: 33 },
  "DEL-NOI": { flood_risk: 0.4, aqi_avg: 280, heat_index: 40 },
  "DEL-CP":  { flood_risk: 0.35, aqi_avg: 260, heat_index: 39 },
  "DEL-GGN": { flood_risk: 0.5, aqi_avg: 300, heat_index: 41 },
  "HYD-HIB": { flood_risk: 0.55, aqi_avg: 85, heat_index: 36 },
  "CHN-T-NAG": { flood_risk: 0.8, aqi_avg: 70, heat_index: 35 },
  "PUN-KTH": { flood_risk: 0.45, aqi_avg: 65, heat_index: 31 },
};

// GET /api/policies
router.get("/", async (req, res) => {
  const { status, worker_id } = req.query;
  const where = {};
  if (status) where.status = status;
  if (worker_id) where.worker_id = worker_id;

  const policies = await prisma.policy.findMany({
    where,
    include: { worker: { select: { name: true, zone_id: true, city: true } } },
  });

  const mapped = policies.map(p => ({
    ...p,
    worker_name: p.worker?.name,
    zone_id: p.worker?.zone_id,
    city: p.worker?.city,
    worker: undefined,
  }));

  res.json({ count: mapped.length, policies: mapped });
});

// POST /api/policies/calculate-premium — AI-recommended premium
router.post("/calculate-premium", async (req, res) => {
  const { worker_id } = req.body;
  const worker = await prisma.worker.findUnique({ where: { worker_id } });
  if (!worker) return res.status(404).json({ error: "Worker not found" });

  // Use hardcoded risk profile if available, otherwise generate from real weather
  let zoneRisk = ZONE_RISK[worker.zone_id];
  
  if (!zoneRisk && worker.latitude && worker.longitude) {
    // Dynamic zone: fetch real weather for worker's GPS location
    try {
      const apiKey = process.env.OPENWEATHERMAP_API_KEY;
      if (apiKey) {
        const weatherRes = await axios.get(
          `https://api.openweathermap.org/data/2.5/weather?lat=${worker.latitude}&lon=${worker.longitude}&appid=${apiKey}&units=metric`,
          { timeout: 5000 }
        );
        const d = weatherRes.data;
        const rain = d.rain?.["1h"] || 0;
        const feelsLike = d.main?.feels_like || 30;
        
        // Generate risk profile from real conditions
        zoneRisk = {
          flood_risk: Math.min(0.95, Math.max(0.1, rain / 25)),  // Scale rain to 0-1
          aqi_avg: 80,  // Default; CPCB API integration would provide real data
          heat_index: Math.round(feelsLike),
        };
      }
    } catch (err) {
      console.log("⚠️ Dynamic weather fetch failed for premium calc");
    }
  }

  // Final fallback if still no risk data
  if (!zoneRisk) {
    zoneRisk = { flood_risk: 0.3, aqi_avg: 80, heat_index: 33 };
  }

  const month = new Date().getMonth() + 1;
  let season = "normal";
  if ([6, 7, 8, 9].includes(month)) season = "monsoon";
  else if ([4, 5].includes(month)) season = "summer";
  else if ([11, 12, 1, 2].includes(month)) season = "winter";

  try {
    const mlResponse = await axios.post(`${ML_SERVICE}/predict/premium`, {
      zone_flood_risk: zoneRisk.flood_risk,
      zone_aqi_avg: zoneRisk.aqi_avg,
      zone_heat_index: zoneRisk.heat_index,
      forecast_rain_7d_mm: 15 + Math.random() * 40,
      forecast_max_temp: zoneRisk.heat_index + Math.random() * 5,
      worker_daily_hours: worker.avg_daily_hours,
      platform_demand_score: 0.5 + Math.random() * 0.5,
      trust_score: worker.trust_score,
      weeks_active: worker.weeks_active,
      season,
    });

    res.json({
      worker_id: worker.worker_id, worker_name: worker.name,
      zone: { id: worker.zone_id, city: worker.city, area: worker.area },
      recommendation: mlResponse.data,
    });
  } catch (err) {
    const fallback = zoneRisk.flood_risk > 0.6 ? 65 : zoneRisk.flood_risk > 0.4 ? 49 : 35;
    res.json({
      worker_id: worker.worker_id, worker_name: worker.name,
      zone: { id: worker.zone_id, city: worker.city, area: worker.area },
      recommendation: {
        premium_amount: fallback,
        tier: fallback > 60 ? "Shield Max" : fallback > 40 ? "Shield Core" : "Shield Lite",
        max_coverage: fallback > 60 ? 2000 : fallback > 40 ? 1200 : 750,
        risk_factors: {
          zone_flood_risk: zoneRisk.flood_risk,
          aqi_impact: zoneRisk.aqi_avg / 100,
          heat_impact: zoneRisk.heat_index / 10,
          note: "Fallback pricing — ML service unavailable",
        },
      },
      _fallback: true,
    });
  }
});

// POST /api/policies — Purchase a policy
router.post("/", async (req, res) => {
  const { worker_id, plan } = req.body;
  const planConfig = {
    "Shield Lite": { premium: 29, coverage: 750 },
    "Shield Core": { premium: 49, coverage: 1200 },
    "Shield Max": { premium: 79, coverage: 2000 },
  };

  if (!worker_id || !plan || !planConfig[plan]) {
    return res.status(400).json({ error: "Provide worker_id and valid plan (Shield Lite/Core/Max)" });
  }

  const worker = await prisma.worker.findUnique({ where: { worker_id } });
  if (!worker) return res.status(404).json({ error: "Worker not found" });

  // Expire existing active policies
  await prisma.policy.updateMany({
    where: { worker_id, status: "active" },
    data: { status: "expired" },
  });

  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + 7);

  const policy = await prisma.policy.create({
    data: {
      policy_id: `POL-${Date.now().toString(36).toUpperCase()}`,
      worker_id, plan,
      premium_amount: planConfig[plan].premium,
      max_coverage: planConfig[plan].coverage,
      status: "active",
      start_date: today.toISOString().split("T")[0],
      end_date: endDate.toISOString().split("T")[0],
    },
  });

  res.status(201).json({ message: "Policy purchased", policy });
});

module.exports = router;
