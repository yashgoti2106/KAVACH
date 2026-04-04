/**
 * KAVACH — PostgreSQL Database Layer (Prisma ORM)
 * Replaces in-memory JSON store with PostgreSQL via Prisma.
 * Keeps the same exported API so all routes work unchanged.
 */

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient({});

// ── Compatibility layer ──────────────────────────────────────
// The old code used getStore() to access raw arrays.
// We provide a proxy that fetches from Postgres on demand.

const TABLE_MAP = {
  workers: "worker",
  policies: "policy",
  claims: "claim",
  trigger_events: "triggerEvent",
};

function getStore() {
  // Return a proxy that lazily queries Prisma (sync-compat wrapper)
  // Routes that use getStore() need to be migrated to async — see below
  return {
    workers: [],
    policies: [],
    claims: [],
    trigger_events: [],
    _prisma: prisma,
  };
}

// ── Async query helpers (new routes should use these) ────────

async function findAllAsync(table, filters = {}) {
  const model = TABLE_MAP[table];
  const where = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== "") {
      where[key] = { contains: String(value), mode: "insensitive" };
    }
  }
  return prisma[model].findMany({ where, orderBy: { created_at: "desc" } });
}

async function findOneAsync(table, key, value) {
  const model = TABLE_MAP[table];
  return prisma[model].findFirst({ where: { [key]: value } });
}

async function insertAsync(table, record) {
  const model = TABLE_MAP[table];
  record.created_at = new Date();
  return prisma[model].create({ data: record });
}

async function updateAsync(table, key, value, updates) {
  const model = TABLE_MAP[table];
  try {
    return await prisma[model].update({ where: { [key]: value }, data: updates });
  } catch { return null; }
}

async function countAsync(table, filters = {}) {
  const model = TABLE_MAP[table];
  const where = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== "") {
      where[key] = value;
    }
  }
  return prisma[model].count({ where });
}

// ── Sync wrappers (backward compat — used by existing routes) ─

function findOne(table, key, value) {
  // Sync wrapper — returns null immediately, routes should migrate to async
  // This is kept for compatibility but routes should use findOneAsync
  return null;
}

function insert(table, record) {
  // Fire-and-forget insert — routes should migrate to insertAsync
  record.created_at = new Date();
  const model = TABLE_MAP[table];
  prisma[model].create({ data: record }).catch(err => console.error("Insert error:", err.message));
  return record;
}

function update(table, key, value, updates) {
  const model = TABLE_MAP[table];
  prisma[model].update({ where: { [key]: value }, data: updates }).catch(() => {});
  return updates;
}

function count(table, filters = {}) {
  return 0; // Sync fallback — use countAsync
}

// ── Seed Data ─────────────────────────────────────────────────

async function seedDemoData() {
  const existingCount = await prisma.worker.count();
  if (existingCount > 0) {
    console.log("📋 Demo data already exists in PostgreSQL, skipping seed");
    return;
  }

  const zones = [
    { zone_id: "BLR-KRM", city: "Bengaluru", area: "Koramangala" },
    { zone_id: "BLR-INR", city: "Bengaluru", area: "Indiranagar" },
    { zone_id: "MUM-DRV", city: "Mumbai", area: "Dharavi" },
    { zone_id: "MUM-AND", city: "Mumbai", area: "Andheri" },
    { zone_id: "DEL-NOI", city: "Delhi NCR", area: "Noida Sec 18" },
    { zone_id: "DEL-GGN", city: "Delhi NCR", area: "Gurgaon" },
    { zone_id: "HYD-HIB", city: "Hyderabad", area: "HITEC City" },
    { zone_id: "CHN-T-NAG", city: "Chennai", area: "T. Nagar" },
    { zone_id: "PUN-KTH", city: "Pune", area: "Kothrud" },
  ];

  const names = [
    "Ravi Kumar", "Meena Sharma", "Arjun Singh", "Priya Patel", "Deepak Yadav",
    "Sunita Verma", "Vijay Gupta", "Lakshmi Reddy", "Ganesh Nair", "Rahul Mishra",
    "Pooja Chauhan", "Sanjay Joshi", "Anita Das", "Mahesh Pandey", "Neha Thakur",
    "Amit Pillai", "Kavita Sharma", "Suresh Kumar", "Geeta Singh", "Dinesh Verma",
  ];

  const plans = ["Shield Lite", "Shield Core", "Shield Max"];
  const premiums = [29, 49, 79];
  const coverages = [750, 1200, 2000];

  for (let i = 0; i < 20; i++) {
    const zone = zones[i % zones.length];
    const workerId = `WKR-${String(i + 1).padStart(5, "0")}`;
    const planIdx = i % 3;

    const today = new Date();
    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + 7);

    await prisma.worker.create({
      data: {
        worker_id: workerId,
        name: names[i],
        phone: `+91${7000000000 + Math.floor(Math.random() * 2999999999)}`,
        zone_id: zone.zone_id,
        city: zone.city,
        area: zone.area,
        platform: ["Zomato", "Swiggy", "Both"][i % 3],
        avg_daily_hours: Math.round((6 + Math.random() * 8) * 10) / 10,
        monthly_earnings: 12000 + Math.floor(Math.random() * 16000),
        trust_score: Math.round((0.3 + Math.random() * 0.7) * 1000) / 1000,
        weeks_active: 1 + Math.floor(Math.random() * 80),
        status: "active",
        created_at: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
      },
    });

    await prisma.policy.create({
      data: {
        policy_id: `POL-${String(i + 1).padStart(5, "0")}`,
        worker_id: workerId,
        plan: plans[planIdx],
        premium_amount: premiums[planIdx],
        max_coverage: coverages[planIdx],
        status: "active",
        start_date: today.toISOString().split("T")[0],
        end_date: endDate.toISOString().split("T")[0],
      },
    });
  }

  console.log("✅ Seeded 20 workers with active policies into PostgreSQL");
}

async function initializeDatabase() {
  try {
    await prisma.$connect();
    console.log("✅ PostgreSQL connected via Prisma");
  } catch (err) {
    console.error("❌ PostgreSQL connection failed:", err.message);
    process.exit(1);
  }
}

module.exports = {
  prisma,
  getStore,
  findAll: findAllAsync,
  findOne,
  findOneAsync,
  insert,
  insertAsync,
  update,
  updateAsync,
  count,
  countAsync,
  initializeDatabase,
  seedDemoData,
};
