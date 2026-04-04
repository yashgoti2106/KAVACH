"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, Save, User, Smartphone, CreditCard, MapPin, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const API = "http://localhost:5000";

export default function SettingsPage() {
  const router = useRouter();
  const [worker, setWorker] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({ name: "", platform: "", upi_id: "" });

  useEffect(() => {
    async function load() {
      const wid = localStorage.getItem("kavach_worker_id");
      if (!wid) { router.push("/"); return; }
      try {
        const res = await fetch(`${API}/api/workers/${wid}`);
        const d = await res.json();
        setWorker(d.worker);
        setForm({
          name: d.worker?.name || "",
          platform: d.worker?.platform || "Zomato",
          upi_id: d.worker?.upi_id || "",
        });
      } catch (err) { console.error(err); }
      finally { setIsLoading(false); }
    }
    load();
  }, [router]);

  const handleSave = async () => {
    const wid = localStorage.getItem("kavach_worker_id");
    if (!wid) return;
    setIsSaving(true);
    try {
      await fetch(`${API}/api/workers/${wid}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          platform: form.platform,
          upi_id: form.upi_id,
        }),
      });
      setSaved(true);
      setTimeout(() => { setSaved(false); router.push("/profile"); }, 1500);
    } catch (err) { console.error(err); }
    finally { setIsSaving(false); }
  };

  const PLATFORMS = ["Zomato", "Swiggy", "Blinkit", "Dunzo", "Zepto", "Other"];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Activity className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="px-6 py-8 space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <button onClick={() => router.back()} className="text-slate-400 hover:text-white transition-colors p-1">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-bold">Account Settings</h1>
      </div>

      {saved && (
        <motion.div
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-secondary-500/20 border border-secondary-500/30 text-secondary-400 text-sm px-4 py-3 rounded-xl text-center font-semibold"
        >
          ✓ Changes saved successfully!
        </motion.div>
      )}

      {/* Info Card */}
      <div className="glass-panel p-4 rounded-2xl flex items-center space-x-4">
        <div className="w-14 h-14 rounded-full bg-slate-800 border-2 border-primary-500/50 flex items-center justify-center font-bold text-xl">
          {form.name?.[0] || "?"}
        </div>
        <div>
          <p className="font-semibold">{worker?.name}</p>
          <p className="text-xs text-slate-400">{worker?.phone}</p>
          <p className="text-xs text-slate-500 mt-0.5">ID: {worker?.worker_id}</p>
        </div>
      </div>

      {/* Form */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        {/* Name */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-300 flex items-center space-x-2">
            <User className="w-4 h-4" /> <span>Display Name</span>
          </label>
          <Input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Your full name"
          />
        </div>

        {/* Platform */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-300 flex items-center space-x-2">
            <Smartphone className="w-4 h-4" /> <span>Gig Platform</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <button
                key={p}
                onClick={() => setForm({ ...form, platform: p })}
                className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                  form.platform === p
                    ? "bg-primary-600/30 border-primary-500/50 text-primary-300"
                    : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* UPI ID */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-300 flex items-center space-x-2">
            <CreditCard className="w-4 h-4" /> <span>UPI ID (for payouts)</span>
          </label>
          <Input
            type="text"
            value={form.upi_id}
            onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
            placeholder="yourname@upi"
          />
          <p className="text-xs text-slate-500 ml-1">This will be used for automatic claim payouts</p>
        </div>

        {/* Current Location Info */}
        {worker?.city && (
          <div className="glass-panel p-4 rounded-2xl flex items-center space-x-3 text-sm">
            <MapPin className="w-5 h-5 text-primary-400 shrink-0" />
            <div>
              <p className="text-slate-200 font-medium">{worker.city}{worker.area && `, ${worker.area}`}</p>
              <p className="text-slate-500 text-xs">
                {worker.latitude ? `GPS: ${worker.latitude.toFixed(4)}, ${worker.longitude?.toFixed(4)}` : "Zone-based location"}
              </p>
            </div>
          </div>
        )}

        <Button variant="primary" size="lg" className="w-full" onClick={handleSave} isLoading={isSaving}>
          <Save className="w-5 h-5 mr-2" /> Save Changes
        </Button>
      </motion.div>
    </div>
  );
}
