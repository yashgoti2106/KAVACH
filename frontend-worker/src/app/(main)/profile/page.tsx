"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { User, LogOut, ChevronRight, Settings, MessageCircle, Activity, Award, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProfilePage() {
  const router = useRouter();
  const [worker, setWorker] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const workerId = localStorage.getItem("kavach_worker_id") || "WKR-00003";
        const res = await fetch(`http://localhost:5000/api/workers/${workerId}`);
        const data = await res.json();
        setWorker(data.worker);
      } catch (err) {
        console.error("Profile fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchProfile();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("kavach_worker_id");
    router.push("/");
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen">
        <Activity className="w-10 h-10 animate-spin text-primary-500 mb-4" />
      </div>
    );
  }

  return (
    <div className="px-6 py-8 space-y-6 pb-24">
      {/* Header Card */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-center bg-slate-900 rounded-3xl p-6 border border-white/5 relative overflow-hidden"
      >
        <div className="absolute -right-4 -top-4 w-32 h-32 bg-primary-500/10 blur-3xl rounded-full" />
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-primary-500 flex items-center justify-center relative shadow-glow">
            <User className="w-8 h-8 text-primary-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">{worker?.name || "Worker"}</h1>
            <p className="text-slate-400 text-sm mt-0.5">{worker?.phone || ""}</p>
            {worker?.email && <p className="text-slate-500 text-xs mt-0.5">{worker.email}</p>}
          </div>
        </div>
      </motion.div>

      {/* Trust Score Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="glass-card rounded-3xl p-6 border-t border-t-secondary-500/30"
      >
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-2">
            <Award className="w-5 h-5 text-secondary-500" />
            <h3 className="font-bold text-lg text-white">Trust Score</h3>
          </div>
          <p className="text-3xl font-black text-secondary-400">
            {Math.round((worker?.trust_score || 0) * 100)}%
          </p>
        </div>

        <div className="w-full bg-slate-800 rounded-full h-2 mb-4 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${(worker?.trust_score || 0) * 100}%` }}
            transition={{ delay: 0.5, duration: 1, ease: "easeOut" }}
            className="bg-gradient-to-r from-primary-500 to-secondary-500 h-full rounded-full"
          />
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          You are eligible for automated UPI payouts during severe weather disruptions.
        </p>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-2 gap-4"
      >
        <div className="glass-panel p-4 rounded-2xl flex flex-col items-center text-center">
          <Shield className="w-6 h-6 text-primary-400 mb-2" />
          <p className="text-2xl font-bold">{worker?.weeks_active || 42}</p>
          <p className="text-xs text-slate-400">Weeks Active</p>
        </div>
        <div className="glass-panel p-4 rounded-2xl flex flex-col items-center text-center">
          <Activity className="w-6 h-6 text-amber-500 mb-2" />
          <p className="text-2xl font-bold capitalize">{worker?.platform || "Zomato"}</p>
          <p className="text-xs text-slate-400">Platform</p>
        </div>
      </motion.div>

      {/* Menu Options */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="space-y-2"
      >
        <div
          onClick={() => router.push("/settings")}
          className="glass-panel rounded-2xl flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center space-x-3">
            <Settings className="w-5 h-5 text-slate-400" />
            <span className="font-medium text-slate-200">Account Settings</span>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-500" />
        </div>

        <div
          onClick={() => router.push("/chat")}
          className="glass-panel rounded-2xl flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center space-x-3">
            <MessageCircle className="w-5 h-5 text-slate-400" />
            <span className="font-medium text-slate-200">Help &amp; Support</span>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-500" />
        </div>

        <Button variant="outline" className="w-full justify-between mt-4" onClick={handleLogout}>
          <span className="text-risk-danger">Logout Session</span>
          <LogOut className="w-5 h-5 text-risk-danger" />
        </Button>
      </motion.div>
    </div>
  );
}
