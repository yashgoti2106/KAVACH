/**
 * KAVACH — Chat API Routes
 * Worker ↔ Admin messaging with SSE for real-time updates.
 */

const express = require("express");
const router = express.Router();
const { prisma } = require("../config/database");

// SSE clients map: worker_id → Set of response objects
const sseClients = new Map();

// GET /api/chat/:workerId — Fetch all messages for a worker thread
router.get("/:workerId", async (req, res) => {
  const { workerId } = req.params;
  const messages = await prisma.chatMessage.findMany({
    where: { worker_id: workerId },
    orderBy: { created_at: "asc" },
    take: 100,
  });
  res.json({ worker_id: workerId, messages });
});

// GET /api/chat/threads/all — Admin: get all chat threads (one per worker)
router.get("/threads/all", async (req, res) => {
  const threads = await prisma.chatMessage.findMany({
    distinct: ["worker_id"],
    orderBy: { created_at: "desc" },
    include: { worker: { select: { name: true, city: true, phone: true } } },
  });

  // Get last message + unread count for each
  const result = await Promise.all(
    threads.map(async (t) => {
      const last = await prisma.chatMessage.findFirst({
        where: { worker_id: t.worker_id },
        orderBy: { created_at: "desc" },
      });
      const unread = await prisma.chatMessage.count({
        where: { worker_id: t.worker_id, sender: "worker" },
      });
      return {
        worker_id: t.worker_id,
        worker_name: t.worker?.name,
        worker_city: t.worker?.city,
        last_message: last?.text,
        last_at: last?.created_at,
        unread_count: unread,
      };
    })
  );
  res.json({ threads: result });
});

// POST /api/chat/:workerId/message — Send a message
router.post("/:workerId/message", async (req, res) => {
  const { workerId } = req.params;
  const { sender, text } = req.body;

  if (!sender || !text) {
    return res.status(400).json({ error: "sender and text are required" });
  }
  if (!["worker", "admin"].includes(sender)) {
    return res.status(400).json({ error: "sender must be 'worker' or 'admin'" });
  }

  const message = await prisma.chatMessage.create({
    data: { worker_id: workerId, sender, text },
  });

  // Broadcast to any listening SSE clients for this thread
  const clients = sseClients.get(workerId) || new Set();
  const payload = `data: ${JSON.stringify(message)}\n\n`;
  clients.forEach((client) => client.write(payload));

  // Also notify admin SSE
  const adminClients = sseClients.get("admin") || new Set();
  adminClients.forEach((client) => client.write(payload));

  res.status(201).json({ message });
});

// GET /api/chat/:workerId/stream — SSE real-time stream
router.get("/:workerId/stream", (req, res) => {
  const { workerId } = req.params;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.flushHeaders();

  // Register client
  if (!sseClients.has(workerId)) {
    sseClients.set(workerId, new Set());
  }
  sseClients.get(workerId).add(res);

  // Heartbeat
  const heartbeat = setInterval(() => {
    res.write(": ping\n\n");
  }, 15000);

  req.on("close", () => {
    clearInterval(heartbeat);
    sseClients.get(workerId)?.delete(res);
  });
});

module.exports = router;
