"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Send, ChevronLeft, HeadphonesIcon, HelpCircle } from "lucide-react";

const API = "http://localhost:5000";

export default function WorkerChatPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [workerId, setWorkerId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const wid = localStorage.getItem("kavach_worker_id");
    if (!wid) { router.push("/"); return; }
    setWorkerId(wid);

    // Load messages
    fetch(`${API}/api/chat/${wid}`)
      .then((r) => r.json())
      .then((d) => setMessages(d.messages || []));

    // SSE stream
    const es = new EventSource(`${API}/api/chat/${wid}/stream`);
    es.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      setMessages((prev) => [...prev, msg]);
    };
    eventSourceRef.current = es;
    return () => es.close();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMsg.trim() || !workerId) return;
    try {
      await fetch(`${API}/api/chat/${workerId}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sender: "worker", text: newMsg }),
      });
      setNewMsg("");
    } catch (err) { console.error(err); }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center space-x-3 px-4 py-3 border-b border-white/10 sticky top-0 bg-slate-950/90 backdrop-blur-sm z-10">
        <button onClick={() => router.back()} className="text-slate-400 hover:text-white">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="w-9 h-9 rounded-full bg-primary-500/20 flex items-center justify-center">
          <HeadphonesIcon className="w-5 h-5 text-primary-400" />
        </div>
        <div>
          <p className="font-semibold text-sm">KAVACH Support</p>
          <div className="flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary-400 animate-pulse" />
            <p className="text-xs text-secondary-400">Online</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 pb-4 scrollbar-hide">
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="text-center py-10"
          >
            <HelpCircle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400 text-sm font-medium">Start a conversation</p>
            <p className="text-slate-600 text-xs mt-1">Our team typically replies within minutes</p>
          </motion.div>
        )}
        {messages.map((msg, i) => (
          <div key={msg.id || i} className={`flex ${msg.sender === "worker" ? "justify-end" : "justify-start"}`}>
            {msg.sender === "admin" && (
              <div className="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center mr-2 self-end flex-shrink-0">
                <HeadphonesIcon className="w-3.5 h-3.5 text-amber-400" />
              </div>
            )}
            <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
              msg.sender === "worker"
                ? "bg-primary-600/30 border border-primary-500/30 text-white rounded-br-sm"
                : "bg-white/10 border border-white/10 text-slate-200 rounded-bl-sm"
            }`}>
              {msg.sender === "admin" && <p className="text-[10px] text-amber-400 font-semibold mb-1">KAVACH Support</p>}
              <p>{msg.text}</p>
              <p className="text-[10px] mt-1 opacity-50">
                {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center space-x-2 glass-panel rounded-2xl p-2">
          <input
            type="text"
            value={newMsg}
            onChange={(e) => setNewMsg(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Message our support team..."
            className="flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-slate-500"
          />
          <button
            onClick={sendMessage}
            disabled={!newMsg.trim()}
            className="bg-primary-600 disabled:opacity-40 p-2.5 rounded-xl text-white hover:bg-primary-500 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
