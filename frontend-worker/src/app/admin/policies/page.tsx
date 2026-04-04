"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FileText, RefreshCcw, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";

const API = "http://localhost:5000/api";

export default function AdminPoliciesPage() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [workers, setWorkers] = useState<any[]>([]);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [premiumResult, setPremiumResult] = useState<any>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  const loadPolicies = async () => {
    setIsLoading(true);
    try {
      const [pRes, wRes] = await Promise.all([
        fetch(`${API}/policies`).then(r => r.json()),
        fetch(`${API}/workers`).then(r => r.json()),
      ]);
      setPolicies(pRes.policies || []);
      setWorkers(wRes.workers || []);
    } catch (err) { console.error(err); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { loadPolicies(); }, []);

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
      const data = await res.json();
      setPremiumResult(data);
    } catch (err) { console.error(err); }
    finally { setCalcLoading(false); }
  };

  const planColor: Record<string, string> = { "Shield Lite": "bg-green-500/20 text-green-400", "Shield Core": "bg-blue-500/20 text-blue-400", "Shield Max": "bg-amber-500/20 text-amber-400" };
  const statusColor: Record<string, string> = { active: "bg-green-500/20 text-green-400", expired: "bg-slate-700 text-slate-400" };

  return (
    <div className="px-4 py-5 space-y-5">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold">Policies</h1>
        <button onClick={loadPolicies} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5"><RefreshCcw className="w-5 h-5" /></button>
      </div>

      {/* AI Premium Calculator */}
      <div className="glass-card p-4 rounded-2xl">
        <h3 className="font-bold text-sm mb-3 flex items-center"><Calculator className="w-4 h-4 mr-2 text-amber-400" /> AI Premium Calculator</h3>
        <div className="flex space-x-2 mb-3">
          <select value={selectedWorker} onChange={e => setSelectedWorker(e.target.value)}
            className="flex-1 h-10 rounded-xl bg-white/5 border border-white/10 text-sm px-3 text-white focus:outline-none focus:border-amber-500/50">
            <option value="">Select a worker...</option>
            {workers.map(w => <option key={w.worker_id} value={w.worker_id}>{w.name} ({w.zone_id} — {w.city})</option>)}
          </select>
          <Button variant="secondary" onClick={calculatePremium} isLoading={calcLoading} className="text-xs px-4">Calculate</Button>
        </div>
        {premiumResult?.recommendation && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-center">
            <p className="text-3xl font-black text-amber-400">₹{premiumResult.recommendation.premium_amount}</p>
            <p className="text-xs text-slate-400 mt-1">{premiumResult.recommendation.tier} — ₹{premiumResult.recommendation.max_coverage} max/week</p>
            <p className="text-[10px] text-slate-500 mt-2">{premiumResult.worker_name} | {premiumResult.zone?.city}</p>
            {premiumResult.recommendation.risk_factors && (
              <div className="mt-3 text-left text-[10px] text-slate-400 space-y-0.5">
                <p className="font-bold text-slate-300">Risk Factors:</p>
                {Object.entries(premiumResult.recommendation.risk_factors).map(([k, v]) => (
                  <p key={k}>{k}: <span className="text-white">{String(v)}</span></p>
                ))}
              </div>
            )}
            {premiumResult._fallback && <p className="text-[10px] text-amber-400 mt-2">⚠️ Using fallback — ML service unavailable</p>}
          </motion.div>
        )}
      </div>

      {/* Policies Table */}
      {isLoading ? (
        <div className="flex justify-center py-10"><RefreshCcw className="w-8 h-8 animate-spin text-amber-500" /></div>
      ) : policies.length === 0 ? (
        <div className="text-center py-10 text-slate-400"><FileText className="w-10 h-10 mx-auto mb-2 opacity-30" /><p>No policies yet</p></div>
      ) : (
        <div className="space-y-2">
          {policies.map((p, i) => (
            <motion.div key={p.policy_id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="glass-panel p-3 rounded-2xl">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${planColor[p.plan] || "bg-blue-500/20 text-blue-400"}`}>{p.plan}</span>
                  <p className="text-[10px] text-slate-500 mt-1 font-mono">{p.policy_id}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusColor[p.status] || "bg-blue-500/20 text-blue-400"}`}>{p.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-400">
                <span>Worker: <span className="text-white">{p.worker_name || p.worker_id}</span></span>
                <span>Premium: <span className="text-white">₹{p.premium_amount}/wk</span></span>
                <span>Coverage: <span className="text-white">₹{p.max_coverage}</span></span>
                <span className="text-[10px]">{p.start_date} → {p.end_date}</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
