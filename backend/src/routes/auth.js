/**
 * KAVACH — Auth API Routes
 * Phone + Password + OTP authentication for workers.
 * OTP is generated server-side, logged to console (no SMS gateway in demo).
 */

const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const { prisma } = require("../config/database");

// In-memory OTP store: Map<phone, { otp, expiresAt }>
const otpStore = new Map();

function generateOTP() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function storeOTP(phone, otp) {
  otpStore.set(phone, { otp, expiresAt: Date.now() + 5 * 60 * 1000 }); // 5 min expiry
  console.log(`📱 OTP for ${phone}: ${otp}`);
}

function verifyOTP(phone, otp) {
  const entry = otpStore.get(phone);
  if (!entry) return { valid: false, reason: "No OTP requested for this number" };
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(phone);
    return { valid: false, reason: "OTP expired. Please request a new one" };
  }
  if (entry.otp !== otp) return { valid: false, reason: "Incorrect OTP" };
  otpStore.delete(phone);
  return { valid: true };
}

// POST /api/auth/check-phone — Check if phone number is registered
router.post("/check-phone", async (req, res) => {
  const { phone } = req.body;
  if (!phone || phone.replace(/\D/g, "").length < 10) {
    return res.status(400).json({ error: "Valid 10-digit phone number required" });
  }

  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const worker = await prisma.worker.findFirst({
    where: {
      OR: [
        { phone: cleanPhone },
        { phone: `+91${cleanPhone}` },
      ],
    },
  });

  res.json({ exists: !!worker, name: worker?.name || null });
});

// POST /api/auth/register — Register new worker with password
router.post("/register", async (req, res) => {
  const { name, phone, password, platform } = req.body;

  if (!name || !phone || !password) {
    return res.status(400).json({ error: "name, phone, and password are required" });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: "Password must be at least 4 characters" });
  }

  const cleanPhone = phone.replace(/\D/g, "").slice(-10);

  // Check if already exists
  const existing = await prisma.worker.findFirst({
    where: { OR: [{ phone: cleanPhone }, { phone: `+91${cleanPhone}` }] },
  });
  if (existing) {
    return res.status(409).json({ error: "Phone number already registered. Please login instead." });
  }

  const password_hash = await bcrypt.hash(password, 10);
  const workerId = `WKR-${String(Date.now()).slice(-5)}${String(Math.floor(Math.random() * 100)).padStart(2, "0")}`;

  const worker = await prisma.worker.create({
    data: {
      worker_id: workerId,
      name: name.trim(),
      phone: cleanPhone,
      password_hash,
      zone_id: "ZONE-PENDING",
      city: "Detecting...",
      area: "Detecting...",
      platform: platform || "Zomato",
      avg_daily_hours: 8,
      monthly_earnings: 18000,
      trust_score: 0.65,
      weeks_active: 0,
      status: "active",
    },
  });

  // Generate and store OTP
  const otp = generateOTP();
  storeOTP(cleanPhone, otp);

  res.status(201).json({
    message: "Registration successful. OTP sent.",
    worker_id: worker.worker_id,
    phone: cleanPhone,
  });
});

// POST /api/auth/login — Verify password and send OTP
router.post("/login", async (req, res) => {
  const { phone, password } = req.body;

  if (!phone || !password) {
    return res.status(400).json({ error: "phone and password required" });
  }

  const cleanPhone = phone.replace(/\D/g, "").slice(-10);

  const worker = await prisma.worker.findFirst({
    where: { OR: [{ phone: cleanPhone }, { phone: `+91${cleanPhone}` }] },
  });

  if (!worker) {
    return res.status(404).json({ error: "No account found with this phone number" });
  }

  // If worker has no password (legacy/seeded), allow any password and set it
  if (!worker.password_hash) {
    const password_hash = await bcrypt.hash(password, 10);
    await prisma.worker.update({
      where: { worker_id: worker.worker_id },
      data: { password_hash },
    });
  } else {
    const validPassword = await bcrypt.compare(password, worker.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: "Incorrect password" });
    }
  }

  // Generate and store OTP
  const otp = generateOTP();
  storeOTP(cleanPhone, otp);

  res.json({
    message: "Password verified. OTP sent.",
    worker_id: worker.worker_id,
    name: worker.name,
    phone: cleanPhone,
  });
});

// POST /api/auth/verify-otp — Verify OTP and complete login
router.post("/verify-otp", async (req, res) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({ error: "phone and otp required" });
  }

  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const result = verifyOTP(cleanPhone, otp);

  if (!result.valid) {
    return res.status(400).json({ error: result.reason });
  }

  const worker = await prisma.worker.findFirst({
    where: { OR: [{ phone: cleanPhone }, { phone: `+91${cleanPhone}` }] },
  });

  if (!worker) {
    return res.status(404).json({ error: "Worker not found" });
  }

  res.json({
    message: "OTP verified. Login successful.",
    worker: {
      worker_id: worker.worker_id,
      name: worker.name,
      phone: worker.phone,
      zone_id: worker.zone_id,
      city: worker.city,
      platform: worker.platform,
      trust_score: worker.trust_score,
    },
  });
});

// POST /api/auth/resend-otp — Resend OTP for a phone number
router.post("/resend-otp", async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: "phone required" });

  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const otp = generateOTP();
  storeOTP(cleanPhone, otp);

  res.json({ message: "OTP resent successfully" });
});

module.exports = router;
