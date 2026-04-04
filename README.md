# 🛡️ KAVACH — AI-Powered Parametric Income Shield for Gig Workers

> *"Kavach" (कवच) — Sanskrit for armor. Because every delivery partner deserves a safety net.*

[![DEVTrails 2026](https://img.shields.io/badge/Guidewire-DEVTrails%202026-0a66c2?style=flat-square)](https://devtrails.guidewire.com)
[![Phase](https://img.shields.io/badge/Phase-2%20%7C%20Scale-f59e0b?style=flat-square)]()
[![Persona](https://img.shields.io/badge/Persona-Food%20Delivery%20(Zomato%2FSwiggy)-ef4444?style=flat-square)]()

---

## 🚀 Quick Start — Run Locally (3rd-Party Evaluators)

### Prerequisites

| Tool | Version | Check |
|------|---------|-------|
| Node.js | 18+ | `node -v` |
| Python | 3.10+ | `python --version` |
| PostgreSQL | 14+ | `psql --version` |
| npm | 9+ | `npm -v` |

### Step 1: Clone & Install Dependencies

```bash
git clone https://github.com/yashgoti2106/KAVACH.git
cd KAVACH

# Backend
cd backend
npm install
cd ..

# Frontend
cd frontend-worker
npm install
cd ..

# ML Service
cd ml-service
pip install -r requirements.txt
cd ..
```

### Step 2: Set Up PostgreSQL Database

```bash
# Create database (if not exists)
psql -U postgres -c "CREATE DATABASE kavach;"
```

### Step 3: Configure Environment Variables

Create `backend/.env`:

```env
PORT=5000
ML_SERVICE_URL=http://localhost:8000
OPENWEATHERMAP_API_KEY=<your_openweathermap_api_key>
DATABASE_URL=postgresql://postgres:<your_password>@localhost:5432/kavach
REDIS_URL=<your_redis_url>
```

> **Get API Keys:**
> - [OpenWeatherMap](https://openweathermap.org/api) — Free tier works
> - [Upstash Redis](https://upstash.com/) — Free tier works (or use local Redis)
> - For PostgreSQL, use your local installation

### Step 4: Initialize Database Schema

```bash
cd backend
npx prisma db push
npx prisma generate
cd ..
```

This creates all tables and seeds demo workers automatically on first run.

### Step 5: Start All 3 Services

**Terminal 1 — Backend (Express API, port 5000):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (Next.js, port 3000):**
```bash
cd frontend-worker
npm run dev
```

**Terminal 3 — ML Service (FastAPI, port 8000):**
```bash
cd ml-service
# Windows:
set PYTHONIOENCODING=utf-8
python -m uvicorn app.main:app --reload --port 8000

# Mac/Linux:
PYTHONIOENCODING=utf-8 python -m uvicorn app.main:app --reload --port 8000
```

### Step 6: Access the App

| Service | URL |
|---------|-----|
| Worker App | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| ML Service | http://localhost:8000/docs |
| Admin Portal | http://localhost:3000/admin |

### Demo Login

1. Open http://localhost:3000
2. Enter any 10-digit phone number (e.g., `9876543210`)
3. New number → Register with name + password
4. Existing number → Enter password
5. OTP appears in **Terminal 1 (backend console)** — look for `📱 OTP for 9876543210: XXXXXX`
6. Enter the 6-digit OTP → Location detection → Dashboard

> **Demo workers (pre-seeded):** Phone `9876543001`, `9876543002`, `9876543003` — first login will ask you to set a password.

---

## 📌 The Problem

India has **15M+ gig delivery workers** on platforms like Zomato and Swiggy. A single week of heavy rain, extreme heat, dangerous AQI, or a government curfew can wipe out **20–40% of their monthly income** — with zero safety net.

> **Real scenario:** Ravi, a Zomato partner in Bengaluru's Koramangala zone, lost ₹4,200 in a single monsoon week. No coverage, no fallback, no way to file a claim.

---

## 💡 Our Solution

**KAVACH** is a zero-touch parametric income insurance platform built exclusively for food delivery partners. It monitors real-time environmental triggers and **automatically pays out fixed amounts — no claim forms, no admin approval, no waiting.**

### What Makes KAVACH Different

| Feature | Generic Solutions | KAVACH |
|---|---|---|
| Claims Process | Manual form + admin approval | **Fully automatic** — zero touch |
| Payout Model | Variable, unknown amount | **Fixed payout** — worker knows upfront |
| Pricing Model | Monthly, fixed | Weekly AI-dynamic (₹29–₹79) |
| Fraud Detection | Basic rule checks | 3-layer ML anomaly detection |
| Risk Scoring | City-level | Ward/zone-level hyper-local |

---

## ⚙️ How It Works (4 Deliverables)

### 1️⃣ Registration Process
```
📱 Enter phone → Set password → Verify 6-digit OTP → GPS detects zone → Done
```
- OTP-based + password authentication (bcrypt hashed)
- GPS auto-detects nearest delivery zone via Haversine matching
- Onboarding in 4 steps, under 60 seconds

### 2️⃣ Insurance Policy Management
```
📋 AI recommends plan based on zone risk → Worker selects plan → Weekly coverage starts
```
- 3 tiers: Shield Lite (₹29/wk), Shield Core (₹49/wk), Shield Max (₹79/wk)
- Worker sees **exact fixed payout** for each trigger type before purchasing
- Policies are weekly (matches Zomato/Swiggy payout cadence)

### 3️⃣ Dynamic Premium Calculation (XGBoost ML Model)
```
🤖 Zone risk × Season × Claim history × Trust Score → Personalized premium
```
- XGBoost model trained on weather data, zone risk profiles, and worker history
- Recalculated per worker per week
- Factors: flood risk, AQI average, heat index, forecast, trust score, weeks active

### 4️⃣ Claims Management (Fully Automatic)
```
🌧️ Trigger fires → Fraud ML scores claim → Auto-approve → Fixed ₹ via UPI
```
- **NO admin approval. NO manual review.** System detects → System pays.
- Fixed payout per trigger per plan:

| Trigger | Shield Lite | Shield Core | Shield Max |
|---------|------------|-------------|------------|
| 🌧️ Heavy Rain | ₹200 | ₹350 | ₹500 |
| 🌡️ Extreme Heat | ₹150 | ₹250 | ₹400 |
| 🏭 Severe AQI | ₹200 | ₹300 | ₹450 |
| 🚧 Curfew/Strike | ₹250 | ₹400 | ₹600 |
| 📵 App Downtime | ₹100 | ₹175 | ₹250 |
| 🌫️ Dense Fog | ₹150 | ₹250 | ₹350 |

> **Edge case:** If a worker doesn't receive a payout they expected, they contact customer care. No admin panel approval flow exists by design.

---

## 💰 Weekly Premium Model

| Plan | Weekly Premium | Max Weekly Coverage | Best For |
|---|---|---|---|
| 🟢 Shield Lite | ₹29/week | ₹750 | Low-risk zones, < 8 hrs/day |
| 🔵 Shield Core | ₹49/week | ₹1,200 | Standard rider, moderate risk |
| 🟡 Shield Max | ₹79/week | ₹2,000 | High-risk zones, 10+ hrs/day |

### Dynamic Pricing Formula
```
Final Premium = Base × Zone Risk × Season × Claim History × Trust Score
```

---

## ⚡ Parametric Triggers (6 Automated Events)

All triggers polled every 30 minutes via async background service. When threshold is met in a worker's zone, payout fires automatically.

| # | Trigger | API Source | Threshold |
|---|---------|-----------|-----------|
| T1 | Heavy Rain | OpenWeatherMap | ≥ 15mm/hr for 45+ min |
| T2 | Extreme Heat | OpenWeatherMap | Feels-like ≥ 45°C for 3+ hrs |
| T3 | Severe AQI | CPCB API | AQI > 400 for 4+ hrs |
| T4 | Curfew/Strike | GNews + DistilBERT NLP | NLP confidence ≥ 85% |
| T5 | App Downtime | Platform Status (mock) | > 2 hrs unavailable |
| T6 | Dense Fog | OpenWeatherMap | Visibility < 50m for 3+ hrs |

---

## 🤖 AI / ML Architecture

| Model | Algorithm | Purpose |
|-------|-----------|---------|
| Premium Engine | XGBoost Regressor | Dynamic weekly pricing per worker |
| Disruption Predictor | LSTM Time-Series | 7-day zone risk forecast |
| Fraud Detection | LSTM Autoencoder + Isolation Forest | 3-layer anomaly scoring |
| News Classifier | DistilBERT (fine-tuned) | Strike/curfew detection from news |

### Fraud Scoring
- Score < 0.7 → **Auto-approve** → Payout fires
- Score ≥ 0.7 → **Auto-reject** → Worker notified, can contact customer care

---

## 🏗️ Technical Architecture

| Layer | Technology |
|---|---|
| Worker Frontend | Next.js 16 (React, TypeScript) |
| Admin Dashboard | Next.js (same app, `/admin` routes) |
| API Backend | Node.js + Express |
| ML Service | Python + FastAPI |
| Database | PostgreSQL (Prisma ORM) |
| Cache | Redis (Upstash) |
| Auth | Phone + Password + OTP (bcrypt) |
| Weather APIs | OpenWeatherMap (live) |
| News API | GNews + curated fallback |
| Payments | Razorpay UPI (simulated) |

### Project Structure
```
KAVACH/
├── backend/                 # Express API (port 5000)
│   ├── src/
│   │   ├── routes/          # API endpoints: auth, workers, policies, claims, weather, chat
│   │   ├── services/        # Weather, news, trigger poller
│   │   └── config/          # Database, Redis
│   ├── prisma/schema.prisma # Database schema
│   └── .env                 # Environment variables
├── frontend-worker/         # Next.js worker app (port 3000)
│   └── src/app/
│       ├── page.tsx          # Login/Register
│       ├── (main)/dashboard/ # Worker dashboard
│       ├── (main)/plans/     # Insurance plans + fixed payouts
│       ├── (main)/alerts/    # Live news alerts
│       ├── (main)/profile/   # Trust score + profile
│       ├── (main)/payout/    # Claim payout screen
│       └── admin/            # Admin portal
└── ml-service/              # FastAPI ML microservice (port 8000)
    └── app/
        ├── models/           # XGBoost, LSTM, DistilBERT
        └── routers/          # Prediction endpoints
```

---

## 👤 Persona: Food Delivery Partners

**🛵 Ravi — Bengaluru, Koramangala** | ₹18K–22K/month | 10–14 hrs/day
> *"Lost ₹4,200 last monsoon week — no work, no pay, no help."*

**🚴 Meena — Mumbai, Dharavi** | ₹14K–18K/month | 8–12 hrs/day
> *"Cyclone halted deliveries for 3 days. Zero income buffer."*

**🏍️ Arjun — Delhi NCR, Noida** | ₹16K–20K/month | 9–13 hrs/day
> *"AQI 480 for 5 days. Worked anyway — no safety net if he didn't."*

---

## 👥 Team

**Team Name:** KAVACH
**University:** Parul University

| # | Name | Role |
|---|---|---|
| 1 | Hetvi Thakkar | Backend Engineer & Team Lead |
| 2 | Yash Ashok Goti | ML / AI Engineer |
| 3 | Satyam Patel | Mobile Developer |
| 4 | Krunal Gohel | Frontend Developer |
| 5 | Esha Parmar | Product Designer & QA |

---

## 🔗 Submission Links

- **GitHub Repository:** [https://github.com/yashgoti2106/KAVACH](https://github.com/yashgoti2106/KAVACH)
- **Demo Video (Phase 1):** [Google Drive](https://drive.google.com/file/d/11dpZEITZqcUM7ncOw3Aa2Fd7I-uHQ8jZ/view?usp=sharing)

---

*Built with purpose for Guidewire DEVTrails 2026 — Unicorn Chase.*
