/**
 * KAVACH Worker App — Frontend Logic
 * Mobile-first worker-facing application.
 */

const API = "http://localhost:5000/api";
let currentWorker = null;

// ── Screen Navigation ────────────────────────────────────────
function showScreen(name) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(`screen-${name}`).classList.add("active");

  // Update bottom nav
  document.querySelectorAll(".bottom-nav-item").forEach(b => b.classList.remove("active"));
  const navBtn = document.querySelector(`#screen-${name} .bottom-nav-item[onclick*="'${name}'"]`);
  if (navBtn) navBtn.classList.add("active");

  if (name === "home") loadHomeDashboard();
  if (name === "payouts") loadPayoutHistory();
  if (name === "plans") loadPlans();
  if (name === "profile") loadProfile();
}

// ── OTP Login ────────────────────────────────────────────────
function sendOTP() {
  const phone = document.getElementById("login-phone").value.replace(/\s/g, "");
  if (phone.length < 10) return alert("Enter a valid 10-digit number");

  document.getElementById("login-step-1").style.display = "none";
  document.getElementById("login-step-2").style.display = "block";
  document.getElementById("otp-phone").textContent = `+91 ${phone}`;

  // Focus first OTP box
  document.querySelector(".otp-box").focus();
}

function otpNext(el, idx) {
  if (el.value.length === 1 && idx < 4) {
    document.querySelectorAll(".otp-box")[idx].focus();
  }
}

async function verifyOTP() {
  // In the hackathon demo, we simulate OTP verification
  // Pick a random worker from the database for demo
  showToast("✅ OTP Verified!");

  try {
    const data = await fetch(`${API}/workers`).then(r => r.json());
    if (data.workers.length > 0) {
      // Try to match by phone or pick first worker
      const phone = document.getElementById("login-phone").value.replace(/\s/g, "");
      currentWorker = data.workers.find(w => w.phone.endsWith(phone)) || data.workers[0];
      localStorage.setItem("kavach_worker", JSON.stringify(currentWorker));
      showScreen("home");
    } else {
      alert("No workers found. Please register via the admin dashboard first.");
    }
  } catch (err) {
    alert("Backend not available. Make sure the server is running on port 5000.");
  }
}

// ── Home Dashboard ───────────────────────────────────────────
async function loadHomeDashboard() {
  if (!currentWorker) return;

  // Set greeting based on time
  const hour = new Date().getHours();
  const greetings = { morning: "Good Morning ☀️", afternoon: "Good Afternoon 🌤️", evening: "Good Evening 🌙" };
  document.getElementById("greeting").textContent = hour < 12 ? greetings.morning : hour < 17 ? greetings.afternoon : greetings.evening;

  document.getElementById("worker-name").textContent = currentWorker.name;
  document.getElementById("trust-value").textContent = currentWorker.trust_score.toFixed(2);

  // Load active policy
  try {
    const workerData = await fetch(`${API}/workers/${currentWorker.worker_id}`).then(r => r.json());
    currentWorker = workerData.worker; // refresh

    const policy = workerData.active_policy;
    if (policy) {
      document.getElementById("coverage-plan").textContent = policy.plan;
      document.getElementById("coverage-premium").textContent = `₹${policy.premium_amount}/wk`;
      document.getElementById("coverage-max").textContent = `₹${policy.max_coverage.toLocaleString()}/wk`;
      document.getElementById("coverage-end").textContent = policy.end_date;
    } else {
      document.getElementById("coverage-plan").textContent = "No Active Plan";
      document.querySelector(".coverage-dot").classList.remove("active");
      document.querySelector(".coverage-label").textContent = "NO COVERAGE";
      document.querySelector(".coverage-label").style.color = "var(--red)";
    }

    // Claims stats
    const claims = workerData.recent_claims || [];
    const approved = claims.filter(c => c.status === "approved");
    const totalProtected = approved.reduce((s, c) => s + (c.payout_amount || 0), 0);

    document.getElementById("total-protected").textContent = `₹${totalProtected.toLocaleString()}`;
    document.getElementById("total-claims").textContent = claims.length;

    // Recent payouts
    const payoutsDiv = document.getElementById("recent-payouts");
    if (approved.length > 0) {
      payoutsDiv.innerHTML = approved.slice(0, 3).map(c => payoutItem(c)).join("");
    } else {
      payoutsDiv.innerHTML = '<p class="empty-state">No payouts yet. You\'re covered for disruptions! 🛡️</p>';
    }
  } catch (err) {
    console.error("Home load failed:", err);
  }

  // Zone risk (simulated based on zone data)
  loadZoneRisk();
  document.getElementById("zone-badge").textContent = `${currentWorker.zone_id} · ${currentWorker.city}`;
}

function loadZoneRisk() {
  const zoneRisks = {
    "BLR-KRM": { rain: 60, heat: 30, aqi: 15, note: "Monsoon risk moderate. Stay alert for evening showers." },
    "BLR-INR": { rain: 50, heat: 25, aqi: 12, note: "Low risk this week. Ride safe!" },
    "MUM-DRV": { rain: 85, heat: 35, aqi: 22, note: "⚠️ High monsoon risk! Your coverage auto-scales." },
    "MUM-AND": { rain: 75, heat: 30, aqi: 20, note: "Moderate rain risk. Coverage active." },
    "DEL-NOI": { rain: 20, heat: 70, aqi: 80, note: "⚠️ Severe AQI expected. Heat wave likely." },
    "DEL-GGN": { rain: 25, heat: 75, aqi: 85, note: "⚠️ Critical AQI. Coverage includes pollution protection." },
    "HYD-HIB": { rain: 45, heat: 55, aqi: 18, note: "Moderate heat. Stay hydrated!" },
    "CHN-T-NAG": { rain: 70, heat: 40, aqi: 10, note: "Heavy rain possible. Coverage active." },
    "PUN-KTH": { rain: 35, heat: 25, aqi: 10, note: "Low risk. Great week for deliveries!" },
  };

  const risk = zoneRisks[currentWorker.zone_id] || { rain: 30, heat: 30, aqi: 30, note: "Checking zone data..." };

  setRiskBar("rain", risk.rain);
  setRiskBar("heat", risk.heat);
  setRiskBar("aqi", risk.aqi);
  document.getElementById("risk-note").textContent = risk.note;
}

function setRiskBar(type, pct) {
  const bar = document.getElementById(`risk-${type}-bar`);
  const label = document.getElementById(`risk-${type}`);
  bar.style.width = `${pct}%`;
  bar.className = `risk-bar-fill ${pct > 60 ? 'risk-high' : pct > 30 ? 'risk-med' : 'risk-low'}`;
  label.textContent = pct > 60 ? "High" : pct > 30 ? "Medium" : "Low";
}

// ── Payout History ───────────────────────────────────────────
async function loadPayoutHistory() {
  if (!currentWorker) return;
  try {
    const data = await fetch(`${API}/claims?worker_id=${currentWorker.worker_id}`).then(r => r.json());
    const approved = data.claims.filter(c => c.status === "approved");
    const total = approved.reduce((s, c) => s + (c.payout_amount || 0), 0);

    document.getElementById("payout-total").textContent = `₹${total.toLocaleString()}`;

    const listDiv = document.getElementById("payout-list-full");
    if (data.claims.length > 0) {
      listDiv.innerHTML = '<div style="padding:0 1rem">' +
        data.claims.map(c => payoutItem(c)).join("") +
        '</div>';
    } else {
      listDiv.innerHTML = '<p class="empty-state">No claims yet. Run a trigger simulation from the admin dashboard to see payouts here!</p>';
    }
  } catch {}
}

function payoutItem(c) {
  const emojis = { heavy_rain: '🌧️', extreme_heat: '🌡️', severe_aqi: '🏭', curfew_strike: '🚧', app_downtime: '📵', dense_fog: '🌫️' };
  const emoji = emojis[c.trigger_type] || '⚡';
  const date = new Date(c.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  return `
    <div class="payout-item">
      <div class="payout-left">
        <div class="payout-emoji">${emoji}</div>
        <div>
          <div class="payout-trigger">${c.trigger_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
          <div class="payout-date">${date} · ${c.status === 'approved' ? '✅ Approved' : c.status === 'rejected' ? '❌ Rejected' : '🔍 Under Review'}</div>
        </div>
      </div>
      <div>
        ${c.status === 'approved' ? `<div class="payout-amount">+₹${c.payout_amount}</div>` : `<div class="payout-pending">${c.status}</div>`}
      </div>
    </div>
  `;
}

// ── Plans ────────────────────────────────────────────────────
async function loadPlans() {
  if (!currentWorker) return;

  // Get AI recommendation
  try {
    const data = await fetch(`${API}/policies/calculate-premium`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ worker_id: currentWorker.worker_id }),
    }).then(r => r.json());

    const rec = data.recommendation;
    const aiDiv = document.getElementById("ai-recommendation");
    aiDiv.style.display = "block";
    document.getElementById("ai-rec-text").textContent =
      `Based on your zone (${currentWorker.zone_id}) and profile, we recommend ${rec.tier} at ₹${rec.premium_amount}/week with ₹${rec.max_coverage} max coverage.`;
  } catch {}
}

async function selectPlan(plan) {
  if (!currentWorker) return;

  try {
    const res = await fetch(`${API}/policies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ worker_id: currentWorker.worker_id, plan }),
    }).then(r => r.json());

    showToast(`✅ ${plan} activated!`);
    showScreen("home");
  } catch (err) {
    alert("Failed to purchase plan: " + err.message);
  }
}

// ── Profile ──────────────────────────────────────────────────
function loadProfile() {
  if (!currentWorker) return;
  const w = currentWorker;

  document.getElementById("profile-avatar").textContent = w.name.charAt(0);
  document.getElementById("profile-name").textContent = w.name;
  document.getElementById("profile-zone").textContent = `${w.zone_id} · ${w.city} · ${w.area}`;
  document.getElementById("profile-platform").textContent = w.platform;
  document.getElementById("profile-hours").textContent = `${w.avg_daily_hours}h`;
  document.getElementById("profile-weeks").textContent = w.weeks_active;
  document.getElementById("profile-phone").textContent = w.phone;
  document.getElementById("profile-id").textContent = w.worker_id;
  document.getElementById("profile-earnings").textContent = `₹${w.monthly_earnings?.toLocaleString() || '—'}/mo`;

  // Trust meter
  const trust = w.trust_score;
  document.getElementById("trust-meter-fill").style.width = `${trust * 100}%`;
  document.getElementById("trust-score-display").textContent = trust.toFixed(3);

  if (trust > 0.7) {
    document.getElementById("trust-desc").textContent = "🌟 Excellent! You qualify for premium discounts of up to ₹12/week.";
  } else if (trust > 0.4) {
    document.getElementById("trust-desc").textContent = "Your trust score is building. Keep claiming legitimately to unlock discounts!";
  } else {
    document.getElementById("trust-desc").textContent = "Your score is low. Consistent legitimate behavior will improve it over time.";
  }
}

// ── Helpers ──────────────────────────────────────────────────
function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}

function logout() {
  currentWorker = null;
  localStorage.removeItem("kavach_worker");
  document.getElementById("login-step-1").style.display = "block";
  document.getElementById("login-step-2").style.display = "none";
  document.getElementById("login-phone").value = "";
  showScreen("login");
  // Reset screen to show login
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById("screen-login").classList.add("active");
}

// ── Init ─────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Check if already logged in
  const saved = localStorage.getItem("kavach_worker");
  if (saved) {
    currentWorker = JSON.parse(saved);
    showScreen("home");
  }
});
