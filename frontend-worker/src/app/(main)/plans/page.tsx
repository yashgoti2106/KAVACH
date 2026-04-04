"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, CheckCircle2, ChevronRight, Activity, Sparkles, CloudRain, ThermometerSun, Wind, Factory, Zap, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

const TRIGGER_ICONS: Record<string, any> = {
  heavy_rain: CloudRain,
  extreme_heat: ThermometerSun,
  severe_aqi: Factory,
  curfew_strike: Zap,
  app_downtime: Activity,
  dense_fog: Eye,
};

const TRIGGER_LABELS: Record<string, string> = {
  heavy_rain: "Heavy Rain",
  extreme_heat: "Extreme Heat",
  severe_aqi: "Severe AQI",
  curfew_strike: "Curfew/Strike",
  app_downtime: "App Downtime",
  dense_fog: "Dense Fog",
};

// Fixed payouts — worker sees exactly what they'll get
const FIXED_PAYOUTS: Record<string, Record<string, number>> = {
  "Shield Lite":  { heavy_rain: 200, extreme_heat: 150, severe_aqi: 200, curfew_strike: 250, app_downtime: 100, dense_fog: 150 },
  "Shield Core":  { heavy_rain: 350, extreme_heat: 250, severe_aqi: 300, curfew_strike: 400, app_downtime: 175, dense_fog: 250 },
  "Shield Max":   { heavy_rain: 500, extreme_heat: 400, severe_aqi: 450, curfew_strike: 600, app_downtime: 250, dense_fog: 350 },
};

const PLANS = [
  { id: "Shield Lite", name: "Shield Lite", coverage: 750, premium: 29, color: "text-slate-300", bg: "from-slate-800 to-slate-900", border: "border-slate-700" },
  { id: "Shield Core", name: "Shield Core", coverage: 1200, premium: 49, color: "text-primary-400", bg: "from-primary-900/40 to-slate-900", border: "border-primary-500/50", popular: true },
  { id: "Shield Max", name: "Shield Max", coverage: 2000, premium: 79, color: "text-amber-400", bg: "from-amber-900/20 to-slate-900", border: "border-amber-500/30" }
];

export default function PlansPage() {
  const router = useRouter();
  const [recommendation, setRecommendation] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [showPayouts, setShowPayouts] = useState(false);

  useEffect(() => {
    async function fetchRecommendation() {
      try {
        const workerId = localStorage.getItem("kavach_worker_id") || "WKR-00003";
        const res = await fetch("http://localhost:5000/api/policies/calculate-premium", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ worker_id: workerId })
        });
        const data = await res.json();
        setRecommendation(data.recommendation);
        setSelectedPlan(data.recommendation.tier);
      } catch (err) {
        console.error("Premium fetch err:", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchRecommendation();
  }, []);

  const handlePurchase = async () => {
    if (!selectedPlan) return;
    setPurchasing(true);
    try {
      const workerId = localStorage.getItem("kavach_worker_id") || "WKR-00003";
      await fetch("http://localhost:5000/api/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ worker_id: workerId, plan: selectedPlan })
      });
      router.push("/dashboard");
    } catch (err) {
      console.error(err);
      setPurchasing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen">
        <Activity className="w-10 h-10 animate-spin text-primary-500 mb-4" />
        <p className="text-slate-400 text-sm animate-pulse">Running ML pricing models...</p>
      </div>
    );
  }

  return (
    <div className="px-6 py-8 space-y-6 pb-24">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold tracking-tight mb-2">Coverage Plans</h1>
        <p className="text-slate-400 text-sm">Fixed payouts — you know exactly what you&apos;ll get</p>
      </motion.div>

      {/* AI Recommendation Banner */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="relative overflow-hidden rounded-2xl p-[1px] bg-gradient-to-r from-primary-500 via-secondary-500 to-primary-500 animate-pulse-glow"
      >
        <div className="bg-slate-950 p-5 rounded-2xl h-full w-full relative z-10">
          <div className="flex items-center space-x-2 mb-2">
            <Sparkles className="w-5 h-5 text-secondary-400" />
            <span className="font-bold text-sm text-secondary-400 uppercase tracking-wide">AI Recommendation</span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed mb-3">
            Based on your zone&apos;s flood risk (<span className="text-white font-bold">{Math.round((recommendation?.risk_factors?.zone_flood_risk || 0.6) * 100)}%</span>) 
            and current season, we recommend the <span className="text-white font-bold">{recommendation?.tier || "Shield Core"}</span> plan.
          </p>
          <div className="flex justify-between items-center text-xs text-slate-500 border-t border-white/10 pt-3">
            <span>Calculated right now</span>
            <span>Dynamic Pricing active</span>
          </div>
        </div>
      </motion.div>

      {/* Plan Selection */}
      <div className="space-y-4">
        {PLANS.map((plan, idx) => {
          const isSelected = selectedPlan === plan.id;
          const payouts = FIXED_PAYOUTS[plan.id];
          
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + idx * 0.1 }}
              onClick={() => setSelectedPlan(plan.id)}
              className={`relative cursor-pointer transition-all duration-300 rounded-3xl overflow-hidden border ${isSelected ? plan.border : 'border-white/5 opacity-70 hover:opacity-100'}`}
            >
              <div className={`p-6 bg-gradient-to-br ${plan.bg} relative z-10 backdrop-blur-md`}>
                {plan.popular && (
                  <span className="absolute top-0 right-6 bg-primary-600 text-[10px] font-bold px-3 py-1 rounded-b-lg shadow-lg">
                    POPULAR
                  </span>
                )}
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className={`text-xl font-bold ${isSelected ? plan.color : 'text-slate-300'}`}>{plan.name}</h3>
                    <p className="text-sm text-slate-400 mt-1">Covers up to ₹{plan.coverage}</p>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${isSelected ? plan.border + ' bg-white/10' : 'border-slate-600'}`}>
                    {isSelected && <div className="w-3 h-3 rounded-full bg-white/60 shadow-glow" />}
                  </div>
                </div>

                <div className="flex items-end space-x-1">
                  <span className="text-3xl font-black text-white">₹{plan.premium}</span>
                  <span className="text-slate-400 text-sm mb-1">/ week</span>
                </div>
                
                <AnimatePresence>
                  {isSelected && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden mt-4 pt-4 border-t border-white/10"
                    >
                      <ul className="space-y-2 text-sm text-slate-300 mb-4">
                        <li className="flex items-center"><CheckCircle2 className="w-4 h-4 mr-2" style={{ color: "var(--color-primary-400)" }} /> Fully automatic — no approval needed</li>
                        <li className="flex items-center"><CheckCircle2 className="w-4 h-4 mr-2" style={{ color: "var(--color-primary-400)" }} /> Fixed payout — you know exactly what you get</li>
                        <li className="flex items-center"><CheckCircle2 className="w-4 h-4 mr-2" style={{ color: "var(--color-primary-400)" }} /> 10-minute UPI transfer</li>
                      </ul>

                      {/* Fixed Payout Table */}
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setShowPayouts(!showPayouts); }}
                        className="w-full text-left text-xs text-primary-400 hover:text-primary-300 mb-3 flex items-center"
                      >
                        <Shield className="w-3 h-3 mr-1" />
                        {showPayouts ? "Hide" : "View"} exact payout amounts ▾
                      </button>

                      <AnimatePresence>
                        {showPayouts && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden mb-4"
                          >
                            <div className="bg-white/5 rounded-xl p-3 space-y-2">
                              {Object.entries(payouts).map(([trigger, amount]) => {
                                const Icon = TRIGGER_ICONS[trigger] || Activity;
                                return (
                                  <div key={trigger} className="flex justify-between items-center text-sm">
                                    <span className="flex items-center text-slate-400">
                                      <Icon className="w-3.5 h-3.5 mr-2 text-slate-500" />
                                      {TRIGGER_LABELS[trigger]}
                                    </span>
                                    <span className="font-bold text-white">₹{amount}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      
                      <Button 
                        variant="primary" 
                        size="lg" 
                        className="w-full"
                        isLoading={purchasing}
                        onClick={(e) => { e.stopPropagation(); handlePurchase(); }}
                      >
                        Purchase {plan.name} <ChevronRight className="w-5 h-5 ml-2" />
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
