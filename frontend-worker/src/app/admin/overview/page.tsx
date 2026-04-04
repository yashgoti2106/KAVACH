"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, Users, FileText, Banknote, Zap, Star, RefreshCcw, MapPin, TrendingUp } from "lucide-react";

const API = "http://localhost:5000/api";

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<any>(null);
  const [zones, setZones] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const [sRes, zRes, pRes, aRes] = await Promise.all([
        fetch(`${API}/dashboard/stats`).then(r => r.json()),
        fetch(`${API}/dashboard/zone-breakdown`).then(r => r.json()),
        fetch(`${API}/dashboard/plan-distribution`).then(r => r.json()),
        fetch(`${API}/dashboard/recent-activity`).then(r => r.json()),
      ]);
      setStats(sRes);
      setZones(zRes.zones || []);
      setPlans(pRes.distribution || []);
      setActivity(aRes.recent_claims || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadDashboard(); }, []);

  const STAT_CARDS = stats ? [
    { label: "Active Workers", value: stats.workers?.active ?? stats.total_workers ?? 0, icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: "Active Policies", value: stats.policies?.active ?? stats.active_policies ?? 0, icon: FileText, color: "text-green-400", bg: "bg-green-500/10" },
    { label: "Total Claims", value: stats.claims?.total ?? 0, icon: Banknote, color: "text-orange-400", bg: "bg-orange-500/10" },
    { label: "Total Payouts", value: `₹${(stats.payouts?.total_amount ?? 0).toLocaleString()}`, icon: TrendingUp, color: "text-purple-400", bg: "bg-purple-500/10" },
    { label: "Triggers Fired", value: stats.triggers?.events_fired ?? 0, icon: Zap, color: "text-teal-400", bg: "bg-teal-500/10" },
    { label: "Avg Trust Score", value: (stats.risk?.avg_trust_score ?? 0).toFixed(2), icon: Star, color: "text-pink-400", bg: "bg-pink-500/10" },
  ] : [];

  const triggerEmoji: Record<string, string> = { heavy_rain: "🌧️", extreme_heat: "🌡️", severe_aqi: "🏭", curfew_strike: "🚧", app_downtime: "📵", dense_fog: "🌫️" };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <RefreshCcw className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="px-4 py-5 space-y-5">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold">Dashboard Overview</h1>
        <button onClick={loadDashboard} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-all">
          <RefreshCcw className="w-5 h-5" />
        </button>
      </div>

      {/* 6 Stat Cards */}
      <div className="grid grid-cols-2 gap-3">
        {STAT_CARDS.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="glass-panel p-4 rounded-2xl"
            >
              <div className={`w-8 h-8 ${s.bg} rounded-lg flex items-center justify-center mb-2`}>
                <Icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <p className="text-xl font-black">{s.value}</p>
              <p className="text-[11px] text-slate-400">{s.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Zone Breakdown */}
      {zones.length > 0 && (
        <div className="glass-card p-4 rounded-2xl">
          <h3 className="font-bold text-sm mb-3 flex items-center"><MapPin className="w-4 h-4 mr-2 text-blue-400" /> Zone Breakdown</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="text-slate-500 border-b border-white/5">
                <th className="text-left py-2 pr-3">Zone</th>
                <th className="text-left py-2 pr-3">City</th>
                <th className="text-right py-2 pr-3">Workers</th>
                <th className="text-right py-2 pr-3">Claims</th>
                <th className="text-right py-2">Trust</th>
              </tr></thead>
              <tbody>
                {zones.map((z: any) => (
                  <tr key={z.zone_id} className="border-b border-white/5">
                    <td className="py-2 pr-3"><span className="bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded text-[10px] font-bold">{z.zone_id}</span></td>
                    <td className="py-2 pr-3 text-slate-300">{z.city}</td>
                    <td className="py-2 pr-3 text-right">{z.worker_count}</td>
                    <td className="py-2 pr-3 text-right">{z.claim_count}</td>
                    <td className="py-2 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${(z.avg_trust || 0) * 100}%`, background: (z.avg_trust || 0) > 0.7 ? "#22c55e" : (z.avg_trust || 0) > 0.4 ? "#f59e0b" : "#ef4444" }} />
                        </div>
                        <span className="text-slate-400 w-8 text-right">{(z.avg_trust || 0).toFixed(2)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Plan Distribution */}
      {plans.length > 0 && (
        <div className="glass-card p-4 rounded-2xl">
          <h3 className="font-bold text-sm mb-3 flex items-center"><FileText className="w-4 h-4 mr-2 text-green-400" /> Plan Distribution</h3>
          <div className="space-y-3">
            {plans.map((p: any) => {
              const max = Math.max(...plans.map((x: any) => x.count), 1);
              const colors: Record<string, string> = { "Shield Lite": "#22c55e", "Shield Core": "#3b82f6", "Shield Max": "#f59e0b" };
              return (
                <div key={p.plan}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">{p.plan}</span>
                    <span className="text-slate-500">{p.count} workers — ₹{p.revenue}/wk</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${(p.count / max) * 100}%`, background: colors[p.plan] || "#3b82f6" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="glass-card p-4 rounded-2xl">
        <h3 className="font-bold text-sm mb-3 flex items-center"><Zap className="w-4 h-4 mr-2 text-orange-400" /> Recent Activity</h3>
        {activity.length === 0 ? (
          <p className="text-slate-500 text-xs text-center py-6">No claims yet. Run a trigger simulation!</p>
        ) : (
          <div className="space-y-2">
            {activity.slice(0, 8).map((c: any, i: number) => (
              <div key={c.claim_id || i} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                <div>
                  <p className="text-xs font-medium">{triggerEmoji[c.trigger_type] || "⚡"} {c.trigger_type?.replace(/_/g, " ")}</p>
                  <p className="text-[10px] text-slate-500">{c.worker_name || c.worker_id}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold">₹{c.payout_amount}</p>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    c.status === "approved" ? "bg-green-500/20 text-green-400" :
                    c.status === "rejected" ? "bg-red-500/20 text-red-400" :
                    "bg-amber-500/20 text-amber-400"
                  }`}>{c.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
