"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck, Phone, ArrowRight, User, MapPin, Lock,
  Loader2, Building2, CheckCircle2, AlertCircle, KeyRound
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const API = "http://localhost:5000";
const PLATFORMS = ["Zomato", "Swiggy", "Blinkit", "Dunzo", "Zepto"];

type Step = "phone" | "register" | "login" | "otp" | "locating";

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("Zomato");
  const [isLoading, setIsLoading] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [existingName, setExistingName] = useState("");
  const [workerId, setWorkerId] = useState("");
  const [error, setError] = useState("");
  const [locationStatus, setLocationStatus] = useState<"idle" | "asking" | "detected" | "skipped">("idle");
  const [detectedCity, setDetectedCity] = useState<string | null>(null);

  // Step 1: Check if phone exists
  const handleCheckPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setError("Enter a valid 10-digit phone number");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/check-phone`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone }),
      });
      const data = await res.json();
      if (data.exists) {
        setIsNewUser(false);
        setExistingName(data.name || "");
        setStep("login");
      } else {
        setIsNewUser(true);
        setStep("register");
      }
    } catch (err) {
      setError("Network error. Is the backend running?");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2a (new user): Register with name, password, platform
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || name.trim().length < 2) {
      setError("Please enter your full name");
      return;
    }
    if (password.length < 4) {
      setError("Password must be at least 4 characters");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, ""),
          password,
          platform,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      setWorkerId(data.worker_id);
      setStep("otp");
    } catch (err) {
      setError("Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2b (existing user): Login with password
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!password) {
      setError("Please enter your password");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.replace(/\D/g, ""),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      setWorkerId(data.worker_id);
      setExistingName(data.name || "");
      setStep("otp");
    } catch (err) {
      setError("Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: OTP verify
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (otp.length < 6) {
      setError("Enter the 6-digit OTP");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.replace(/\D/g, ""),
          otp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "OTP verification failed");
        setIsLoading(false);
        return;
      }

      localStorage.setItem("kavach_worker_id", data.worker.worker_id);
      setIsLoading(false);
      setStep("locating");
      requestLocation();
    } catch (err) {
      setError("Verification failed. Please try again.");
      setIsLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    try {
      await fetch(`${API}/api/auth/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.replace(/\D/g, "") }),
      });
      setError("");
      setOtp("");
    } catch {}
  };

  // GPS location detection
  const requestLocation = () => {
    setLocationStatus("asking");
    if (!navigator.geolocation) {
      setLocationStatus("skipped");
      router.push("/dashboard");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocationStatus("detected");

        try {
          const res = await fetch(`${API}/api/weather/by-coords?lat=${latitude}&lon=${longitude}`);
          const d = await res.json();
          const realCity = d.city || "Unknown";
          const realArea = d.area || d.city || "Unknown";
          setDetectedCity(`${realArea}, ${realCity}`);

          // Update worker with real location (city/area from OpenStreetMap)
          const wid = localStorage.getItem("kavach_worker_id");
          if (wid) {
            await fetch(`${API}/api/workers/${wid}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                latitude,
                longitude,
                city: realCity,
                area: realArea,
                zone_id: d.zone_id || `${realCity.substring(0, 3).toUpperCase()}-GEN`,
              }),
            });
          }
        } catch { /* silent fail */ }

        setTimeout(() => router.push("/dashboard"), 2000);
      },
      () => {
        setLocationStatus("skipped");
        router.push("/dashboard");
      },
      { timeout: 8000 }
    );
  };

  return (
    <div className="flex-1 flex flex-col justify-center px-6 py-12 relative z-10">
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center text-center mb-10"
      >
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-primary-500 blur-[40px] opacity-40 rounded-full animate-pulse" />
          <div className="relative bg-slate-900 border border-slate-700 p-4 rounded-2xl shadow-xl">
            <ShieldCheck className="w-12 h-12 text-primary-400" />
          </div>
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-glow">Welcome to KAVACH</h1>
        <p className="text-slate-400 text-sm">AI-Powered Income Protection for Gig Workers</p>
      </motion.div>

      <AnimatePresence mode="wait">
        {/* STEP 1: Phone */}
        {step === "phone" && (
          <motion.div key="phone" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="glass-card p-6 rounded-3xl">
            <h2 className="text-lg font-bold mb-1">Enter Your Phone</h2>
            <p className="text-slate-400 text-sm mb-5">We&apos;ll check if you&apos;re registered or create your account</p>
            <form onSubmit={handleCheckPhone} className="space-y-4">
              <Input
                type="tel"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                icon={<Phone className="w-5 h-5" />}
              />
              {error && <p className="text-red-400 text-sm flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{error}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isLoading}>
                Continue <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </form>
          </motion.div>
        )}

        {/* STEP 2a: Register (new user) */}
        {step === "register" && (
          <motion.div key="register" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="glass-card p-6 rounded-3xl">
            <h2 className="text-lg font-bold mb-1">Create Your Account</h2>
            <p className="text-slate-400 text-sm mb-5">New number detected — let&apos;s set up your profile</p>
            <form onSubmit={handleRegister} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Full Name</label>
                <Input
                  type="text"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  icon={<User className="w-5 h-5" />}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Password</label>
                <Input
                  type="password"
                  placeholder="Create a password (min 4 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  icon={<Lock className="w-5 h-5" />}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Gig Platform</label>
                <div className="flex flex-wrap gap-2">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlatform(p)}
                      className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${platform === p ? "bg-primary-600/30 border-primary-500/50 text-primary-300" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              {error && <p className="text-red-400 text-sm flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{error}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isLoading}>
                Register & Get OTP <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <button type="button" onClick={() => { setStep("phone"); setError(""); setPassword(""); }} className="w-full text-center text-sm text-slate-500 hover:text-white">
                ← Change number
              </button>
            </form>
          </motion.div>
        )}

        {/* STEP 2b: Login (existing user) */}
        {step === "login" && (
          <motion.div key="login" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="glass-card p-6 rounded-3xl">
            <h2 className="text-lg font-bold mb-1">Welcome back{existingName ? `, ${existingName.split(" ")[0]}` : ""}!</h2>
            <p className="text-slate-400 text-sm mb-5">Enter your password to continue</p>
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={<Lock className="w-5 h-5" />}
              />
              {error && <p className="text-red-400 text-sm flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{error}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isLoading}>
                Login & Get OTP <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <button type="button" onClick={() => { setStep("phone"); setError(""); setPassword(""); }} className="w-full text-center text-sm text-slate-500 hover:text-white">
                ← Change number
              </button>
            </form>
          </motion.div>
        )}

        {/* STEP 3: OTP */}
        {step === "otp" && (
          <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="glass-card p-6 rounded-3xl">
            <h2 className="text-lg font-bold mb-1">Verify OTP</h2>
            <p className="text-slate-400 text-sm mb-1">6-digit OTP sent to +91 {phone}</p>
            <p className="text-xs text-primary-400 mb-5 flex items-center"><KeyRound className="w-3 h-3 mr-1" />Check the backend console for OTP</p>
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <Input
                type="text"
                placeholder="••••••"
                value={otp}
                maxLength={6}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="text-center text-2xl tracking-[0.5em] font-mono"
              />
              {error && <p className="text-red-400 text-sm flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{error}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isLoading}>
                Verify & Login <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <div className="flex justify-between">
                <button type="button" onClick={() => { setStep(isNewUser ? "register" : "login"); setError(""); setOtp(""); }} className="text-sm text-slate-500 hover:text-white">
                  ← Go back
                </button>
                <button type="button" onClick={handleResendOtp} className="text-sm text-primary-400 hover:text-primary-300">
                  Resend OTP
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* STEP 4: Location */}
        {step === "locating" && (
          <motion.div key="locating" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-8 rounded-3xl text-center">
            {locationStatus === "asking" || locationStatus === "idle" ? (
              <>
                <div className="w-20 h-20 rounded-full bg-primary-500/20 flex items-center justify-center mx-auto mb-5 relative">
                  <div className="absolute inset-0 rounded-full bg-primary-500/20 animate-ping" />
                  <MapPin className="w-10 h-10 text-primary-400 relative z-10" />
                </div>
                <h2 className="text-xl font-bold mb-2">Detecting Your Zone</h2>
                <p className="text-slate-400 text-sm">Allow location to get accurate weather triggers for your area</p>
              </>
            ) : locationStatus === "detected" ? (
              <>
                <CheckCircle2 className="w-16 h-16 text-secondary-400 mx-auto mb-4" />
                <h2 className="text-xl font-bold mb-2">{detectedCity || "Location"} Detected!</h2>
                <p className="text-slate-400 text-sm">Your coverage zone is now set. Redirecting…</p>
              </>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-center text-xs text-slate-600 mt-8"
      >
        Admin?{" "}
        <a href="/admin" className="text-slate-400 hover:text-white transition-colors">
          Access Admin Portal →
        </a>
      </motion.p>
    </div>
  );
}
