/**
 * KAVACH — Express Server Entry Point
 * Full-stack backend: PostgreSQL (Prisma) + Redis (Upstash) + ML integration + live weather APIs.
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { initializeDatabase, seedDemoData } = require("./config/database");
const { startTriggerPoller } = require("./services/triggerPoller");

const workersRouter = require("./routes/workers");
const policiesRouter = require("./routes/policies");
const claimsRouter = require("./routes/claims");
const triggersRouter = require("./routes/triggers");
const dashboardRouter = require("./routes/dashboard");
const weatherRouter = require("./routes/weather");
const chatRouter = require("./routes/chat");
const authRouter = require("./routes/auth");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/workers", workersRouter);
app.use("/api/policies", policiesRouter);
app.use("/api/claims", claimsRouter);
app.use("/api/triggers", triggersRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api", weatherRouter);
app.use("/api/chat", chatRouter);
app.use("/api/auth", authRouter);

// Health check
app.get("/health", async (req, res) => {
  let mlHealth = { status: "unknown" };
  try {
    const axios = require("axios");
    const ml = await axios.get(`${process.env.ML_SERVICE_URL}/health`, { timeout: 3000 });
    mlHealth = ml.data;
  } catch {}

  res.json({
    status: "healthy",
    service: "KAVACH Backend API",
    version: "3.0.0",
    database: "PostgreSQL (Prisma ORM)",
    cache: "Redis (Upstash)",
    ml_service: mlHealth,
    features: {
      live_weather: !!process.env.OPENWEATHERMAP_API_KEY,
      async_poller: true,
      nlp_classifier: true,
      disruption_forecast: true,
      postgresql: true,
      redis_cache: !!process.env.REDIS_URL,
    },
  });
});

app.get("/", (req, res) => {
  res.json({
    message: "🛡️ KAVACH Backend API v3.0 — PostgreSQL + Redis",
    endpoints: {
      workers: "/api/workers",
      policies: "/api/policies",
      claims: "/api/claims",
      triggers: "/api/triggers",
      dashboard: "/api/dashboard",
      weather: "/api/weather/:zoneId",
      nlp: "/api/nlp/classify",
      disruption: "/api/disruption/forecast",
      poller: "/api/poller/status",
    },
  });
});

// Async startup
async function start() {
  await initializeDatabase();
  await seedDemoData();
  startTriggerPoller();

  app.listen(PORT, () => {
    console.log(`\n🛡️  KAVACH Backend API v3.0 running on http://localhost:${PORT}`);
    console.log(`🗄️  Database: PostgreSQL (Prisma ORM)`);
    console.log(`📦 Cache: Redis (Upstash) ${process.env.REDIS_URL ? "✅" : "⚠️ not configured"}`);
    console.log(`📡 ML Service: ${process.env.ML_SERVICE_URL}`);
    console.log(`🌤️ Weather API: ${process.env.OPENWEATHERMAP_API_KEY ? "Live (OpenWeatherMap)" : "Mock data"}`);
    console.log(`🔄 Trigger Poller: Active (30-min cycles)`);
    console.log(`📊 API Docs: http://localhost:${PORT}\n`);
  });
}

start().catch(err => {
  console.error("❌ Server failed to start:", err);
  process.exit(1);
});
