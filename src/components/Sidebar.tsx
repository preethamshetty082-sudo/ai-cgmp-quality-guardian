import React from "react";
import {
  ShieldAlert,
  Activity,
  Sliders,
  FileSpreadsheet,
  Microscope,
  BellRing,
  FileSearch,
  CheckSquare,
  HeartPulse,
  Cpu,
  History,
  Bot,
  Radio,
  Home,
} from "lucide-react";
import type { ScenarioInfo } from "../types.ts";

export type ViewType =
  | "landing"
  | "command_center"
  | "reference_profile"
  | "live_monitor"
  | "batch_analyzer"
  | "tablet_inspector"
  | "alert_center"
  | "deviation_investigation"
  | "capa_support"
  | "patient_safety"
  | "model_center"
  | "audit_trail";

interface SidebarProps {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  activeScenario: string;
  onSelectScenario: (scenarioId: "normal" | "drifting" | "high_risk" | "tablet_anomaly") => void;
  scenarios: ScenarioInfo[];
  activeAlertCount: number;
  postgresConnected: boolean;
  toggleAiChat: () => void;
  isAiChatOpen: boolean;
}

export function Sidebar({
  currentView,
  setCurrentView,
  activeScenario,
  onSelectScenario,
  scenarios,
  activeAlertCount,
  postgresConnected,
  toggleAiChat,
  isAiChatOpen,
}: SidebarProps) {
  const navItems: { id: ViewType; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "landing", label: "Overview", icon: <Home className="w-4 h-4" /> },
    { id: "command_center", label: "Command Center", icon: <Activity className="w-4 h-4" /> },
    { id: "reference_profile", label: "Reference Profile", icon: <Sliders className="w-4 h-4" /> },
    { id: "live_monitor", label: "Live Monitor", icon: <Radio className="w-4 h-4 text-sky-400 animate-pulse" /> },
    { id: "batch_analyzer", label: "Batch Analyzer", icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: "tablet_inspector", label: "Tablet Inspector", icon: <Microscope className="w-4 h-4" /> },
    { id: "alert_center", label: "Alert Center", icon: <BellRing className="w-4 h-4" />, badge: activeAlertCount },
    { id: "deviation_investigation", label: "Investigations", icon: <FileSearch className="w-4 h-4" /> },
    { id: "capa_support", label: "CAPA Support", icon: <CheckSquare className="w-4 h-4" /> },
    { id: "patient_safety", label: "Patient Safety", icon: <HeartPulse className="w-4 h-4" /> },
    { id: "model_center", label: "Model Center", icon: <Cpu className="w-4 h-4" /> },
    { id: "audit_trail", label: "Audit Trail", icon: <History className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-64 bg-[#06192a] border-r border-sky-900/40 text-slate-100 flex flex-col shrink-0 min-h-screen select-none">
      {/* Brand Header */}
      <div
        className="p-4 border-b border-sky-900/40 cursor-pointer bg-gradient-to-b from-sky-950/60 to-transparent"
        onClick={() => setCurrentView("landing")}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-sky-500 to-cyan-600 rounded-lg shadow-md border border-sky-400/30 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight text-white">Quality Control</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono uppercase bg-sky-500/20 text-sky-300 border border-sky-400/30">
                cGMP
              </span>
            </div>
            <p className="text-[10px] text-sky-300/80 font-mono">
              Predict • Prevent • Protect
            </p>
          </div>
        </div>
      </div>

      {/* Scenario Selector */}
      <div className="p-3 border-b border-sky-900/40 space-y-2 bg-[#081f33]/60">
        <div>
          <label className="text-[10px] font-mono uppercase tracking-wider text-sky-400/90 block mb-1">
            Manufacturing Scenario
          </label>
          <select
            value={activeScenario}
            onChange={(e) =>
              onSelectScenario(e.target.value as "normal" | "drifting" | "high_risk" | "tablet_anomaly")
            }
            aria-label="Select simulation scenario"
            className="w-full bg-[#051524] border border-sky-800/60 rounded px-2 py-1.5 text-xs text-sky-100 font-medium focus:outline-none focus:border-sky-400 cursor-pointer"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#06192a] text-slate-200">
                {s.id === "normal"
                  ? "1. Normal Batch (N01)"
                  : s.id === "drifting"
                  ? "2. Drifting Batch (D02)"
                  : s.id === "high_risk"
                  ? "3. High-Risk Batch (H03)"
                  : "4. Tablet Anomaly (T04)"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Left Navigation Categories */}
      <div className="p-2.5 flex-1 overflow-y-auto space-y-0.5 scrollbar-thin">
        <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-sky-400/70">
          Navigation Categories
        </div>
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 text-left ${
                isActive
                  ? "bg-sky-600/25 text-sky-200 border border-sky-500/40 shadow-sm font-semibold"
                  : "text-slate-300 hover:text-white hover:bg-sky-900/30"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={isActive ? "text-sky-300" : "text-sky-400/80"}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white shadow-sm">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* AI Chatbot CTA Footer */}
      <div className="p-3 border-t border-sky-900/40 bg-[#081f33]/80">
        <button
          onClick={toggleAiChat}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold text-xs rounded-lg shadow-md transition-all duration-150"
        >
          <Bot className="w-4 h-4 text-slate-950" />
          <span>AI Chatbot</span>
        </button>
      </div>
    </aside>
  );
}
