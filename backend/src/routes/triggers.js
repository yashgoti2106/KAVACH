/**
 * KAVACH — Triggers API Routes (PostgreSQL)
 * Parametric trigger monitoring, evaluation, and simulation.
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");
const { prisma } = require("../config/database");

const ML_SERVICE = process.env.ML_SERVICE_URL || "http://localhost:8000";

// GET /api/triggers — List trigger events
router.get("/", async (req, res) => {
  const { zone_id, trigger_type, triggered } = req.query;
  const where = {};

  if (zone_id) where.zone_id = zone_id;
  if (trigger_type) where.trigger_type = trigger_type;
  if (triggered !== undefined) where.triggered = triggered === "true";

  const events = await prisma.triggerEvent.findMany({
    where,
    orderBy: { created_at: "desc" },
    take: 100,
  });

  res.json({ count: events.length, events });
});

// POST /api/triggers/check — Evaluate + auto-create claims
router.post("/check", async (req, res) => {
  const { zone_id, trigger_type, current_value, duration_hours } = req.body;
  if (!zone_id || !trigger_type || current_value === undefined || duration_hours === undefined) {
    return res.status(400).json({ error: "Missing: zone_id, trigger_type, current_value, duration_hours" });
  }

  try {
    const mlResponse = await axios.post(`${ML_SERVICE}/predict/trigger-check`, { zone_id, trigger_type, current_value, duration_hours });
    const result = mlResponse.data;

    const eventId = `TRG-${Date.now().toString(36).toUpperCase()}`;
    await prisma.triggerEvent.create({
      data: {
        event_id: eventId, zone_id, trigger_type, current_value, duration_hours,
        triggered: result.triggered, payout_min: result.payout_range[0], payout_max: result.payout_range[1],
        confidence: result.confidence, details: result.details, source: "api_check",
      },
    });

    let auto_claims = [];
    if (result.triggered) {
      const zoneWorkers = await prisma.worker.findMany({ where: { zone_id, status: "active" } });
      for (const worker of zoneWorkers) {
        const policy = await prisma.policy.findFirst({ where: { worker_id: worker.worker_id, status: "active" } });
        if (policy) {
          const payout = Math.min(result.payout_range[0] + Math.floor(Math.random() * (result.payout_range[1] - result.payout_range[0])), policy.max_coverage);
          const claim = await prisma.claim.create({
            data: {
              claim_id: `CLM-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 100)}`,
              worker_id: worker.worker_id, policy_id: policy.policy_id,
              trigger_type, trigger_value: current_value, payout_amount: payout,
              fraud_score: 0.1, fraud_decision: "auto_approve",
              fraud_explanation: "Zone-wide trigger — auto-approved", status: "approved",
            },
          });
          auto_claims.push({ claim_id: claim.claim_id, worker_id: worker.worker_id, payout });
        }
      }
    }

    res.json({ event_id: eventId, trigger_result: result, auto_claims_created: auto_claims.length, auto_claims });
  } catch (err) {
    res.status(500).json({ error: `Trigger check failed: ${err.message}` });
  }
});

// POST /api/triggers/simulate — Demo scenarios
router.post("/simulate", async (req, res) => {
  const { zone_id, scenario } = req.body;
  const scenarios = {
    monsoon_rain: { trigger_type: "heavy_rain", current_value: 25, duration_hours: 2 },
    extreme_heat: { trigger_type: "extreme_heat", current_value: 48, duration_hours: 4 },
    delhi_pollution: { trigger_type: "severe_aqi", current_value: 450, duration_hours: 6 },
    curfew: { trigger_type: "curfew_strike", current_value: 1, duration_hours: 0 },
    app_crash: { trigger_type: "app_downtime", current_value: 1, duration_hours: 3 },
    delhi_fog: { trigger_type: "dense_fog", current_value: 30, duration_hours: 4 },
    light_rain: { trigger_type: "heavy_rain", current_value: 8, duration_hours: 0.5 },
  };

  if (!scenarios[scenario]) return res.status(400).json({ error: "Unknown scenario", available: Object.keys(scenarios) });

  try {
    const sim = scenarios[scenario];
    const mlResponse = await axios.post(`${ML_SERVICE}/predict/trigger-check`, {
      zone_id: zone_id || "MUM-DRV", trigger_type: sim.trigger_type,
      current_value: sim.current_value, duration_hours: sim.duration_hours,
    });
    res.json({ scenario, zone_id: zone_id || "MUM-DRV", simulation_input: sim, result: mlResponse.data });
  } catch (err) {
    res.status(500).json({ error: `Simulation failed: ${err.message}` });
  }
});

module.exports = router;
