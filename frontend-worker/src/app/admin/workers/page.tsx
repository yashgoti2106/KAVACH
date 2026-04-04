"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, MapPin, Activity, TrendingUp, Search, RefreshCcw, Building2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const API = "http://localhost:5000/api";

const ZONES = [
  { id: "BLR-KRM", city: "Bengaluru", area: "Koramangala" },
  { id: "MUM-DRV", city: "Mumbai", area: "Dharavi" },
  { id: "DEL-NOI", city: "Delhi NCR", area: "Noida Sec 18" },
  { id: "HYD-HIB", city: "Hyderabad", area: "HITEC City" },
  { id: "CHN-T-NAG", city: "Chennai", area: "T. Nagar" },
  { id: "PUN-KTH", city: "Pune", area: "Kothrud" },
];

export default function AdminWorkersPage() {
  const [workers, setWorkers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regForm, setRegForm] = useState({ name: "", phone: "", zone_id: "BLR-KRM", platform: "Zomato", avg_daily_hours: "8" });

  const loadWorkers = async () => {
    setIsLoading(true);
    try {
      const url = search ? `${API}/workers?search=${encodeURIComponent(search)}` : `${API}/workers`;
      const data = await fetch(url).then(r => r.json());
      setWorkers(data.workers || []);
    } catch (err) { console.error(err); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { loadWorkers(); }, [search]);

  const registerWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegLoading(true);
    const zone = ZONES.find(z => z.id === regForm.zone_id)!;
    try {
      await fetch(`${API}/workers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regForm.name,
          phone: regForm.phone,
          zone_id: regForm.zone_id,
          city: zone.city,
          area: zone.area,
          platform: regForm.platform,
          avg_daily_hours: parseFloat(regForm.avg_daily_hours),
        }),
      });
      setShowModal(false);
      setRegForm({ name: "", phone: "", zone_id: "BLR-KRM", platform: "Zomato", avg_daily_hours: "8" });
      loadWorkers();
    } catch (err) { console.error(err); }
    finally { setRegLoading(false); }
  };

  const statusColor: Record<string, string> = { active: "bg-green-500/20 text-green-400", inactive: "bg-slate-700 text-slate-400" };

  return (
    <div className="px-4 py-5 space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold">Workers</h1>
        <div className="flex space-x-2">
          <button onClick={loadWorkers} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5"><RefreshCcw className="w-5 h-5" /></button>
          <button onClick={() => setShowModal(true)} className="bg-amber-500/20 text-amber-400 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-amber-500/30 flex items-center space-x-1">
            <Plus className="w-4 h-4" /><span>Register</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input type="text" placeholder="Search by name, city, phone..."
          value={search} onChange={e => setSearch(e.target.value)}
          className="w-full h-11 pl-12 pr-4 rounded-xl border border-white/10 bg-white/5 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500/50 text-sm" />
      </div>

      {/* Workers List */}
      {isLoading ? (
        <div className="flex justify-center py-10"><RefreshCcw className="w-8 h-8 animate-spin text-amber-500" /></div>
      ) : workers.length === 0 ? (
        <div className="text-center py-10 text-slate-400"><Users className="w-10 h-10 mx-auto mb-2 opacity-30" /><p>No workers found</p></div>
      ) : (
        <div className="space-y-2">
          {workers.map((w, i) => (
            <motion.div key={w.worker_id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="glass-panel p-3 rounded-2xl">
              <div className="flex justify-between items-start mb-1.5">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-bold text-xs">{w.name?.[0]?.toUpperCase()}</div>
                  <div>
                    <p className="font-semibold text-sm">{w.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{w.worker_id}</p>
                  </div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusColor[w.status] || "bg-blue-500/20 text-blue-400"}`}>{w.status}</span>
              </div>
              <div className="grid grid-cols-3 gap-1 text-[11px] text-slate-400">
                <span className="flex items-center space-x-1"><MapPin className="w-3 h-3" /><span>{w.city || "—"}</span></span>
                <span className="flex items-center space-x-1"><Building2 className="w-3 h-3" /><span>{w.platform}</span></span>
                <span className="flex items-center space-x-1"><Activity className="w-3 h-3" /><span>{w.avg_daily_hours}h/d</span></span>
              </div>
              <div className="mt-1.5 flex items-center space-x-2">
                <span className="bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded text-[10px] font-bold">{w.zone_id}</span>
                <span className="text-[10px] text-slate-500">Trust: </span>
                <div className="flex items-center space-x-1 flex-1">
                  <div className="w-full max-w-[60px] h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(w.trust_score || 0) * 100}%`, background: (w.trust_score || 0) > 0.7 ? "#22c55e" : (w.trust_score || 0) > 0.4 ? "#f59e0b" : "#ef4444" }} />
                  </div>
                  <span className="text-[10px] text-slate-400">{(w.trust_score || 0).toFixed(2)}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Register Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold">Register New Worker</h3>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={registerWorker} className="space-y-3">
                <Input type="text" placeholder="Full name" required value={regForm.name} onChange={e => setRegForm({ ...regForm, name: e.target.value })} />
                <Input type="text" placeholder="+91..." required value={regForm.phone} onChange={e => setRegForm({ ...regForm, phone: e.target.value })} />
                <select value={regForm.zone_id} onChange={e => setRegForm({ ...regForm, zone_id: e.target.value })}
                  className="w-full h-11 rounded-xl bg-white/5 border border-white/10 text-sm px-3 text-white focus:outline-none focus:border-amber-500/50">
                  {ZONES.map(z => <option key={z.id} value={z.id}>{z.city} — {z.area}</option>)}
                </select>
                <select value={regForm.platform} onChange={e => setRegForm({ ...regForm, platform: e.target.value })}
                  className="w-full h-11 rounded-xl bg-white/5 border border-white/10 text-sm px-3 text-white focus:outline-none focus:border-amber-500/50">
                  <option>Zomato</option><option>Swiggy</option><option>Both</option>
                </select>
                <Input type="number" placeholder="Avg daily hours" min={1} max={18} value={regForm.avg_daily_hours} onChange={e => setRegForm({ ...regForm, avg_daily_hours: e.target.value })} />
                <Button type="submit" variant="secondary" className="w-full" isLoading={regLoading}>Register Worker</Button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
