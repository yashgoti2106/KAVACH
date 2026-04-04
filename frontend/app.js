/**
 * KAVACH Admin Dashboard — Frontend Logic
 */

const API = "http://localhost:5000/api";

// ── Page Navigation ──────────────────────────────────────────
function switchPage(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  document.getElementById(`page-${page}`).classList.add("active");
  document.querySelector(`[data-page="${page}"]`).classList.add("active");

  if (page === "overview") refreshDashboard();
  if (page === "workers") loadWorkers();
  if (page === "policies") loadPolicies();
  if (page === "claims") loadClaims();
  if (page === "triggers") loadTriggers();
  if (page === "simulate") loadWorkerDropdown();
}

// ── Dashboard Overview ───────────────────────────────────────
async function refreshDashboard() {
  try {
    const [stats, zones, plans, activity] = await Promise.all([
      fetch(`${API}/dashboard/stats`).then(r => r.json()),
      fetch(`${API}/dashboard/zone-breakdown`).then(r => r.json()),
      fetch(`${API}/dashboard/plan-distribution`).then(r => r.json()),
      fetch(`${API}/dashboard/recent-activity`).then(r => r.json()),
    ]);

    // Stats cards
    document.getElementById("stat-workers").textContent = stats.workers.active;
    document.getElementById("stat-policies").textContent = stats.policies.active;
    document.getElementById("stat-claims").textContent = stats.claims.total;
    document.getElementById("stat-payouts").textContent = `₹${stats.payouts.total_amount.toLocaleString()}`;
    document.getElementById("stat-triggers").textContent = stats.triggers.events_fired;
    document.getElementById("stat-trust").textContent = stats.risk.avg_trust_score.toFixed(2);

    // Zone breakdown table
    document.getElementById("zone-breakdown").innerHTML = `
      <table>
        <thead><tr><th>Zone</th><th>City</th><th>Workers</th><th>Claims</th><th>Payouts</th><th>Trust</th></tr></thead>
        <tbody>
          ${zones.zones.map(z => `
            <tr>
              <td><span class="badge badge-blue">${z.zone_id}</span></td>
              <td>${z.city} — ${z.area}</td>
              <td>${z.worker_count}</td>
              <td>${z.claim_count}</td>
              <td>₹${z.total_payouts.toLocaleString()}</td>
              <td>
                <span class="trust-bar"><span class="trust-bar-fill" style="width:${z.avg_trust*100}%;background:${z.avg_trust>0.7?'var(--accent-green)':z.avg_trust>0.4?'var(--accent-orange)':'var(--accent-red)'}"></span></span>
                ${z.avg_trust.toFixed(2)}
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;

    // Plan distribution bars
    const maxCount = Math.max(...plans.distribution.map(p => p.count), 1);
    const planColors = { "Shield Lite": "var(--accent-green)", "Shield Core": "var(--accent-blue)", "Shield Max": "var(--accent-orange)" };
    document.getElementById("plan-distribution").innerHTML = plans.distribution.map(p => `
      <div class="plan-bar">
        <div class="plan-bar-header">
          <span>${p.plan}</span>
          <span>${p.count} workers — ₹${p.revenue}/week</span>
        </div>
        <div class="plan-bar-track">
          <div class="plan-bar-fill" style="width:${(p.count/maxCount)*100}%;background:${planColors[p.plan]||'var(--accent-blue)'}"></div>
        </div>
      </div>
    `).join("");

    // Recent activity
    document.getElementById("recent-activity").innerHTML = activity.recent_claims.length > 0 ? `
      <table>
        <thead><tr><th>Claim ID</th><th>Worker</th><th>Zone</th><th>Trigger</th><th>Payout</th><th>Fraud Score</th><th>Status</th></tr></thead>
        <tbody>
          ${activity.recent_claims.slice(0, 10).map(c => `
            <tr>
              <td style="font-family:monospace;font-size:0.75rem">${c.claim_id}</td>
              <td>${c.worker_name || c.worker_id}</td>
              <td><span class="badge badge-blue">${c.zone_id || '—'}</span></td>
              <td>${triggerEmoji(c.trigger_type)} ${c.trigger_type}</td>
              <td>₹${c.payout_amount}</td>
              <td>${fraudBadge(c.fraud_score)}</td>
              <td>${statusBadge(c.status)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    ` : '<p class="sim-placeholder">No claims yet. Run a trigger simulation to see data here!</p>';

    // Check ML service health
    try {
      await fetch("http://localhost:8000/health");
      document.querySelector(".sidebar-footer").innerHTML = '<div class="status-dot online"></div><span>ML Service: Active</span>';
    } catch {
      document.querySelector(".sidebar-footer").innerHTML = '<div class="status-dot" style="background:var(--accent-red)"></div><span>ML Service: Offline</span>';
    }
  } catch (err) {
    console.error("Dashboard load failed:", err);
  }
}

// ── Workers ──────────────────────────────────────────────────
async function loadWorkers() {
  const search = document.getElementById("worker-search")?.value || "";
  const url = search ? `${API}/workers?search=${encodeURIComponent(search)}` : `${API}/workers`;
  const data = await fetch(url).then(r => r.json());

  document.getElementById("workers-table").innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Name</th><th>Phone</th><th>Zone</th><th>City</th><th>Platform</th><th>Hours/Day</th><th>Trust</th><th>Status</th></tr></thead>
      <tbody>
        ${data.workers.map(w => `
          <tr>
            <td style="font-family:monospace;font-size:0.75rem">${w.worker_id}</td>
            <td><strong>${w.name}</strong></td>
            <td>${w.phone}</td>
            <td><span class="badge badge-blue">${w.zone_id}</span></td>
            <td>${w.city}</td>
            <td>${w.platform}</td>
            <td>${w.avg_daily_hours}h</td>
            <td>
              <span class="trust-bar"><span class="trust-bar-fill" style="width:${w.trust_score*100}%;background:${w.trust_score>0.7?'var(--accent-green)':w.trust_score>0.4?'var(--accent-orange)':'var(--accent-red)'}"></span></span>
              ${w.trust_score.toFixed(2)}
            </td>
            <td>${statusBadge(w.status)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

// ── Policies ─────────────────────────────────────────────────
async function loadPolicies() {
  const data = await fetch(`${API}/policies`).then(r => r.json());

  document.getElementById("policies-table").innerHTML = `
    <table>
      <thead><tr><th>Policy ID</th><th>Worker</th><th>Zone</th><th>Plan</th><th>Premium</th><th>Coverage</th><th>Period</th><th>Status</th></tr></thead>
      <tbody>
        ${data.policies.map(p => `
          <tr>
            <td style="font-family:monospace;font-size:0.75rem">${p.policy_id}</td>
            <td>${p.worker_name || p.worker_id}</td>
            <td><span class="badge badge-blue">${p.zone_id || '—'}</span></td>
            <td>${planBadge(p.plan)}</td>
            <td>₹${p.premium_amount}/wk</td>
            <td>₹${p.max_coverage}</td>
            <td style="font-size:0.75rem">${p.start_date} → ${p.end_date}</td>
            <td>${statusBadge(p.status)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

// ── Claims ───────────────────────────────────────────────────
async function loadClaims() {
  const filter = document.getElementById("claims-filter")?.value || "";
  const url = filter ? `${API}/claims?status=${filter}` : `${API}/claims`;
  const data = await fetch(url).then(r => r.json());

  document.getElementById("claims-table").innerHTML = data.claims.length > 0 ? `
    <table>
      <thead><tr><th>Claim ID</th><th>Worker</th><th>Zone</th><th>Trigger</th><th>Payout</th><th>Fraud Score</th><th>Decision</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>
        ${data.claims.map(c => `
          <tr>
            <td style="font-family:monospace;font-size:0.75rem">${c.claim_id}</td>
            <td>${c.worker_name || c.worker_id}</td>
            <td><span class="badge badge-blue">${c.zone_id || '—'}</span></td>
            <td>${triggerEmoji(c.trigger_type)} ${c.trigger_type.replace('_',' ')}</td>
            <td>₹${c.payout_amount}</td>
            <td>${fraudBadge(c.fraud_score)}</td>
            <td>${decisionBadge(c.fraud_decision)}</td>
            <td>${statusBadge(c.status)}</td>
            <td>
              ${c.status === 'under_review' ? `
                <button class="btn btn-sm btn-green" onclick="reviewClaim('${c.claim_id}','approved')">✅</button>
                <button class="btn btn-sm btn-red" onclick="reviewClaim('${c.claim_id}','rejected')">❌</button>
              ` : '—'}
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  ` : '<p class="sim-placeholder">No claims found. Create claims via trigger simulation!</p>';
}

async function reviewClaim(claimId, decision) {
  await fetch(`${API}/claims/${claimId}/review`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision }),
  });
  loadClaims();
}

// ── Triggers ─────────────────────────────────────────────────
async function loadTriggers() {
  const data = await fetch(`${API}/triggers`).then(r => r.json());

  document.getElementById("triggers-table").innerHTML = data.events.length > 0 ? `
    <table>
      <thead><tr><th>Event ID</th><th>Zone</th><th>Trigger</th><th>Value</th><th>Duration</th><th>Triggered</th><th>Payout Range</th><th>Confidence</th></tr></thead>
      <tbody>
        ${data.events.map(e => `
          <tr>
            <td style="font-family:monospace;font-size:0.75rem">${e.event_id}</td>
            <td><span class="badge badge-blue">${e.zone_id}</span></td>
            <td>${triggerEmoji(e.trigger_type)} ${e.trigger_type.replace('_',' ')}</td>
            <td>${e.current_value}</td>
            <td>${e.duration_hours}h</td>
            <td>${e.triggered ? '<span class="badge badge-red">🔴 FIRED</span>' : '<span class="badge badge-green">✅ SAFE</span>'}</td>
            <td>₹${e.payout_min}–₹${e.payout_max}</td>
            <td>${(e.confidence * 100).toFixed(0)}%</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  ` : '<p class="sim-placeholder">No trigger events yet. Run a simulation!</p>';
}

// ── Simulation ───────────────────────────────────────────────
async function simulate(scenario, zoneId) {
  const resultDiv = document.getElementById("sim-result");
  resultDiv.innerHTML = '<p class="loading">⏳ Running simulation...</p>';

  try {
    const res = await fetch(`${API}/triggers/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario, zone_id: zoneId }),
    });
    const data = await res.json();

    if (data.result.triggered) {
      resultDiv.innerHTML = `
        <div class="result-triggered">
          <div class="result-header">🔴 TRIGGER FIRED</div>
          <p class="result-detail"><strong>Scenario:</strong> ${scenario.replace('_', ' ')}</p>
          <p class="result-detail"><strong>Zone:</strong> ${zoneId}</p>
          <p class="result-detail"><strong>Type:</strong> ${triggerEmoji(data.result.trigger_type)} ${data.result.trigger_type.replace('_', ' ')}</p>
          <p class="result-detail"><strong>Payout Range:</strong> ₹${data.result.payout_range[0]}–₹${data.result.payout_range[1]}/day</p>
          <p class="result-detail"><strong>Confidence:</strong> ${(data.result.confidence * 100).toFixed(0)}%</p>
          <p class="result-detail" style="margin-top:0.75rem;color:var(--text-primary)">${data.result.details}</p>
        </div>
      `;
    } else {
      resultDiv.innerHTML = `
        <div class="result-safe">
          <div class="result-header">✅ NOT TRIGGERED</div>
          <p class="result-detail"><strong>Scenario:</strong> ${scenario.replace('_', ' ')}</p>
          <p class="result-detail"><strong>Zone:</strong> ${zoneId}</p>
          <p class="result-detail" style="margin-top:0.75rem;color:var(--text-primary)">${data.result.details}</p>
        </div>
      `;
    }
  } catch (err) {
    resultDiv.innerHTML = `<div class="result-triggered"><div class="result-header">⚠️ Error</div><p>${err.message}. Make sure both backend (port 5000) and ML service (port 8000) are running.</p></div>`;
  }
}

// ── Premium Calculator ───────────────────────────────────────
async function loadWorkerDropdown() {
  try {
    const data = await fetch(`${API}/workers`).then(r => r.json());
    const select = document.getElementById("calc-worker");
    select.innerHTML = '<option value="">Select a worker...</option>' +
      data.workers.map(w => `<option value="${w.worker_id}">${w.name} (${w.zone_id} — ${w.city})</option>`).join("");
  } catch {}
}

async function calculatePremium() {
  const workerId = document.getElementById("calc-worker").value;
  if (!workerId) return alert("Select a worker first!");

  const resultDiv = document.getElementById("premium-result");
  resultDiv.innerHTML = '<p class="loading">🤖 Calculating AI-optimized premium...</p>';

  try {
    const res = await fetch(`${API}/policies/calculate-premium`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ worker_id: workerId }),
    });
    const data = await res.json();
    const r = data.recommendation;

    resultDiv.innerHTML = `
      <div class="premium-card">
        <div class="premium-amount">₹${r.premium_amount}</div>
        <div class="premium-tier">${r.tier} — ₹${r.max_coverage} max coverage/week</div>
        <p style="color:var(--text-secondary);font-size:0.8rem;margin-top:0.75rem">
          Worker: <strong>${data.worker_name}</strong> | Zone: <strong>${data.zone.id}</strong> (${data.zone.city})
        </p>
        <div style="text-align:left;margin-top:1rem;font-size:0.8rem;color:var(--text-secondary)">
          <p><strong>Risk Factor Breakdown:</strong></p>
          ${Object.entries(r.risk_factors).map(([k,v]) => `<p>${k}: <strong>${v}</strong></p>`).join("")}
        </div>
        ${data._fallback ? '<p style="color:var(--accent-orange);font-size:0.75rem;margin-top:0.5rem">⚠️ Using fallback pricing — ML service unavailable</p>' : ''}
      </div>
    `;
  } catch (err) {
    resultDiv.innerHTML = `<p style="color:var(--accent-red)">Error: ${err.message}</p>`;
  }
}

// ── Helpers ──────────────────────────────────────────────────
function triggerEmoji(type) {
  const emojis = { heavy_rain: '🌧️', extreme_heat: '🌡️', severe_aqi: '🏭', curfew_strike: '🚧', app_downtime: '📵', dense_fog: '🌫️' };
  return emojis[type] || '⚡';
}

function statusBadge(status) {
  const map = { active: 'badge-green', approved: 'badge-green', rejected: 'badge-red', under_review: 'badge-orange', expired: 'badge-purple', pending: 'badge-blue' };
  return `<span class="badge ${map[status] || 'badge-blue'}">${status}</span>`;
}

function planBadge(plan) {
  const map = { "Shield Lite": 'badge-green', "Shield Core": 'badge-blue', "Shield Max": 'badge-orange' };
  return `<span class="badge ${map[plan] || 'badge-blue'}">${plan}</span>`;
}

function decisionBadge(decision) {
  const map = { auto_approve: 'badge-green', auto_reject: 'badge-red', manual_review: 'badge-orange' };
  const labels = { auto_approve: '✅ Auto-Approve', auto_reject: '❌ Auto-Reject', manual_review: '🔍 Review' };
  return `<span class="badge ${map[decision] || 'badge-blue'}">${labels[decision] || decision}</span>`;
}

function fraudBadge(score) {
  const pct = (score * 100).toFixed(1);
  if (score < 0.3) return `<span style="color:var(--accent-green)">${pct}%</span>`;
  if (score > 0.7) return `<span style="color:var(--accent-red);font-weight:700">${pct}% ⚠️</span>`;
  return `<span style="color:var(--accent-orange)">${pct}%</span>`;
}

// ── Modal ────────────────────────────────────────────────────
function closeModal() { document.getElementById("modal-overlay").classList.remove("open"); }

function showRegisterModal() {
  document.getElementById("modal-title").textContent = "Register New Worker";
  document.getElementById("modal-body").innerHTML = `
    <form onsubmit="registerWorker(event)">
      <div class="form-group"><label>Name</label><input id="reg-name" required></div>
      <div class="form-group"><label>Phone</label><input id="reg-phone" placeholder="+91..." required></div>
      <div class="form-group"><label>Zone</label>
        <select id="reg-zone" required>
          <option value="BLR-KRM">Bengaluru — Koramangala</option>
          <option value="MUM-DRV">Mumbai — Dharavi</option>
          <option value="DEL-NOI">Delhi — Noida Sec 18</option>
          <option value="HYD-HIB">Hyderabad — HITEC City</option>
          <option value="CHN-T-NAG">Chennai — T. Nagar</option>
          <option value="PUN-KTH">Pune — Kothrud</option>
        </select>
      </div>
      <div class="form-group"><label>Platform</label>
        <select id="reg-platform"><option>Zomato</option><option>Swiggy</option><option>Both</option></select>
      </div>
      <div class="form-group"><label>Avg Daily Hours</label><input id="reg-hours" type="number" value="8" min="1" max="18"></div>
      <button type="submit" class="btn btn-primary" style="width:100%">Register Worker</button>
    </form>
  `;
  document.getElementById("modal-overlay").classList.add("open");
}

async function registerWorker(e) {
  e.preventDefault();
  const zoneMap = {
    "BLR-KRM": { city: "Bengaluru", area: "Koramangala" },
    "MUM-DRV": { city: "Mumbai", area: "Dharavi" },
    "DEL-NOI": { city: "Delhi NCR", area: "Noida Sec 18" },
    "HYD-HIB": { city: "Hyderabad", area: "HITEC City" },
    "CHN-T-NAG": { city: "Chennai", area: "T. Nagar" },
    "PUN-KTH": { city: "Pune", area: "Kothrud" },
  };
  const zone_id = document.getElementById("reg-zone").value;
  const z = zoneMap[zone_id];

  await fetch(`${API}/workers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: document.getElementById("reg-name").value,
      phone: document.getElementById("reg-phone").value,
      zone_id, city: z.city, area: z.area,
      platform: document.getElementById("reg-platform").value,
      avg_daily_hours: parseFloat(document.getElementById("reg-hours").value),
    }),
  });

  closeModal();
  loadWorkers();
}

// ── Init ─────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  refreshDashboard();
});
