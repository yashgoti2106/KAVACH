"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Newspaper, AlertCircle, RefreshCcw, BellRing, ExternalLink } from "lucide-react";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [workerCity, setWorkerCity] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAndAnalyze() {
      try {
        // Get worker's city for location-relevant news
        const workerId = localStorage.getItem("kavach_worker_id") || "WKR-00003";
        let city = "";
        try {
          const wRes = await fetch(`http://localhost:5000/api/workers/${workerId}`);
          const wData = await wRes.json();
          city = wData.worker?.city || "";
          setWorkerCity(city);
        } catch {}

        // Fetch live news from backend (already classified by NLP)
        const newsRes = await fetch(`http://localhost:5000/api/news/live?city=${encodeURIComponent(city)}`);
        const newsData = await newsRes.json();
        setAlerts(newsData.results || []);
      } catch (err) {
        console.error("Alerts fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchAndAnalyze();
  }, []);

  const disruptionCount = alerts.filter((a) => a.disruption_detected).length;
  const disruptionPct = alerts.length > 0 ? Math.round((disruptionCount / alerts.length) * 100) : 0;

  return (
    <div className="px-6 py-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold tracking-tight mb-2">Zone Alerts</h1>
        <p className="text-slate-400 text-sm">
          AI-analyzed live news &amp; disruption forecasts{workerCity ? ` for ${workerCity}` : ""}
        </p>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} 
        animate={{ opacity: 1, scale: 1 }} 
        transition={{ delay: 0.1 }}
        className="glass-card rounded-3xl p-6 border-l-4 border-l-risk-warning flex items-start space-x-4"
      >
        <div className="bg-risk-warning/20 p-3 rounded-xl text-risk-warning mt-1">
          <BellRing className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <h3 className="font-bold text-lg text-white mb-1">Disruption Analysis</h3>
          <p className="text-sm text-slate-300">
            Based on NLP analysis of live news, <span className="text-risk-warning font-bold">{disruptionPct}%</span> of scanned headlines indicate potential disruptions in your zone.
          </p>
        </div>
      </motion.div>

      <div className="space-y-4 pt-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Live News Sources</h3>
        
        {isLoading ? (
          <div className="flex justify-center py-8 text-primary-500">
            <RefreshCcw className="w-8 h-8 animate-spin" />
          </div>
        ) : alerts.length === 0 ? (
          <div className="glass-panel p-6 rounded-2xl text-center">
            <Newspaper className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm text-slate-400">No disruption news found at this time</p>
          </div>
        ) : (
          alerts.map((alert, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + idx * 0.1 }}
              className="glass-panel p-4 rounded-2xl"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex space-x-2 items-center">
                  <Newspaper className="w-4 h-4 text-slate-500" />
                  <span className="text-xs text-slate-500">{alert.source || "News"}</span>
                </div>
                {alert.disruption_detected && (
                  <span className="text-[10px] font-bold bg-risk-danger/20 text-risk-danger px-2 py-0.5 rounded-full flex items-center">
                    <AlertCircle className="w-3 h-3 mr-1" /> Flagged
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-200 leading-relaxed mb-3">&quot;{alert.original_text}&quot;</p>
              
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs font-medium text-primary-300 bg-primary-900/50 px-2.5 py-1 rounded-md border border-primary-500/20">
                  {(alert.category || "general").replace("_", " ").toUpperCase()}
                </span>
                <span className="text-xs font-medium text-slate-400 bg-slate-800 px-2.5 py-1 rounded-md">
                  Conf: {Math.round((alert.confidence || 0.5) * 100)}%
                </span>
                {alert.url && (
                  <a href={alert.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-400 hover:text-primary-300 flex items-center ml-auto">
                    <ExternalLink className="w-3 h-3 mr-1" /> Source
                  </a>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
