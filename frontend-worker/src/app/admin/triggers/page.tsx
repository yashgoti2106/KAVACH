"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Zap, RefreshCcw } from "lucide-react";

const API = "http://localhost:5000/api";

export default function AdminTriggersPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadTriggers = async () => {
    setIsLoading(true);
    try {
      const data = await fetch(`${API}/triggers`).then(r => r.json());
      setEvents(data.events || []);
    } catch (err) { console.error(err); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { loadTriggers(); }, []);

  const triggerEmoji: Record<string, string> = { heavy_rain: "🌧️", extreme_heat: "🌡️", severe_aqi: "🏭", curfew_strike: "🚧", app_downtime: "📵", dense_fog: "🌫️" };

  return (
    <div className="px-4 py-5 space-y-5">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold">Trigger Events</h1>
        <button onClick={loadTriggers} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5"><RefreshCcw className="w-5 h-5" /></button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><RefreshCcw className="w-8 h-8 animate-spin text-amber-500" /></div>
      ) : events.length === 0 ? (
        <div className="text-center py-10 text-slate-400"><Zap className="w-10 h-10 mx-auto mb-2 opacity-30" /><p>No trigger events yet</p><p className="text-xs text-slate-500 mt-1">Run a simulation to generate events!</p></div>
      ) : (
        <div className="space-y-2">
          {events.map((e, i) => (
            <motion.div key={e.event_id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="glass-panel p-4 rounded-2xl">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{triggerEmoji[e.trigger_type] || "⚡"}</span>
                  <div>
                    <p className="text-sm font-semibold capitalize">{e.trigger_type?.replace(/_/g, " ")}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{e.event_id}</p>
                  </div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${e.triggered ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400"}`}>
                  {e.triggered ? "🔴 FIRED" : "✅ SAFE"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-400">
                <span>Zone: <span className="bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded text-[10px] font-bold">{e.zone_id}</span></span>
                <span>Value: <span className="text-white">{e.current_value}</span></span>
                <span>Duration: <span className="text-white">{e.duration_hours}h</span></span>
                <span>Confidence: <span className="text-white">{(e.confidence * 100).toFixed(0)}%</span></span>
                <span className="col-span-2">Payout: <span className="text-white font-bold">₹{e.payout_min}–₹{e.payout_max}</span></span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
