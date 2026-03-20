# 🛡️ KAVACH — AI-Powered Parametric Income Shield for Gig Workers

> *"Kavach" (कवच) — Sanskrit for armor. Because every delivery partner deserves a safety net.*

[![DEVTrails 2026](https://img.shields.io/badge/Guidewire-DEVTrails%202026-0a66c2?style=flat-square)](https://devtrails.guidewire.com)
[![Phase](https://img.shields.io/badge/Phase-1%20%7C%20Seed-f59e0b?style=flat-square)]()
[![Persona](https://img.shields.io/badge/Persona-Food%20Delivery%20(Zomato%2FSwiggy)-ef4444?style=flat-square)]()
[![Platform](https://img.shields.io/badge/Platform-Mobile%20App%20(React%20Native)-38bdf8?style=flat-square)]()

---

## 📌 The Problem

India has **15M+ gig delivery workers** on platforms like Zomato and Swiggy. A single week of heavy rain, extreme heat, dangerous AQI, or a government curfew can wipe out **20–40% of their monthly income** — with zero safety net, no insurance, and no compensation.

When disruptions occur, they bear the full financial loss alone.

> **Real scenario:** Ravi, a Zomato partner in Bengaluru's Koramangala zone, lost ₹4,200 in a single monsoon week in 2023. He had no coverage, no fallback, and no way to file a claim — because no product existed to protect him.

This isn't a rare edge case. It happens to millions of workers, every monsoon, every summer heatwave, every pollution spike.

---

## 💡 Our Solution

**KAVACH** is a zero-touch parametric income insurance platform built exclusively for food delivery partners. It monitors real-time environmental and social disruption triggers and **automatically pays out lost income — no claim forms, no human approval, no waiting.**

When rainfall crosses threshold in your delivery zone → you get paid. That's it.

### What Makes KAVACH Different

| Feature | Generic Solutions | KAVACH |
|---|---|---|
| Claims Process | Manual form submission | Fully automated — zero touch |
| Pricing Model | Monthly, fixed | Weekly AI-dynamic (₹29–₹79) |
| Fraud Detection | Basic rule checks | 3-layer anomaly detection system |
| Risk Scoring | City-level | Ward/zone-level hyper-local |
| Onboarding | English-only web form | Vernacular mobile + WhatsApp bot |
| Vision | Insurance product | Gig worker financial identity layer |

---

## 👤 Persona: Food Delivery Partners (Zomato / Swiggy)

**Why food delivery specifically — not e-commerce or grocery?**

- **Largest segment:** 8M+ active riders across Zomato + Swiggy alone
- **Highest weather sensitivity:** Rain stops food delivery operations within minutes; no deliveries = zero income
- **Most data-rich:** Dense zone-level delivery history enables accurate AI modeling
- **Peak hour overlap:** Lunch/dinner rush (12–2pm, 7–10pm) directly coincides with monsoon afternoon patterns
- **Clearest parametric triggers:** Weather thresholds are well-defined, verifiable, and non-disputable

### Persona Profiles

**🛵 Ravi — Bengaluru, Koramangala**
- Earnings: ₹18,000–22,000/month | Hours: 10–14 hrs/day
- Pain: *"Lost ₹4,200 last monsoon week — no work, no pay, no help."*

**🚴 Meena — Mumbai, Dharavi Zone**
- Earnings: ₹14,000–18,000/month | Hours: 8–12 hrs/day
- Pain: *"Cyclone Biparjoy halted deliveries for 3 days. Zero income buffer."*

**🏍️ Arjun — Delhi NCR, Noida Sector 18**
- Earnings: ₹16,000–20,000/month | Hours: 9–13 hrs/day
- Pain: *"AQI 480 for 5 days in November. Worked anyway — no safety net if he didn't."*

---

## ⚙️ How It Works

```
📱 Register via OTP
        ↓
📋 AI recommends weekly plan based on risk profile
        ↓
🌧️ External disruption occurs (rain, heat, AQI, curfew, app downtime)
        ↓
🤖 Parametric trigger API fires → fraud scoring runs automatically
        ↓
✅ Auto-approved (score < 0.3) → 💸 UPI payout in < 10 minutes
```

No claim form. No customer support call. No waiting period.

---

## 💰 Weekly Premium Model

Gig workers earn and think week-to-week. Monthly premiums feel too large; daily is too administrative. **Weekly pricing matches their Zomato/Swiggy payout cadence** — platforms pay out weekly earnings on Mondays. KAVACH auto-deducts premium at the same time, making it invisible overhead.

| Plan | Weekly Premium | Max Weekly Coverage | Best For |
|---|---|---|---|
| 🟢 Shield Lite | ₹29/week | ₹750 | Low-risk zones, < 8 hrs/day |
| 🔵 Shield Core | ₹49/week | ₹1,200 | Standard rider, moderate risk |
| 🟡 Shield Max | ₹79/week | ₹2,000 | High-risk zones, 10+ hrs/day |

### How AI Sets Your Weekly Price (Dynamic Premium Engine)

Pricing is not flat — it's recalculated every week per worker using this formula:

```
Final Weekly Premium = Base Premium × Zone Risk Multiplier × Season Multiplier
                       × Claim History Multiplier × Trust Score Multiplier

Where:
  Base Premium             = ₹29 / ₹49 / ₹79  (plan tier chosen by worker)
  Zone Risk Multiplier     = 0.85 (low-flood/AQI zone)  →  1.25 (high-risk zone)
  Season Multiplier        = 1.00 (normal)  →  1.35 (peak monsoon / severe heat season)
  Claim History Multiplier = 0.90 (no past claims)  →  1.20 (frequent claimer)
  Trust Score Multiplier   = 0.85 (high trust, 18+ months)  →  1.00 (new/unverified)
```

**Example — Ravi, Koramangala (low-risk zone, monsoon week, clean history, 6-month Trust Score):**
`₹49 × 0.90 × 1.20 × 1.00 × 0.90 = ₹47.63/week`

**Example — Arjun, Noida (high-risk zone, peak summer, 2 prior claims, new worker):**
`₹49 × 1.25 × 1.35 × 1.15 × 1.00 = ₹95.09 → capped at Shield Max ₹79/week`

| Factor | Range |
|---|---|
| 📍 Zone-level flood/AQI/heat historical data | 0.85 – 1.25× |
| ☁️ 7-day ahead weather forecast (IMD/OpenWeather) | 1.00 – 1.35× |
| 🕐 Claim history multiplier | 0.90 – 1.20× |
| ⭐ Trust Score multiplier | 0.85 – 1.00× |

> The model prices **risk**, not the person. Two workers on the same plan in different zones will pay different premiums — that's the point.

---

## ⚡ Parametric Triggers (6 Automated Events)

All triggers are monitored in real-time via **Celery async workers** polling every 30 minutes. When a trigger condition is met in a worker's active zone **during active coverage hours**, payout initiates automatically — no action required from the worker.

### T1 — Heavy Rain Alert 🌧️
- **API:** OpenWeatherMap (free tier) + **Google Flood Hub API** (cross-validation)
- **Condition:** Rainfall ≥ 15mm/hr sustained for 45+ minutes in delivery zone
- **Payout:** ₹250–400/day
- **Confidence:** 94%

### T2 — Extreme Heat Index 🌡️
- **API:** IMD / Open-Meteo API
- **Condition:** Feels-like temperature ≥ 45°C for 3+ consecutive hours
- **Payout:** ₹150–300/day
- **Confidence:** 89%

### T3 — Severe AQI Pollution 🏭
- **API:** CPCB AQI API (India Government open data)
- **Condition:** AQI > 400 (Severe category) in worker's zone for 4+ hours
- **Payout:** ₹200–350/day
- **Confidence:** 91%

### T4 — Government Curfew / Strike 🚧
- **API:** NewsAPI + fine-tuned **DistilBERT NLP classifier** on regional news headlines
- **Condition:** NLP classifies headline as "disruption event" (curfew / strike / Section 144) with confidence ≥ 85%, corroborated by GPS inactivity drop > 60% in affected zone
- **Payout:** ₹300–500/day
- **Confidence:** 97%
- **NLP Detail:** DistilBERT fine-tuned on Times of India, NDTV, and regional language RSS feeds. Classifies news alerts as "disruption" vs. "normal" in real-time. Eliminates false positives from RSS-only approaches.

### T5 — Platform App Downtime 📵
- **API:** Zomato/Swiggy Status Pages (mock in Phase 1)
- **Condition:** App unavailable > 2 continuous hours in worker's region
- **Payout:** ₹100–200/day
- **Confidence:** 99%

### T6 — Dense Fog Alert 🌫️ *(New — Delhi NCR Specific)*
- **API:** IMD API
- **Condition:** Visibility < 50m sustained for 3+ hours in worker's zone
- **Payout:** ₹150–250/day
- **Confidence:** 92%
- **Rationale:** Delhi NCR winters combine AQI spikes with dense fog simultaneously — visibility below 50m makes outdoor food delivery physically dangerous and causes platform order volumes to collapse. This trigger is especially relevant for our Arjun persona (Noida Sector 18) during November–February.

> **Trigger Validation:** Every trigger is cross-validated against ≥2 independent API sources before payout fires. A single-source reading is insufficient — redundancy is mandatory. T1 (Rain) additionally uses Google Flood Hub for ward-level flood confirmation.

---

## 🤖 AI / ML Architecture

### Model 1: Dynamic Premium Engine
- **Algorithm:** XGBoost Regressor
- **Inputs:** 7-day weather forecast, zone historical risk data, worker hours, platform demand score, Trust Score
- **Output:** Weekly premium price (₹29–₹79) per worker per zone
- **Training Data:** 3 years of IMD weather records + synthetic zone-delivery correlation data

### Model 2: Disruption Predictor
- **Algorithm:** LSTM (Time-Series Forecasting)
- **Inputs:** Historical weather patterns by zone, seasonal disruption calendar, IMD monsoon forecast
- **Output:** Zone-level risk heatmap for next 7 days
- **Use Case:** Proactive worker notification — *"High rain risk Thursday–Friday, your coverage auto-scales"*

### Model 3: Three-Layer Fraud Detection System

Fraud is not a single check — it's a layered scoring pipeline:

**Layer 1 — Isolation Forest (Individual Behavioral Deviation)**
Detects when a worker's current claim behavior deviates from their own historical baseline. A worker who usually works 6–11pm claiming a 10am disruption triggers this layer.

**Layer 2 — Zone Population Statistics (Community Baseline)**
Compares individual claim against the distribution of all claims in that zone during the same trigger event. If 800 workers in the zone got rained out and 795 claimed, one non-claiming worker is the anomaly. If only 12 workers claimed in a zone-wide event, every claim gets scrutinized.

**Layer 3 — LSTM Autoencoder (Temporal Sequence Anomaly)**
Extends our disruption LSTM to reconstruct "normal" worker activity sequences. High reconstruction error signals behavioral anomaly even when individual data points look clean.

**Combined Fraud Probability Score (0–1):**
- Score < 0.3 → Auto-approve → Payout initiates
- Score 0.3–0.7 → Human review queue (lightweight, 2-4 hr SLA)
- Score > 0.7 → Auto-reject → Worker notified with appeal option

> This pipeline ensures no legitimate claim is wrongly denied while catching organized fraud efficiently. The 10% middle band that goes to review means we're not over-automating where real ambiguity exists.

### Model 4: NLP Social Disruption Classifier
- **Algorithm:** DistilBERT (fine-tuned for Indian news classification)
- **Inputs:** Real-time headlines from NewsAPI, Times of India RSS, NDTV, regional language feeds
- **Output:** Binary classification — "Disruption Event" (curfew/strike/closure) vs. "Normal News" with confidence score
- **Why DistilBERT over simple RSS keywords:** Keyword matching produces false positives ("strike" in a cricket headline). A fine-tuned NLP model understands context — it knows "transport workers' strike in Noida affecting deliveries" is a trigger event but "bowlers strike out batsmen" is not.
- **Training:** Fine-tuned on labeled Indian news dataset — disruption events from 2018–2024



A known vulnerability in GPS-based claims: a worker gives their phone to someone who IS in the trigger zone. GPS validates. They were never actually unable to work.

**Our multi-signal defense:**

1. **Activity Fingerprint Check** — Cross-reference platform delivery assignments during claimed disruption. A genuine disruption shows zero accepted/rejected orders on Zomato/Swiggy from that account.
2. **Motion Pattern Analysis** — A stationary phone in a rain zone looks different from a rider's motion signature. Accelerometer + GPS velocity patterns are analyzed.
3. **Behavioral Baseline Matching** — Worker's GPS must be within their typical operating cluster (within ~3km radius of usual zones). Sudden location 12km away is flagged.
4. **Soft Deterrence — Declaration Prompt** — One-tap fraud declaration at payout initiation. Creates legal audit trail. Most casual fraudsters won't bother.

### Community Trust Score (Innovation Layer)

Every worker builds a **Trust Score** over time based on:
- Claim legitimacy history
- GPS behavioral consistency
- Platform activity cross-validation
- Peer-reported reliability

High-trust workers unlock premium discounts of up to ₹12/week. This creates a **virtuous loyalty loop** — honest workers pay less, stay longer, and cost less to serve.

> **Long-term vision:** The Trust Score becomes the first financial credibility layer for gig workers with zero formal credit history — a potential **credit bureau equivalent for India's informal workforce**. A worker with 18 months of verified KAVACH claims has a financial track record that no bank currently recognizes.

---

## 🏗️ Technical Architecture

### Platform Choice: Mobile App (React Native) + WhatsApp Bot

**Why mobile-first?** Gig workers interact exclusively via mobile apps. A web interface creates unnecessary friction. React Native gives us a single codebase for Android (primary market) and iOS.

**Why WhatsApp as a secondary channel?** Most gig workers live in WhatsApp — not apps. A WhatsApp bot handles enrollment confirmation, weekly coverage status, payout alerts, and basic queries without requiring another app install.

**Why vernacular-first onboarding?** Ravi in Bengaluru may speak Kannada, not English. The onboarding flow supports Kannada, Hindi, Marathi, Tamil, and Telugu with voice prompt options for low-literacy scenarios.

### Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| Mobile Frontend | React Native | Cross-platform; offline-capable; Android primary |
| Web Dashboard | Next.js + TailwindCSS | Admin & insurer analytics; fast SSR |
| API Backend | Node.js + Express | REST APIs for auth, policy, claims |
| ML Service | Python + FastAPI | XGBoost, LSTM & DistilBERT inference as microservice |
| Async Task Queue | **Celery + Redis** | Background trigger polling every 30 min; non-blocking payout processing |
| Database | PostgreSQL + Redis | Relational for policies/claims; Redis for trigger cache + Celery broker |
| Auth | Firebase Auth | OTP-based mobile auth — zero friction for gig workers |
| Payments (Mock) | Razorpay Test Mode | Simulated UPI payouts to worker's linked account |
| Trigger APIs | OpenWeatherMap, CPCB, IMD, **Google Flood Hub** | Free tiers + purpose-built flood API for ward-level accuracy |
| NLP | **NewsAPI + DistilBERT** | Fine-tuned classifier for social disruption detection |
| Notifications | Firebase FCM + WhatsApp Business API | Push + WhatsApp dual channel |
| ML Training | scikit-learn, XGBoost, Keras, HuggingFace Transformers | Offline training; FastAPI inference |

### DevOps & Infrastructure

| Component | Technology | Purpose |
|---|---|---|
| CI/CD | **GitHub Actions** | Auto-run tests and deploy on every push to main |
| Error Monitoring | **Sentry** | Real-time error tracking and alerting |
| Metrics & Observability | **Grafana + Prometheus** | Monitor trigger polling health, payout latency, API uptime |
| Containerization | **Docker** | Consistent dev/prod environments across all services |
| Hosting | AWS EC2 / Render (dev) | Backend + ML service deployment |

> **Why Celery matters for KAVACH specifically:** Trigger polling cannot block the main API thread. When 50,000 workers are covered simultaneously, checking 6 trigger APIs every 30 minutes for each zone is a background job — not a request-response cycle. Celery workers handle this asynchronously, ensuring the main app stays responsive regardless of polling load.

---

## ⚠️ Known Constraints & Honest Limitations

### Basis Risk Problem
A core challenge in parametric insurance: the trigger threshold may not be met in a worker's specific ward even though a genuine disruption occurred nearby. Our mitigation:
- **Partial trigger mechanism:** If a worker's ward is within 2km of a triggered zone and their GPS shows they stopped moving during the event, a partial payout (60% of full rate) is released
- **Appeal flow:** Worker can flag a missed trigger within 24 hours; cross-validated manually within 4 hours

### Simultaneous Mass Trigger / Insurer Solvency
A category 3 cyclone hits Mumbai — 50,000 workers trigger simultaneously. How does KAVACH not go bankrupt?

Our model assumes:
- **Reserve Fund:** 30% of premium revenue held in liquid reserve, never invested in volatile instruments
- **Reinsurance Partnership:** KAVACH operates as a technology layer on top of a licensed reinsurer (e.g., GIC Re or Munich Re India) who absorbs tail-risk events beyond a defined threshold
- **Zone Exposure Cap:** Maximum aggregate payout per zone per week is capped; excess triggers proportional payouts (disclosed to workers at enrollment)

### Cold Start Problem
New worker, day 1 — no GPS history, no platform data, no behavioral baseline. Fallback:
- Zone-average baseline pricing until 4 weeks of data accumulates
- Fraud scoring defaults to population-level Layer 2 only (no individual baseline available)
- Worker flagged as "Unverified" tier — Trust Score starts at neutral 0.5

### Regulatory Framing (IRDAI)
KAVACH is a technology and distribution platform, not a licensed insurer. In the Indian market, parametric insurance products fall under IRDAI jurisdiction. Our model:
- White-label partnership with a licensed general insurer (the insurer underwrites the product; KAVACH provides the tech + distribution)
- This mirrors how Digit Insurance, Acko, and similar platforms operate in India
- In prototype/hackathon context, we simulate this partnership layer

---

## 🚀 6-Week Development Roadmap

### Phase 1 — Seed (Weeks 1–2): Ideation & Foundation ✅
- [x] Product concept and persona definition
- [x] Premium model design (weekly tiers + dynamic AI formula)
- [x] 6 parametric trigger specifications (incl. Fog + NLP curfew detection)
- [x] ML architecture design (XGBoost + LSTM + Isolation Forest + DistilBERT)
- [x] Fraud defense multi-layer design + GPS edge case mitigation
- [x] Tech stack finalization (incl. Celery, Google Flood Hub, DevOps)
- [ ] GitHub repo setup + README (this document)
- [ ] 2-minute strategy video

### Phase 2 — Scale (Weeks 3–4): Automation & Protection
- [ ] Worker registration + OTP onboarding (vernacular)
- [ ] Insurance policy management module
- [ ] Dynamic premium calculation engine (XGBoost — at least mock predictions)
- [ ] Claims management with parametric trigger integration (3–5 triggers live)
- [ ] Fraud scoring pipeline (Layer 1 + Layer 2 minimum)
- [ ] 2-minute demo video

### Phase 3 — Soar (Weeks 5–6): Scale & Optimize
- [ ] Advanced fraud detection — LSTM Autoencoder (Layer 3) + GPS motion analysis
- [ ] Simulated instant payout via Razorpay test mode / UPI sandbox
- [ ] Worker dashboard: earnings protected, active coverage, risk forecast
- [ ] Insurer/admin dashboard: loss ratios, zone heatmaps, predictive claim analytics
- [ ] Trust Score visible to workers
- [ ] 5-minute final demo video + pitch deck (PDF)

---

## 📊 Business Model Snapshot

| Metric | Estimate |
|---|---|
| Target workers (Year 1) | 50,000 in 3 cities |
| Avg premium/worker/week | ₹49 |
| Annual premium revenue | ₹12.7 Cr |
| Loss ratio target | 55–65% |
| Reserve requirement | 30% of premium |
| Distribution cost | Near-zero (B2B2C via Zomato/Swiggy) |

### B2B2C Distribution Strategy

The hardest problem in gig insurance is **distribution** — convincing a delivery rider to download yet another app.

Our answer: **partner with Zomato and Swiggy directly.** They embed KAVACH enrollment in their partner app's earnings section. They potentially subsidize ₹15–20/week of premium as a **worker retention benefit** — lower churn = higher platform revenue. KAVACH gets zero-cost distribution. Workers get affordable coverage they trust because it comes through a platform they already use daily.

---

## 👥 Team

**Team Name:** [Your Team Name]
**University:** [Your University]

| # | Name | Role | Responsibilities |
|---|---|---|---|
| 1 | [Hetvi Thakkar] | Backend Engineer & Team Lead | Node.js API, PostgreSQL, Celery task queue, trigger API integrations |
| 2 | [Yash Ashok Goti] | ML / AI Engineer | XGBoost premium model, Isolation Forest + LSTM Autoencoder fraud detection, DistilBERT NLP classifier |
| 3 | [Satyam Patel] | Mobile Developer | React Native worker app, GPS tracking, Firebase push notifications, UPI payout UI |
| 4 | [Krunal Gohel] | Frontend Developer | Next.js admin dashboard, analytics views, zone heatmap, Recharts visualizations |
| 5 | [Esha Parmar] | Product Designer & QA | UX/UI design, vernacular onboarding flow, wireframes, testing & documentation |

---

## 🔗 Submission Links

- **GitHub Repository:** *(https://github.com/yashgoti2106/KAVACH)*
- **Demo Video (Phase 1):** (https://drive.google.com/file/d/11dpZEITZqcUM7ncOw3Aa2Fd7I-uHQ8jZ/view?usp=sharing)
- **Prototype / Wireframes:** (https://claude.ai/public/artifacts/ac844051-1597-4065-afa5-c975081b6c47) (this not the main prototype , its just a reference)

---

*Built with purpose for Guidewire DEVTrails 2026 — Unicorn Chase.*
*"Build fast. Spend smart. Don't go broke."*
