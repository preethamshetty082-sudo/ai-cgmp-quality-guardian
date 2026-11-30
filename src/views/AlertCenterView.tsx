import React, { useState } from "react";
import {
  BellRing,
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Filter,
  ShieldAlert,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import type { AlertItem } from "../types.ts";
import type { ViewType } from "../components/Navbar.tsx";

interface AlertCenterViewProps {
  alerts: AlertItem[];
  onAcknowledgeAlert: (alertId: string) => void;
  onEscalateAlert: (alertId: string) => void;
  onNavigate: (view: ViewType) => void;
}

export function AlertCenterView({
  alerts,
  onAcknowledgeAlert,
  onEscalateAlert,
  onNavigate,
}: AlertCenterViewProps) {
  const [filterSeverity, setFilterSeverity] = useState<string>("all");

  const filteredAlerts = alerts.filter((a) => {
    if (filterSeverity === "all") return true;
    return a.severity.toLowerCase() === filterSeverity.toLowerCase();
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header Card */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
              ALARM MANAGEMENT
            </span>
            <h1 className="text-base font-bold text-white font-mono">
              Quality Alert &amp; OOT Sentinel Center
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time process boundary excursions, statistical drift flags, and individual tablet outliers.
          </p>
        </div>

        {/* Severity Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Filter Severity:</span>
          {["all", "Critical", "Major", "Minor"].map((sev) => (
            <button
              key={sev}
              onClick={() => setFilterSeverity(sev)}
              className={`px-2.5 py-1 rounded text-xs font-mono transition ${
                filterSeverity.toLowerCase() === sev.toLowerCase()
                  ? "bg-teal-500 text-slate-950 font-bold"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {sev.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts Grid */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 bg-slate-900 rounded-xl border border-slate-800">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <div className="font-semibold text-white">No Matching Quality Alerts</div>
            <p className="text-slate-500 mt-1">All monitored parameters are conforming within normal boundaries.</p>
          </div>
        ) : (
          filteredAlerts.map((al) => {
            const isCrit = al.severity === "Critical";
            const isMaj = al.severity === "Major";
            return (
              <div
                key={al.id}
                className={`p-5 rounded-xl border space-y-3 transition ${
                  al.status === "Active"
                    ? isCrit
                      ? "bg-rose-950/20 border-rose-500/40"
                      : isMaj
                      ? "bg-amber-950/20 border-amber-500/40"
                      : "bg-slate-900 border-slate-800"
                    : "bg-slate-950/60 border-slate-800/80 opacity-80"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-white">{al.id}</span>
                    <span className="text-slate-500">•</span>
                    <span className="font-mono text-xs text-teal-300">{al.batchId}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        isCrit
                          ? "bg-rose-500 text-white"
                          : isMaj
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {al.severity} SEVERITY
                    </span>
                    <span className="text-xs text-slate-400 font-mono">({al.type})</span>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {new Date(al.timestamp).toLocaleTimeString()}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        al.status === "Active"
                          ? "bg-amber-500/20 text-amber-300"
                          : al.status === "Escalated to Deviation"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      {al.status}
                    </span>
                  </div>
                </div>

                {/* Alarm Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="text-slate-400">Parameter &amp; Boundary Cross:</div>
                    <div className="font-bold text-white font-mono">{al.parameter}</div>
                    <div className="text-[11px] font-mono text-amber-300">
                      Observed: {al.currentValue} (Target: {al.targetValue})
                    </div>
                    <div className="text-[10px] text-slate-500">{al.boundary}</div>
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <div className="text-slate-400">Detection Context &amp; Recommendation:</div>
                    <p className="text-slate-200 text-xs leading-relaxed">{al.message}</p>
                    <div className="p-2 rounded bg-slate-950/70 border border-slate-800 text-[11px] text-teal-300">
                      <strong>Recommended QA Action:</strong> {al.recommendation}
                    </div>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/60">
                  {al.status === "Active" && (
                    <>
                      <button
                        onClick={() => onAcknowledgeAlert(al.id)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-medium transition"
                      >
                        Acknowledge Alert
                      </button>
                      <button
                        onClick={() => {
                          onEscalateAlert(al.id);
                          onNavigate("deviation_investigation");
                        }}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-xs font-bold transition flex items-center gap-1"
                      >
                        <FileSearch className="w-3.5 h-3.5" />
                        <span>Escalate to Deviation</span>
                      </button>
                    </>
                  )}
                  {al.status === "Escalated to Deviation" && (
                    <button
                      onClick={() => onNavigate("deviation_investigation")}
                      className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
                    >
                      <span>View Deviation File</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
