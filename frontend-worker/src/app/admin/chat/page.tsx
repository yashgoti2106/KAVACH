"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Send, MessageSquare, ChevronLeft, Users } from "lucide-react";

const API = "http://localhost:5000";

export default function AdminChatPage() {
  const [threads, setThreads] = useState<any[]>([]);
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Load threads
  const loadThreads = async () => {
    try {
      const res = await fetch(`${API}/api/chat/threads/all`);
      const data = await res.json();
      setThreads(data.threads || []);
    } catch (err) { console.error(err); }
  };

  // Load messages for active thread
  const loadMessages = async (wid: string) => {
    try {
      const res = await fetch(`${API}/api/chat/${wid}`);
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    loadThreads();
    const interval = setInterval(loadThreads, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!activeThread) return;
    loadMessages(activeThread);

    // SSE for real-time
    if (eventSourceRef.current) eventSourceRef.current.close();
    const es = new EventSource(`${API}/api/chat/${activeThread}/stream`);
    es.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      setMessages((prev) => [...prev, msg]);
    };
    eventSourceRef.current = es;
    return () => es.close();
  }, [activeThread]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMsg.trim() || !activeThread) return;
    try {
      await fetch(`${API}/api/chat/${activeThread}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sender: "admin", text: newMsg }),
      });
      setNewMsg("");
    } catch (err) { console.error(err); }
  };

  // Thread list view
  if (!activeThread) {
    return (
      <div className="px-4 py-6 space-y-5">
        <h1 className="text-xl font-bold">Live Chat Inbox</h1>
        {threads.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No conversations yet</p>
            <p className="text-xs text-slate-500 mt-1">Workers will appear here when they send a message</p>
          </div>
        ) : (
          <div className="space-y-3">
            {threads.map((t, idx) => (
              <motion.button
                key={t.worker_id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                onClick={() => setActiveThread(t.worker_id)}
                className="w-full glass-panel p-4 rounded-2xl text-left flex items-center space-x-3 hover:bg-white/10 transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center font-bold text-amber-400">
                  {t.worker_name?.[0]?.toUpperCase() || "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <p className="font-semibold text-sm">{t.worker_name || "Unknown"}</p>
                    {t.unread_count > 0 && (
                      <span className="text-[10px] bg-amber-500 text-black px-2 py-0.5 rounded-full font-bold">
                        {t.unread_count}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{t.last_message || "No messages"}</p>
                  <p className="text-[10px] text-slate-500">{t.worker_city}</p>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Active chat view
  const activeThreadInfo = threads.find((t) => t.worker_id === activeThread);
  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="flex items-center space-x-3 px-4 py-3 border-b border-white/10 sticky top-0 bg-slate-950/90 backdrop-blur-sm z-10">
        <button onClick={() => setActiveThread(null)} className="text-slate-400 hover:text-white">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="w-9 h-9 rounded-full bg-amber-500/20 flex items-center justify-center font-bold text-amber-400 text-sm">
          {activeThreadInfo?.worker_name?.[0]?.toUpperCase() || "?"}
        </div>
        <div>
          <p className="font-semibold text-sm">{activeThreadInfo?.worker_name || activeThread}</p>
          <p className="text-xs text-slate-400">{activeThreadInfo?.worker_city}</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 pb-24 scrollbar-hide">
        {messages.map((msg, i) => (
          <div key={msg.id || i} className={`flex ${msg.sender === "admin" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
              msg.sender === "admin"
                ? "bg-amber-500/20 border border-amber-500/30 text-amber-100 rounded-br-sm"
                : "bg-white/10 border border-white/10 text-slate-200 rounded-bl-sm"
            }`}>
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
      <div className="sticky bottom-20 px-4 pb-4">
        <div className="flex items-center space-x-2 glass-panel rounded-2xl p-2">
          <input
            type="text"
            value={newMsg}
            onChange={(e) => setNewMsg(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type a reply..."
            className="flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-slate-500"
          />
          <button
            onClick={sendMessage}
            disabled={!newMsg.trim()}
            className="bg-amber-500 disabled:opacity-40 p-2.5 rounded-xl text-black hover:bg-amber-400 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
