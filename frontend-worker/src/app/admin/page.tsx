"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Shield, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ADMIN_PASSWORD = "kavach@admin2025";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    setTimeout(() => {
      if (password === ADMIN_PASSWORD) {
        sessionStorage.setItem("kavach_admin", "true");
        router.push("/admin/overview");
      } else {
        setError("Incorrect password. Access denied.");
      }
      setIsLoading(false);
    }, 800);
  };

  return (
    <div className="flex-1 flex flex-col justify-center px-6 py-12 relative z-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center text-center mb-10"
      >
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-amber-500 blur-[40px] opacity-30 rounded-full" />
          <div className="relative bg-slate-900 border border-amber-500/30 p-4 rounded-2xl shadow-xl">
            <Shield className="w-12 h-12 text-amber-400" />
          </div>
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Admin Portal</h1>
        <p className="text-slate-400 text-sm">KAVACH Platform Administration</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-6 rounded-3xl"
      >
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300 ml-1">Admin Password</label>
            <div className="relative">
              <Input
                type={showPass ? "text" : "password"}
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={<Lock className="w-5 h-5" />}
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
              >
                {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center space-x-2 text-risk-danger text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" variant="secondary" size="lg" className="w-full" isLoading={isLoading}>
            Access Admin Dashboard
          </Button>
        </form>
      </motion.div>

      <p className="text-center text-xs text-slate-600 mt-8">
        Not an admin? <a href="/" className="text-slate-400 hover:text-white transition-colors">Go to Worker App →</a>
      </p>
    </div>
  );
}
