/**
 * KAVACH — Dashboard API Routes (PostgreSQL)
 * Analytics and summary data for admin dashboard.
 */

const express = require("express");
const router = express.Router();
const { prisma } = require("../config/database");

// GET /api/dashboard/stats
router.get("/stats", async (req, res) => {
  const [
    totalWorkers, activeWorkers,
    activePolicies, totalClaims,
    approvedClaims, rejectedClaims, underReviewClaims,
    triggersFired,
  ] = await Promise.all([
    prisma.worker.count(),
    prisma.worker.count({ where: { status: "active" } }),
    prisma.policy.findMany({ where: { status: "active" } }),
    prisma.claim.count(),
    prisma.claim.findMany({ where: { status: "approved" } }),
    prisma.claim.count({ where: { status: "rejected" } }),
    prisma.claim.count({ where: { status: "under_review" } }),
    prisma.triggerEvent.count({ where: { triggered: true } }),
  ]);

  const totalPayouts = approvedClaims.reduce((sum, c) => sum + (c.payout_amount || 0), 0);
  const totalPremiums = activePolicies.reduce((sum, p) => sum + p.premium_amount, 0);

  const allWorkers = await prisma.worker.findMany({ where: { status: "active" }, select: { trust_score: true } });
  const avgTrust = allWorkers.length > 0 ? allWorkers.reduce((s, w) => s + w.trust_score, 0) / allWorkers.length : 0.5;

  const allClaims = await prisma.claim.findMany({ select: { fraud_score: true } });
  const avgFraud = allClaims.length > 0 ? allClaims.reduce((s, c) => s + (c.fraud_score || 0), 0) / allClaims.length : 0;

  res.json({
    workers: { total: totalWorkers, active: activeWorkers },
    policies: { active: activePolicies.length, weekly_premium_revenue: totalPremiums },
    claims: {
      total: totalClaims,
      approved: approvedClaims.length,
      rejected: rejectedClaims,
      under_review: underReviewClaims,
      approval_rate: totalClaims > 0 ? Math.round((approvedClaims.length / totalClaims) * 100) : 0,
    },
    payouts: { total_amount: totalPayouts },
    triggers: { events_fired: triggersFired },
    risk: { avg_trust_score: Math.round(avgTrust * 100) / 100, avg_fraud_score: Math.round(avgFraud * 10000) / 10000 },
  });
});

// GET /api/dashboard/zone-breakdown
router.get("/zone-breakdown", async (req, res) => {
  const workers = await prisma.worker.findMany();
  const policies = await prisma.policy.findMany({ where: { status: "active" } });
  const claims = await prisma.claim.findMany({ include: { worker: { select: { zone_id: true } } } });

  const zoneMap = {};
  for (const w of workers) {
    if (!zoneMap[w.zone_id]) zoneMap[w.zone_id] = { zone_id: w.zone_id, city: w.city, area: w.area, worker_count: 0, policy_count: 0, claim_count: 0, total_payouts: 0, trust_sum: 0 };
    zoneMap[w.zone_id].worker_count++;
    zoneMap[w.zone_id].trust_sum += w.trust_score;
  }

  for (const p of policies) {
    const w = workers.find(w => w.worker_id === p.worker_id);
    if (w && zoneMap[w.zone_id]) zoneMap[w.zone_id].policy_count++;
  }

  for (const c of claims) {
    const zoneId = c.worker?.zone_id;
    if (zoneId && zoneMap[zoneId]) {
      zoneMap[zoneId].claim_count++;
      if (c.status === "approved") zoneMap[zoneId].total_payouts += c.payout_amount || 0;
    }
  }

  const zones = Object.values(zoneMap).map(z => ({
    ...z, avg_trust: z.worker_count > 0 ? Math.round((z.trust_sum / z.worker_count) * 100) / 100 : 0.5,
  })).sort((a, b) => b.worker_count - a.worker_count);

  zones.forEach(z => delete z.trust_sum);
  res.json({ zone_count: zones.length, zones });
});

// GET /api/dashboard/recent-activity
router.get("/recent-activity", async (req, res) => {
  const recentClaims = await prisma.claim.findMany({
    take: 20,
    orderBy: { created_at: "desc" },
    include: { worker: { select: { name: true, zone_id: true } } },
  });
  const recentTriggers = await prisma.triggerEvent.findMany({
    take: 20,
    orderBy: { created_at: "desc" },
  });

  const mapped = recentClaims.map(c => ({
    ...c,
    worker_name: c.worker?.name,
    zone_id: c.worker?.zone_id,
    worker: undefined,
  }));

  res.json({ recent_claims: mapped, recent_triggers: recentTriggers });
});

// GET /api/dashboard/plan-distribution
router.get("/plan-distribution", async (req, res) => {
  const policies = await prisma.policy.findMany({ where: { status: "active" } });
  const dist = {};
  for (const p of policies) {
    if (!dist[p.plan]) dist[p.plan] = { plan: p.plan, count: 0, revenue: 0 };
    dist[p.plan].count++;
    dist[p.plan].revenue += p.premium_amount;
  }
  res.json({ distribution: Object.values(dist) });
});

module.exports = router;
