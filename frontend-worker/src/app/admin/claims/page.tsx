"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield, CheckCircle2, XCircle, Clock, RefreshCcw } from "lucide-react";

export default function AdminClaimsPage() {
  const [claims, setClaims] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("pending");

  const fetchClaims = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/claims?status=${filter}`);
      const data = await res.json();
      setClaims(data.claims || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchClaims(); }, [filter]);

  const handleAction = async (claimId: string, action: "approved" | "rejected") => {
    try {
      await fetch(`http://localhost:5000/api/claims/${claimId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: action }),
      });
      fetchClaims();
    } catch (err) {
      console.error(err);
    }
  };

  const FILTERS = ["pending", "approved", "rejected"];

  return (
    <div className="px-4 py-6 space-y-5">
      <h1 className="text-xl font-bold">Claims Management</h1>

      {/* Filter Tabs */}
      <div className="flex space-x-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
              filter === f
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                : "bg-white/5 text-slate-400 border border-transparent hover:bg-white/10"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <RefreshCcw className="w-8 h-8 animate-spin text-amber-500" />
        </div>
      ) : claims.length === 0 ? (
        <div className="text-center py-10 text-slate-400">
          <Shield className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>No {filter} claims</p>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((claim, idx) => (
            <motion.div
              key={claim.claim_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className="glass-card p-5 rounded-2xl"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-semibold text-sm capitalize">{claim.trigger_type?.replace(/_/g, " ")}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{claim.claim_id}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-full flex items-center space-x-1 ${
                  claim.status === "approved" ? "bg-secondary-500/20 text-secondary-400"
                  : claim.status === "rejected" ? "bg-red-500/20 text-red-400"
                  : "bg-amber-500/20 text-amber-400"
                }`}>
                  {claim.status === "approved" ? <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                   : claim.status === "rejected" ? <XCircle className="w-3.5 h-3.5 mr-1" />
                   : <Clock className="w-3.5 h-3.5 mr-1" />}
                  {claim.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 mb-4">
                <span>Payout: <span className="text-white font-bold">₹{claim.payout_amount}</span></span>
                <span>Fraud: <span className={claim.fraud_score > 0.5 ? "text-red-400" : "text-secondary-400"}>{Math.round((claim.fraud_score || 0) * 100)}%</span></span>
                <span>Worker: {claim.worker_id}</span>
                <span>{new Date(claim.created_at).toLocaleDateString()}</span>
              </div>

              {claim.status === "pending" && (
                <div className="flex space-x-3">
                  <button
                    onClick={() => handleAction(claim.claim_id, "approved")}
                    className="flex-1 py-2 rounded-xl bg-secondary-500/20 text-secondary-400 border border-secondary-500/30 hover:bg-secondary-500/30 transition-all text-sm font-semibold flex items-center justify-center space-x-2"
                  >
                    <CheckCircle2 className="w-4 h-4" /> <span>Approve</span>
                  </button>
                  <button
                    onClick={() => handleAction(claim.claim_id, "rejected")}
                    className="flex-1 py-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all text-sm font-semibold flex items-center justify-center space-x-2"
                  >
                    <XCircle className="w-4 h-4" /> <span>Reject</span>
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
