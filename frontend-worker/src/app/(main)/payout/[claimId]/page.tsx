"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, ArrowRight, Banknote, ShieldCheck, ChevronLeft, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PayoutPage() {
  const params = useParams();
  const router = useRouter();
  const [claim, setClaim] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState<"processing" | "success">("processing");

  useEffect(() => {
    async function fetchClaim() {
      try {
        // Fetch real claim data from API
        const res = await fetch(`http://localhost:5000/api/claims?worker_id=${localStorage.getItem("kavach_worker_id") || "WKR-00003"}`);
        const data = await res.json();
        
        // Find the specific claim or use the latest approved one
        const claimId = params.claimId as string;
        const found = data.claims?.find((c: any) => c.claim_id === claimId) 
          || data.claims?.find((c: any) => c.status === "approved");
        
        if (found) {
          setClaim({
            id: found.claim_id,
            amount: found.payout_amount,
            cause: (found.trigger_type || "disruption").replace(/_/g, " "),
            date: new Date(found.created_at).toLocaleDateString(),
            status: found.status,
            plan: found.policy_id,
          });
        } else {
          setClaim({
            id: claimId || "CLM-NONE",
            amount: 0,
            cause: "No approved claim found",
            date: new Date().toLocaleDateString(),
            status: "none",
          });
        }
      } catch (err) {
        console.error("Claim fetch error:", err);
        setClaim({ id: "CLM-ERR", amount: 0, cause: "Error loading claim", date: "", status: "error" });
      } finally {
        setIsLoading(false);
      }
    }
    fetchClaim();
  }, [params.claimId]);

  const handleTransfer = () => {
    setStatus("success");
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen">
        <Activity className="w-8 h-8 animate-spin text-primary-500 mb-4" />
        <p className="text-slate-400 text-sm animate-pulse">Loading claim details...</p>
      </div>
    );
  }

  if (!claim || claim.amount === 0) {
    return (
      <div className="px-6 py-8 min-h-screen flex flex-col items-center justify-center">
        <ShieldCheck className="w-16 h-16 text-slate-600 mb-4" />
        <h1 className="text-xl font-bold mb-2">No Payout Available</h1>
        <p className="text-slate-400 text-center mb-6">No approved claims found for this ID.</p>
        <Button variant="outline" onClick={() => router.push("/dashboard")}>Back to Dashboard</Button>
      </div>
    );
  }

  return (
    <div className="px-6 py-8 min-h-screen bg-slate-950 flex flex-col">
      <button onClick={() => router.back()} className="text-slate-400 mb-6 flex items-center text-sm hover:text-white transition-colors">
        <ChevronLeft className="w-4 h-4 mr-1" /> Back
      </button>

      {status === "processing" ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} 
          className="flex-1 flex flex-col items-center pt-10"
        >
          <div className="w-20 h-20 bg-primary-900/40 rounded-full flex items-center justify-center mb-6 shadow-glow">
            <ShieldCheck className="w-10 h-10 text-primary-400" />
          </div>
          
          <h1 className="text-2xl font-bold mb-2">Claim Auto-Approved</h1>
          <p className="text-slate-400 text-center mb-10 max-w-xs">
            Your claim for <span className="text-white font-medium capitalize">{claim.cause}</span> was automatically approved. No admin review needed.
          </p>
          
          <div className="glass-card w-full p-6 rounded-3xl mb-12 relative overflow-hidden text-center">
            <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 to-transparent" />
            <p className="text-slate-400 text-sm mb-1 relative z-10">Fixed Payout Amount</p>
            <h2 className="text-5xl font-black text-white text-glow mb-4 relative z-10">₹{claim.amount}</h2>
            
            <div className="flex justify-between items-center text-sm border-t border-white/10 pt-4 relative z-10">
              <span className="text-slate-500">Transfer via</span>
              <span className="font-bold text-slate-200">Razorpay UPI</span>
            </div>
            <div className="flex justify-between items-center text-sm mt-2 relative z-10">
              <span className="text-slate-500">Claim ID</span>
              <span className="font-bold text-slate-200">{claim.id}</span>
            </div>
          </div>
          
          <div className="w-full mt-auto pb-10">
            <Button size="lg" className="w-full h-16 text-lg rounded-2xl" onClick={handleTransfer}>
              Transfer to Bank <ArrowRight className="w-6 h-6 ml-2" />
            </Button>
            <p className="text-center text-xs text-slate-500 mt-4 flex items-center justify-center">
              <ShieldCheck className="w-3 h-3 mr-1" /> Secured by Razorpay
            </p>
          </div>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} 
          animate={{ opacity: 1, scale: 1 }} 
          transition={{ type: "spring", bounce: 0.5 }}
          className="flex-1 flex flex-col items-center justify-center text-center pb-20"
        >
          <div className="relative mb-8">
            <motion.div 
              initial={{ scale: 0 }} 
              animate={{ scale: 1 }} 
              transition={{ delay: 0.2, type: "spring" }}
              className="absolute inset-0 bg-secondary-500 blur-[50px] opacity-40 rounded-full" 
            />
            <CheckCircle2 className="w-32 h-32 text-secondary-400 relative z-10 drop-shadow-2xl" />
          </div>
          
          <h1 className="text-4xl font-black text-white mb-2 text-glow-success">₹{claim.amount}</h1>
          <h2 className="text-xl font-bold text-secondary-400 mb-6">Transfer Successful!</h2>
          
          <p className="text-slate-400 max-w-xs mb-10">
            The fixed payout of ₹{claim.amount} has been auto-transferred to your linked UPI bank account. No approval was needed.
          </p>
          
          <Button variant="outline" size="lg" onClick={() => router.push("/dashboard")}>
            Back to Dashboard
          </Button>
        </motion.div>
      )}
    </div>
  );
}
