"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield, CloudRain, ThermometerSun, AlertTriangle, ChevronRight, Activity } from "lucide-react";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [weather, setWeather] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const workerId = localStorage.getItem("kavach_worker_id") || "WKR-00003";
        // Fetch worker + policy
        const res = await fetch(`http://localhost:5000/api/workers/${workerId}`);
        const workerData = await res.json();
        
        // Fetch weather using worker's actual GPS coordinates (works for any location)
        const worker = workerData.worker;
        let weatherUrl = `http://localhost:5000/api/weather/${worker?.zone_id || "MUM-DRV"}`;
        if (worker?.latitude && worker?.longitude) {
          weatherUrl = `http://localhost:5000/api/weather/by-coords?lat=${worker.latitude}&lon=${worker.longitude}`;
        }
        const weatherRes = await fetch(weatherUrl);
        const wp = await weatherRes.json();

        setData(workerData);
        setWeather(wp);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="animate-spin text-primary-500">
          <Activity className="w-10 h-10" />
        </div>
      </div>
    );
  }

  const worker = data?.worker;
  const policy = data?.active_policy;
  const claims = data?.recent_claims || [];

  return (
    <div className="px-6 py-8 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-center">
        <div>
          <p className="text-slate-400 text-sm">Hello,</p>
          <h1 className="text-2xl font-bold text-white tracking-tight">{worker?.name || "Ravi Kumar"}</h1>
        </div>
        <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-primary-500/50 flex items-center justify-center font-bold text-lg overflow-hidden relative">
          <div className="absolute inset-0 bg-primary-500/20" />
          {worker?.name?.[0] || "R"}
        </div>
      </motion.div>

      {/* Coverage Card (Glassmorphism) */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
        className="glass-card rounded-3xl p-6 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Shield className="w-32 h-32 text-primary-300" />
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center space-x-2 text-primary-300 mb-1">
            <Shield className="w-4 h-4" />
            <span className="text-sm font-semibold uppercase tracking-wider">{policy?.plan || "No Plan"}</span>
          </div>
          
          <div className="mb-4">
            <p className="text-slate-400 text-sm mb-1">Max Cover</p>
            <h2 className="text-4xl font-black text-white text-glow">₹{policy?.max_coverage || "—"}</h2>
          </div>

          {policy && (
            <div className="bg-white/5 rounded-xl p-3 mb-4 border border-white/5">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2 font-bold">Fixed Payouts</p>
              <div className="grid grid-cols-2 gap-1 text-xs">
                <span className="text-slate-400">🌧️ Rain: <span className="text-white font-bold">₹{policy.plan === "Shield Max" ? 500 : policy.plan === "Shield Core" ? 350 : 200}</span></span>
                <span className="text-slate-400">🌡️ Heat: <span className="text-white font-bold">₹{policy.plan === "Shield Max" ? 400 : policy.plan === "Shield Core" ? 250 : 150}</span></span>
                <span className="text-slate-400">🏭 AQI: <span className="text-white font-bold">₹{policy.plan === "Shield Max" ? 450 : policy.plan === "Shield Core" ? 300 : 200}</span></span>
                <span className="text-slate-400">🚧 Strike: <span className="text-white font-bold">₹{policy.plan === "Shield Max" ? 600 : policy.plan === "Shield Core" ? 400 : 250}</span></span>
              </div>
            </div>
          )}

          <div className="flex justify-between items-end border-t border-white/10 pt-4">
            <div>
              <p className="text-slate-500 text-xs">Valid till</p>
              <p className="font-medium text-slate-200 text-sm">{policy?.end_date || "—"}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-500 text-xs">Zone</p>
              <p className="font-medium text-slate-200 text-sm">{worker?.city || "Unknown"}</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Live Zone Risk */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div className="flex justify-between items-end mb-4">
          <h3 className="text-lg font-bold">Live Risk in {worker?.area || worker?.zone_id}</h3>
          <span className="flex h-2 w-2 relative mb-1">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-risk-danger opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-risk-danger"></span>
          </span>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          {/* Temperature */}
          <div className="glass-panel p-4 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-start mb-2">
              <ThermometerSun className={`w-5 h-5 ${weather?.triggers?.extreme_heat ? "text-risk-danger" : "text-risk-warning"}`} />
              {weather?.triggers?.extreme_heat && (
                <span className="text-[10px] font-bold bg-risk-danger/20 text-risk-danger px-2 py-0.5 rounded-full uppercase">Danger</span>
              )}
            </div>
            <div>
              <p className="text-2xl font-bold">{weather?.feels_like_c ? `${weather.feels_like_c}°` : "34°"}</p>
              <p className="text-xs text-slate-400">Feels Like</p>
            </div>
          </div>
          
          {/* Rain */}
          <div className="glass-panel p-4 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-start mb-2">
              <CloudRain className={`w-5 h-5 ${weather?.triggers?.heavy_rain ? "text-primary-400" : "text-slate-400"}`} />
              {weather?.triggers?.heavy_rain && (
                <span className="text-[10px] font-bold bg-primary-500/20 text-primary-400 px-2 py-0.5 rounded-full uppercase">High</span>
              )}
            </div>
            <div>
              <p className="text-2xl font-bold">{weather?.rain_mm_hr || 0} <span className="text-sm font-normal text-slate-400">mm/h</span></p>
              <p className="text-xs text-slate-400">Rainfall</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Recent Payouts */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">Recent Payouts</h3>
          <button className="text-slate-400 hover:text-white transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
        
        <div className="space-y-3">
          {claims.length > 0 ? claims.slice(0, 2).map((c: any) => (
            <div key={c.claim_id} className="glass-panel p-4 rounded-2xl flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  c.status === "approved" ? "bg-secondary-500/20 text-secondary-400" : "bg-risk-warning/20 text-risk-warning"
                }`}>
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-sm capitalize">{c.trigger_type.replace("_", " ")}</p>
                  <p className="text-xs text-slate-400 capitalize">{c.status}</p>
                </div>
              </div>
              <p className={`font-bold ${c.status === "approved" ? "text-text-glow-success text-secondary-400" : "text-white"}`}>
                ₹{c.payout_amount}
              </p>
            </div>
          )) : (
            <div className="glass-panel p-6 rounded-2xl text-center border-dashed">
              <Shield className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No active claims right now</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
