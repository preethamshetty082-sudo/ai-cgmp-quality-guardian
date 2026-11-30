import React, { useState, useRef, useEffect } from "react";
import {
  Bot,
  X,
  Send,
  Sparkles,
  ShieldAlert,
  AlertCircle,
  HelpCircle,
  RefreshCw,
} from "lucide-react";
import type { BatchRecord } from "../types.ts";

interface AiChatbotProps {
  isOpen: boolean;
  onClose: () => void;
  activeBatch?: BatchRecord;
}

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
}

const SUGGESTED_QUERIES = [
  "What active alerts exist for this batch?",
  "Inspect anomalous tablets #142 and #155",
  "What is the current granulation moisture LOD trend?",
  "Evaluate USP <905> uniformity & API assay",
  "Assess predicted dissolution & f2 similarity",
  "Compare batch quality health scores",
];

// Helper to remove any ** symbols from answers
function stripDoubleAsterisks(str: string): string {
  if (!str) return "";
  return str.replace(/\*\*/g, "");
}

export function AiChatbot({ isOpen, onClose, activeBatch }: AiChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!messageText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          batchContext: {
            batchNumber: activeBatch?.batchNumber || "BATCH-2026-D02",
            healthScore: activeBatch?.overallHealthScore || 76,
            driftIndex: activeBatch?.processDriftIndex || 38.5,
            status: activeBatch?.status || "QA Review Required",
          },
        }),
      });

      const data = await res.json();
      const rawReply = data.reply || "No response received.";
      const botMsg: Message = {
        id: `b-${Date.now()}`,
        sender: "bot",
        text: stripDoubleAsterisks(rawReply),
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errorMsg: Message = {
        id: `err-${Date.now()}`,
        sender: "bot",
        text: stripDoubleAsterisks(`Error connecting to AI Chatbot service: ${(err as Error).message}.`),
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[480px] z-50 bg-[#06192a]/95 backdrop-blur-md border-l border-sky-900/60 shadow-2xl flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-sky-900/40 flex items-center justify-between bg-[#041220]/90">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-sky-500/15 border border-sky-400/30 text-sky-400 rounded-md">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-sm text-sky-100">Quality Control AI Chatbot</h2>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-700">
                Gemini 3.8
              </span>
            </div>
            <p className="text-[11px] text-sky-300/70 font-mono">
              Active Batch: <span className="text-white font-semibold">{activeBatch?.batchNumber || "BATCH-2026-D02"}</span>
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close AI Chatbot"
          className="p-1 rounded-md text-sky-400 hover:text-white hover:bg-sky-900/40 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Scroll Area - Clean state with no placeholder text; only shows questions and answers */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {messages.map((m) => {
          const isBot = m.sender === "bot";
          return (
            <div key={m.id} className={`flex flex-col ${isBot ? "items-start" : "items-end"}`}>
              <div className="text-[10px] text-sky-400/80 mb-1 flex items-center gap-1 font-mono">
                {isBot ? <span className="text-sky-300 font-semibold">Quality Control AI</span> : <span>You (QA Officer)</span>}
                <span>• {m.timestamp}</span>
              </div>
              <div
                className={`max-w-[92%] rounded-lg p-3 text-xs leading-relaxed ${
                  isBot
                    ? "bg-[#082238] border border-sky-800/60 text-sky-100 whitespace-pre-line shadow-sm"
                    : "bg-gradient-to-r from-sky-500 to-cyan-500 text-slate-950 font-medium shadow-sm"
                }`}
              >
                {stripDoubleAsterisks(m.text)}
              </div>
            </div>
          );
        })}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-sky-300 bg-[#082238]/80 p-3 rounded-lg border border-sky-800/60">
            <RefreshCw className="w-3.5 h-3.5 text-sky-400 animate-spin" />
            <span>Consulting manufacturing database &amp; analyzing parameters...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Queries */}
      <div className="px-3 pt-2.5 pb-1.5 bg-[#03111f] border-t border-sky-900/40">
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-sky-400 mb-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          <span>Suggested Queries:</span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
          {SUGGESTED_QUERIES.map((query, idx) => (
            <button
              key={idx}
              type="button"
              disabled={loading}
              onClick={() => handleSend(query)}
              className="text-left text-[11px] bg-[#072138] hover:bg-sky-900/60 border border-sky-800/70 hover:border-sky-500 text-sky-200 px-2.5 py-1 rounded transition text-ellipsis overflow-hidden whitespace-normal disabled:opacity-50"
            >
              {query}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <div className="p-3 border-t border-sky-900/50 bg-[#041424]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about manufacturing database, batch data, tablets, alerts..."
            disabled={loading}
            className="flex-1 bg-[#061a2c] border border-sky-800/70 rounded-md px-3 py-2 text-xs text-sky-100 placeholder-sky-400/50 focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message to AI Chatbot"
            className="p-2 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 disabled:opacity-40 text-slate-950 font-bold rounded-md transition shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
