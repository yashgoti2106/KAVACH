/**
 * KAVACH — Workers API Routes (PostgreSQL)
 */

const express = require("express");
const router = express.Router();
const { prisma } = require("../config/database");

// GET /api/workers — List all workers
router.get("/", async (req, res) => {
  const { zone_id, city, status, search } = req.query;
  const where = {};

  if (zone_id) where.zone_id = zone_id;
  if (city) where.city = city;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { worker_id: { contains: search } },
    ];
  }

  const workers = await prisma.worker.findMany({ where, orderBy: { created_at: "desc" } });
  res.json({ count: workers.length, workers });
});

// GET /api/workers/:id — Get single worker with policy and claims
router.get("/:id", async (req, res) => {
  const worker = await prisma.worker.findUnique({ where: { worker_id: req.params.id } });
  if (!worker) return res.status(404).json({ error: "Worker not found" });

  const active_policy = await prisma.policy.findFirst({
    where: { worker_id: req.params.id, status: "active" },
  });
  const recent_claims = await prisma.claim.findMany({
    where: { worker_id: req.params.id },
    orderBy: { created_at: "desc" },
    take: 10,
  });

  res.json({ worker, active_policy, recent_claims });
});

// POST /api/workers — Register new worker
router.post("/", async (req, res) => {
  const { name, phone, email, firebase_uid, zone_id, city, area, platform, avg_daily_hours, latitude, longitude } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: "Missing required fields: name, phone" });
  }

  const existing = await prisma.worker.findFirst({ where: { phone } });
  if (existing) {
    // Return existing worker on re-login
    return res.json({ message: "Worker already registered", worker: existing, existing: true });
  }

  const workerId = `WKR-${String(Date.now()).slice(-5)}${String(Math.floor(Math.random() * 100)).padStart(2, "0")}`;
  
  // Auto-detect zone from city if not provided
  let resolvedZone = zone_id || "ZONE-UNKNOWN";
  let resolvedCity = city || "Unknown";
  let resolvedArea = area || "Unknown";

  const worker = await prisma.worker.create({
    data: {
      worker_id: workerId, name, phone,
      email: email || null,
      firebase_uid: firebase_uid || null,
      zone_id: resolvedZone, city: resolvedCity, area: resolvedArea,
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      platform: platform || "Zomato",
      avg_daily_hours: avg_daily_hours || 8,
      monthly_earnings: 18000,
      trust_score: 0.65,
      weeks_active: 0,
      status: "active",
    },
  });

  res.status(201).json({ message: "Worker registered successfully", worker });
});

// PUT /api/workers/:id — Update worker
router.put("/:id", async (req, res) => {
  const worker = await prisma.worker.findUnique({ where: { worker_id: req.params.id } });
  if (!worker) return res.status(404).json({ error: "Worker not found" });

  const allowed = ["name", "zone_id", "city", "area", "platform", "avg_daily_hours", "trust_score", "status", "email", "upi_id", "latitude", "longitude"];
  const updates = {};
  for (const [k, v] of Object.entries(req.body)) {
    if (allowed.includes(k)) updates[k] = v;
  }

  const updated = await prisma.worker.update({ where: { worker_id: req.params.id }, data: updates });
  res.json({ message: "Worker updated", worker: updated });
});

module.exports = router;
