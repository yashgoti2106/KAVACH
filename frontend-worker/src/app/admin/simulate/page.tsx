"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Gamepad2, AlertTriangle, CheckCircle2, Loader2, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";

const API = "http://localhost:5000/api";

const SCENARIOS = [
  { id: "monsoon_rain", zone: "MUM-DRV", icon: "🌧️", label: "Mumbai Monsoon (25mm/hr)", safe: false },
  { id: "extreme_heat", zone: "DEL-NOI", icon: "🌡️", label: "Delhi Heat Wave (48°C)", safe: false },
  { id: "delhi_pollution", zone: "DEL-GGN", icon: "🏭", label: "Gurgaon AQI 450", safe: false },
  { id: "curfew", zone: "DEL-NOI", icon: "🚧", label: "Noida Curfew / Strike", safe: false },
  { id: "app_crash", zone: "BLR-KRM", icon: "📵", label: "Swiggy Outage (3hrs)", safe: false },
  { id: "delhi_fog", zone: "DEL-NOI", icon: "🌫️", label: "Dense Fog (30m viz)", safe: false },
  { id: "light_rain", zone: "BLR-INR", icon: "🌦️", label: "Light Rain (no trigger)", safe: true },
];

export default function AdminSimulatePage() {
  const [result, setResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [workers, setWorkers] = useState<any[]>([]);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [premiumResult, setPremiumResult] = useState<any>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  useEffect(() => {
    fetch(`${API}/workers`).then(r => r.json()).then(d => setWorkers(d.workers || [])).catch(() => {});
  }, []);

  const simulate = async (scenario: string, zoneId: string) => {
    setSimLoading(true);
    setResult(null);
    try {
      const res = await fetch(`${API}/triggers/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, zone_id: zoneId }),
      });
      const data = await res.json();
      setResult(data.result || data);
    } catch (err: any) {
      setResult({ error: err.message });
    } finally {
      setSimLoading(false);
    }
  };

  const calculatePremium = async () => {
    if (!selectedWorker) return;
    setCalcLoading(true);
    setPremiumResult(null);
    try {
      const res = await fetch(`${API}/policies/calculate-premium`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ worker_id: selectedWorker }),
      });
      setPremiumResult(await res.json());
    } catch (err) { console.error(err); }
    finally { setCalcLoading(false); }
  };

  return (
    <div className="px-4 py-5 space-y-5">
      <div>
        <h1 className="text-xl font-bold flex items-center"><Gamepad2 className="w-5 h-5 mr-2 text-amber-400" /> Trigger Simulation</h1>
        <p className="text-xs text-slate-400 mt-1">Test parametric triggers to see how KAVACH responds</p>
      </div>

      {/* Scenario Buttons */}
      <div className="grid grid-cols-2 gap-2">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => simulate(s.id, s.zone)}
            className={`p-3 rounded-2xl text-left transition-all border ${
              s.safe
                ? "bg-green-500/5 border-green-500/20 hover:bg-green-500/10"
                : "glass-panel border-white/5 hover:bg-white/10"
            }`}
          >
            <span className="text-xl block mb-1">{s.icon}</span>
            <span className="text-[11px] font-medium text-slate-200 leading-tight block">{s.label}</span>
          </button>
        ))}
      </div>

      {/* Simulation Result */}
      <AnimatePresence mode="wait">
        {simLoading && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="glass-card p-6 rounded-2xl text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Running simulation...</p>
          </motion.div>
        )}
        {!simLoading && result && (
          <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`p-5 rounded-2xl border ${
              result.error ? "bg-red-500/10 border-red-500/20" :
              result.triggered ? "bg-red-500/10 border-red-500/30" : "bg-green-500/10 border-green-500/30"
            }`}>
            {result.error ? (
              <>
                <p className="font-bold text-red-400 mb-1">⚠️ Error</p>
                <p className="text-xs text-slate-400">{result.error}. Make sure backend (5000) and ML (8000) are running.</p>
              </>
            ) : result.triggered ? (
              <>
                <div className="flex items-center space-x-2 mb-3">
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                  <p className="font-bold text-red-400">TRIGGER FIRED</p>
                </div>
                <div className="space-y-1 text-xs text-slate-300">
                  <p>Type: <span className="font-bold text-white">{result.trigger_type?.replace(/_/g, " ")}</span></p>
                  <p>Payout Range: <span className="font-bold text-white">₹{result.payout_range?.[0]}–₹{result.payout_range?.[1]}/day</span></p>
                  <p>Confidence: <span className="font-bold text-white">{((result.confidence || 0) * 100).toFixed(0)}%</span></p>
                  <p className="text-slate-400 mt-2 pt-2 border-t border-white/10">{result.details}</p>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center space-x-2 mb-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <p className="font-bold text-green-400">NOT TRIGGERED</p>
                </div>
                <p className="text-xs text-slate-400">{result.details}</p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Premium Calculator */}
      <div className="glass-card p-4 rounded-2xl">
        <h3 className="font-bold text-sm mb-3 flex items-center"><Calculator className="w-4 h-4 mr-2 text-amber-400" /> Premium Calculator</h3>
        <div className="flex space-x-2 mb-3">
          <select value={selectedWorker} onChange={e => setSelectedWorker(e.target.value)}
            className="flex-1 h-10 rounded-xl bg-white/5 border border-white/10 text-sm px-3 text-white focus:outline-none focus:border-amber-500/50">
            <option value="">Select a worker...</option>
            {workers.map(w => <option key={w.worker_id} value={w.worker_id}>{w.name} ({w.zone_id})</option>)}
          </select>
          <Button variant="secondary" onClick={calculatePremium} isLoading={calcLoading} className="text-xs px-4">Go</Button>
        </div>
        {premiumResult?.recommendation && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-center">
            <p className="text-3xl font-black text-amber-400">₹{premiumResult.recommendation.premium_amount}</p>
            <p className="text-xs text-slate-400 mt-1">{premiumResult.recommendation.tier} — ₹{premiumResult.recommendation.max_coverage} max/week</p>
            {premiumResult.recommendation.risk_factors && (
              <div className="mt-3 text-left text-[10px] text-slate-400 space-y-0.5">
                {Object.entries(premiumResult.recommendation.risk_factors).map(([k, v]) => (
                  <p key={k}>{k}: <span className="text-white">{String(v)}</span></p>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
