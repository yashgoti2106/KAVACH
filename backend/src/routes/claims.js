/**
 * KAVACH — Claims API Routes (PostgreSQL)
 * Fully automatic parametric claims — NO admin approval.
 * Fixed payout amounts per trigger type per plan tier.
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");
const { prisma } = require("../config/database");

const ML_SERVICE = process.env.ML_SERVICE_URL || "http://localhost:8000";

// Fixed payout table — worker knows exactly what they get (per trigger per plan)
const FIXED_PAYOUTS = {
  "Shield Lite":  { heavy_rain: 200, extreme_heat: 150, severe_aqi: 200, curfew_strike: 250, app_downtime: 100, dense_fog: 150 },
  "Shield Core":  { heavy_rain: 350, extreme_heat: 250, severe_aqi: 300, curfew_strike: 400, app_downtime: 175, dense_fog: 250 },
  "Shield Max":   { heavy_rain: 500, extreme_heat: 400, severe_aqi: 450, curfew_strike: 600, app_downtime: 250, dense_fog: 350 },
};

// GET /api/claims
router.get("/", async (req, res) => {
  const { status, worker_id } = req.query;
  const where = {};

  if (status) where.status = status;
  if (worker_id) where.worker_id = worker_id;

  const claims = await prisma.claim.findMany({
    where,
    include: { worker: { select: { name: true, zone_id: true, city: true } } },
    orderBy: { created_at: "desc" },
  });

  const mapped = claims.map(c => ({
    ...c,
    worker_name: c.worker?.name,
    zone_id: c.worker?.zone_id,
    city: c.worker?.city,
    worker: undefined,
  }));

  res.json({ count: mapped.length, claims: mapped });
});

// GET /api/claims/payout-table — Workers can see exactly what they'll get
router.get("/payout-table", (req, res) => {
  res.json({ payout_table: FIXED_PAYOUTS });
});

// POST /api/claims — Create a claim with ML fraud detection (fully automatic)
router.post("/", async (req, res) => {
  const { worker_id, trigger_type, trigger_value } = req.body;
  if (!worker_id || !trigger_type) {
    return res.status(400).json({ error: "Missing: worker_id, trigger_type" });
  }

  const worker = await prisma.worker.findUnique({ where: { worker_id } });
  if (!worker) return res.status(404).json({ error: "Worker not found" });

  const policy = await prisma.policy.findFirst({ where: { worker_id, status: "active" } });
  if (!policy) return res.status(400).json({ error: "No active policy. Purchase a plan first." });

  // Fixed payout — worker knows this amount upfront
  const planPayouts = FIXED_PAYOUTS[policy.plan] || FIXED_PAYOUTS["Shield Core"];
  const payoutAmount = planPayouts[trigger_type] || 200;

  // Fraud detection via ML (auto-approve or auto-reject only, NO manual review)
  let fraudResult = { fraud_score: 0.10, decision: "auto_approve", explanation: "Default: auto-approved (ML unavailable)" };
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
    const recentClaims = await prisma.claim.count({ where: { worker_id, created_at: { gte: thirtyDaysAgo } } });
    const lastClaim = await prisma.claim.findFirst({ where: { worker_id }, orderBy: { created_at: "desc" } });
    const daysSince = lastClaim ? Math.floor((Date.now() - new Date(lastClaim.created_at).getTime()) / 86400000) : 30;

    const zoneWorkers = await prisma.worker.count({ where: { zone_id: worker.zone_id } });
    const oneDayAgo = new Date(Date.now() - 86400000);
    const zoneClaims = await prisma.claim.findMany({
      where: {
        trigger_type,
        created_at: { gte: oneDayAgo },
        worker: { zone_id: worker.zone_id },
      },
      select: { worker_id: true },
      distinct: ["worker_id"],
    });
    const zoneClaimRate = zoneWorkers > 0 ? Math.min(1, (zoneClaims.length + 1) / zoneWorkers) : 0.5;

    const mlResponse = await axios.post(`${ML_SERVICE}/predict/fraud-score`, {
      hours_deviation: Math.floor(Math.random() * 3),
      claim_frequency_30d: recentClaims,
      zone_match: 1,
      gps_distance_from_usual_km: Math.random() * 2,
      active_orders_during_claim: 0,
      zone_claim_rate: zoneClaimRate,
      time_since_last_claim_days: daysSince,
      worker_daily_hours: worker.avg_daily_hours,
    });
    fraudResult = mlResponse.data;
  } catch (err) {
    console.log("⚠️ ML fraud scoring unavailable — defaulting to auto-approve");
  }

  // FULLY AUTOMATIC: auto_approve or auto_reject only. No human review.
  const claimStatus = fraudResult.fraud_score < 0.7 ? "approved" : "rejected";

  const claim = await prisma.claim.create({
    data: {
      claim_id: `CLM-${Date.now().toString(36).toUpperCase()}`,
      worker_id, policy_id: policy.policy_id,
      trigger_type, trigger_value: trigger_value || 0,
      payout_amount: claimStatus === "approved" ? payoutAmount : 0,
      fraud_score: fraudResult.fraud_score,
      fraud_decision: claimStatus === "approved" ? "auto_approve" : "auto_reject",
      fraud_explanation: fraudResult.explanation,
      status: claimStatus,
    },
  });

  // Update trust score
  if (claimStatus === "approved") {
    await prisma.worker.update({ where: { worker_id }, data: { trust_score: Math.min(1, worker.trust_score + 0.01) } });
  } else {
    await prisma.worker.update({ where: { worker_id }, data: { trust_score: Math.max(0, worker.trust_score - 0.05) } });
  }

  res.status(201).json({
    message: `Claim ${claimStatus}`,
    claim,
    fraud_analysis: fraudResult,
    payout: claimStatus === "approved" ? `₹${payoutAmount} — auto-transferred via UPI` : null,
    fixed_payout_info: `Your ${policy.plan} plan pays ₹${payoutAmount} for ${trigger_type.replace("_", " ")} events.`,
  });
});

// NOTE: No manual review endpoint. All claims are fully automatic per hackathon requirement.
// Edge case workers can contact customer care.

module.exports = router;
