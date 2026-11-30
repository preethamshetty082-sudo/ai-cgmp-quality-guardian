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
  Database,
  Radio,
  Home,
  CheckCircle2,
  AlertCircle,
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

interface NavbarProps {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  activeScenario: string;
  onSelectScenario: (scenarioId: "normal" | "drifting" | "high_risk" | "tablet_anomaly") => void;
  scenarios: ScenarioInfo[];
  activeAlertCount: number;
  postgresConnected: boolean;
  toggleAiChat: () => void;
}

export function Navbar({
  currentView,
  setCurrentView,
  activeScenario,
  onSelectScenario,
  scenarios,
  activeAlertCount,
  postgresConnected,
  toggleAiChat,
}: NavbarProps) {
  const navItems: { id: ViewType; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "landing", label: "Overview", icon: <Home className="w-4 h-4" /> },
    { id: "command_center", label: "Command Center", icon: <Activity className="w-4 h-4" /> },
    { id: "reference_profile", label: "Reference Profile", icon: <Sliders className="w-4 h-4" /> },
    { id: "live_monitor", label: "Live Monitor", icon: <Radio className="w-4 h-4 text-emerald-400 animate-pulse" /> },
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
    <header className="bg-slate-950 border-b border-slate-800 text-slate-100 sticky top-0 z-40">
      {/* Top Bar: Brand, Scenario Selector, DB Status & AI Copilot CTA */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView("landing")}>
          <div className="p-2 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-lg shadow-sm border border-cyan-400/30 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-white">Ai cGMP Quality control</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-sky-500/10 text-sky-300 border border-sky-500/20">
                v2.6 cGMP
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Predict the deviation. Prevent the failure. Protect the patient.
            </p>
          </div>
        </div>

        {/* Right Action Tools: Scenario selector & AI Bot */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Deterministic Scenario Switcher */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700/80 rounded-md px-2.5 py-1 text-xs">
            <span className="text-slate-400 text-[11px] font-medium hidden md:inline">Simulation Scenario:</span>
            <select
              value={activeScenario}
              onChange={(e) =>
                onSelectScenario(e.target.value as "normal" | "drifting" | "high_risk" | "tablet_anomaly")
              }
              aria-label="Select simulation scenario"
              className="bg-transparent text-slate-200 font-medium text-xs focus:outline-none cursor-pointer pr-1"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-slate-200">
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

          {/* AI Quality Control Assistant Trigger */}
          <button
            onClick={toggleAiChat}
            className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-medium text-xs rounded-md shadow transition-all duration-150"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Chatbot</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <nav className="bg-slate-900/90 border-t border-slate-800/80 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center space-x-1 overflow-x-auto py-1 scrollbar-thin">
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                  isActive
                    ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                      isActive ? "bg-rose-500 text-white" : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
