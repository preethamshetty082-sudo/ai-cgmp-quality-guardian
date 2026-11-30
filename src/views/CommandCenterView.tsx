import React from "react";
import {
  Activity,
  AlertTriangle,
  ShieldCheck,
  TrendingUp,
  BellRing,
  Microscope,
  FileSearch,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Flame,
  Radio,
  Sliders,
} from "lucide-react";
import type { BatchRecord, AlertItem } from "../types.ts";
import type { ViewType } from "../components/Navbar.tsx";

interface CommandCenterViewProps {
  batch: BatchRecord;
  alerts: AlertItem[];
  onNavigate: (view: ViewType) => void;
  onSelectScenario: (scenario: "normal" | "drifting" | "high_risk" | "tablet_anomaly") => void;
  activeScenario: string;
}

export function CommandCenterView({
  batch,
  alerts,
  onNavigate,
  onSelectScenario,
  activeScenario,
}: CommandCenterViewProps) {
  const points = batch.processPoints || [];
  const activeAlerts = alerts.filter((a) => a.batchId === batch.batchNumber && a.status === "Active");
  const ootSignals = points.filter((p) => p.isOot).length;
  const driftSignals = points.filter((p) => p.driftWarning).length;

  // Determine health color
  const healthColor =
    batch.overallHealthScore >= 90
      ? "text-emerald-400 border-emerald-500/30 bg-emerald-950/20"
      : batch.overallHealthScore >= 70
      ? "text-amber-400 border-amber-500/30 bg-amber-950/20"
      : "text-rose-400 border-rose-500/30 bg-rose-950/20";

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header Card: Current Batch & Scenario Selector */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30">
              ACTIVE BATCH
            </span>
            <h1 className="text-xl font-bold text-white font-mono">{batch.batchNumber}</h1>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                batch.status === "Completed"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  : batch.status === "Quarantined"
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                  : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              }`}
            >
              {batch.status}
            </span>
          </div>
          <p className="text-xs text-slate-300">
            {batch.productName} • Formulation: <span className="font-mono text-slate-400">{batch.formulationId}</span> • 150,000 units
          </p>
        </div>

        {/* Quick Scenario Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-slate-400 font-medium">Scenario:</span>
          {(["normal", "drifting", "high_risk", "tablet_anomaly"] as const).map((sc) => (
            <button
              key={sc}
              onClick={() => onSelectScenario(sc)}
              className={`px-2.5 py-1 rounded text-xs font-mono transition ${
                activeScenario === sc
                  ? "bg-teal-500 text-slate-950 font-bold shadow"
                  : "bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700"
              }`}
            >
              {sc === "normal" ? "1: Normal" : sc === "drifting" ? "2: Drifting" : sc === "high_risk" ? "3: High-Risk" : "4: Tablet Anomaly"}
            </button>
          ))}
        </div>
      </div>

      {/* 8 Primary Dashboard Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {/* Metric 1: Overall Quality Health */}
        <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${healthColor}`}>
          <div className="text-[11px] font-semibold text-slate-400">Quality Health</div>
          <div className="text-2xl font-bold font-mono my-1">{batch.overallHealthScore}%</div>
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <Activity className="w-3 h-3" />
            <span>Target: &gt;95%</span>
          </div>
        </div>

        {/* Metric 2: Batch Risk Level */}
        <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-slate-400">Batch Risk</div>
          <div className={`text-xl font-bold font-mono my-1 ${
            batch.batchRiskLevel === "Low" ? "text-emerald-400" : batch.batchRiskLevel === "Medium" ? "text-amber-400" : "text-rose-400"
          }`}>
            {batch.batchRiskLevel}
          </div>
          <div className="text-[10px] text-slate-400">ICH Q9 Categorization</div>
        </div>

        {/* Metric 3: Process Drift Index */}
        <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-slate-400">Process Drift</div>
          <div className={`text-xl font-bold font-mono my-1 ${batch.processDriftIndex > 30 ? "text-amber-400" : "text-slate-200"}`}>
            {batch.processDriftIndex}
          </div>
          <div className="text-[10px] text-slate-400">Multivariate T² / SPE</div>
        </div>

        {/* Metric 4: Active Alerts */}
        <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
          activeAlerts.length > 0 ? "border-amber-500/40 bg-amber-950/20 text-amber-300" : "border-slate-800 bg-slate-900 text-slate-300"
        }`}>
          <div className="text-[11px] font-semibold text-slate-400">Active Alerts</div>
          <div className="text-2xl font-bold font-mono my-1">{activeAlerts.length}</div>
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <BellRing className="w-3 h-3" />
            <span>OOT / Spec</span>
          </div>
        </div>

        {/* Metric 5: OOT Signals */}
        <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-slate-400">OOT Signals</div>
          <div className={`text-2xl font-bold font-mono my-1 ${ootSignals > 0 ? "text-amber-400" : "text-slate-200"}`}>
            {ootSignals}
          </div>
          <div className="text-[10px] text-slate-400">3-sigma boundary</div>
        </div>

        {/* Metric 6: Predicted Deviations */}
        <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-slate-400">Predicted Deviations</div>
          <div className={`text-2xl font-bold font-mono my-1 ${batch.activeAlertCount > 0 ? "text-rose-400" : "text-emerald-400"}`}>
            {batch.activeAlertCount > 0 ? batch.activeAlertCount : 0}
          </div>
          <div className="text-[10px] text-slate-400">Dissolution / Hardness</div>
        </div>

        {/* Metric 7: Tablets Monitored */}
        <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-slate-400">Tablets Monitored</div>
          <div className="text-2xl font-bold font-mono my-1 text-slate-200">{batch.tabletsMonitored}</div>
          <div className="text-[10px] text-slate-400">In-Line PAT Sampled</div>
        </div>

        {/* Metric 8: Anomalous Tablets */}
        <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
          batch.anomalousTabletsCount > 0 ? "border-cyan-500/40 bg-cyan-950/20 text-cyan-300" : "border-slate-800 bg-slate-900 text-slate-300"
        }`}>
          <div className="text-[11px] font-semibold text-slate-400">Anomalous Tablets</div>
          <div className="text-2xl font-bold font-mono my-1">{batch.anomalousTabletsCount}</div>
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <Microscope className="w-3 h-3" />
            <span>PAT NIR Outliers</span>
          </div>
        </div>
      </div>

      {/* Early Warning & Risk Callout Banner */}
      <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
        batch.batchRiskLevel === "Critical"
          ? "bg-rose-950/30 border-rose-500/40 text-rose-200"
          : batch.batchRiskLevel === "Medium"
          ? "bg-amber-950/30 border-amber-500/40 text-amber-200"
          : "bg-emerald-950/20 border-emerald-500/30 text-emerald-200"
      }`}>
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-xs sm:text-sm">
              CQA Impact Assessment: {batch.predictedCqaRisk}
            </div>
            <p className="text-[11px] opacity-90 mt-0.5">
              {batch.description}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigate("deviation_investigation")}
            className="px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 rounded-md text-xs font-semibold text-white transition flex items-center gap-1"
          >
            <FileSearch className="w-3.5 h-3.5" />
            <span>Open Investigation</span>
          </button>
          <button
            onClick={() => onNavigate("tablet_inspector")}
            className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 rounded-md text-xs font-semibold text-slate-950 transition flex items-center gap-1"
          >
            <Microscope className="w-3.5 h-3.5" />
            <span>Inspect Tablets</span>
          </button>
        </div>
      </div>

      {/* Real-time Trend Charts against Reference Bands */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Granulation Moisture vs Reference Bands */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-sm text-white flex items-center gap-2">
                <span>Granulation Moisture (% LOD)</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-teal-300">
                  Target: 1.85%
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Normal Operating Range (NOR): 1.60% - 2.10% | Alert OOT Max: 2.30%
              </p>
            </div>
            <span className="text-xs font-mono text-slate-300 font-semibold">
              Current: {points[points.length - 1]?.moisture ?? 1.85}%
            </span>
          </div>

          {/* SVG Multi-band Chart */}
          <div className="h-44 w-full bg-slate-950/70 rounded-lg p-2 relative flex flex-col justify-end border border-slate-800/80">
            {/* Background reference bands */}
            <div className="absolute inset-x-2 top-3 bottom-3 flex flex-col justify-between pointer-events-none opacity-20">
              <div className="border-b border-rose-500 w-full" title="Spec Max 2.60%" />
              <div className="border-b border-amber-400 border-dashed w-full" title="OOT Max 2.30%" />
              <div className="border-b border-emerald-400 w-full" title="Target 1.85%" />
              <div className="border-b border-amber-400 border-dashed w-full" title="OOT Min 1.45%" />
            </div>

            {/* Render trend line points */}
            <svg className="w-full h-full overflow-visible" viewBox="0 0 500 120" preserveAspectRatio="none">
              {/* Target line */}
              <line x1="0" y1="60" x2="500" y2="60" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              {/* OOT Max threshold line */}
              <line x1="0" y1="28" x2="500" y2="28" stroke="#f59e0b" strokeWidth="1" strokeDasharray="2 2" opacity="0.8" />

              {/* Data polyline */}
              {points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#14b8a6"
                  strokeWidth="2.5"
                  points={points
                    .map((p, idx) => {
                      const x = (idx / (points.length - 1)) * 500;
                      // map 1.40% to y=110, 2.40% to y=10
                      const y = 110 - ((p.moisture - 1.40) / 1.0) * 100;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />
              )}

              {/* Individual point dots with color by OOT */}
              {points.map((p, idx) => {
                const x = (idx / (points.length - 1)) * 500;
                const y = 110 - ((p.moisture - 1.40) / 1.0) * 100;
                return (
                  <circle
                    key={idx}
                    cx={x}
                    cy={y}
                    r={p.isOot ? 4 : 2.5}
                    fill={p.isOot ? "#f43f5e" : p.driftWarning ? "#f59e0b" : "#14b8a6"}
                  />
                );
              })}
            </svg>

            <div className="flex justify-between text-[10px] font-mono text-slate-500 pt-1">
              <span>Step 1 (Start)</span>
              <span className="text-emerald-400">Target Line: 1.85%</span>
              <span>Step 25 (Latest)</span>
            </div>
          </div>
        </div>

        {/* Chart 2: Main Compression Force vs Reference Bands */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-sm text-white flex items-center gap-2">
                <span>Compression Force (kN)</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-teal-300">
                  Target: 18.5 kN
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                NOR: 17.0 - 20.0 kN | OOT Min: 16.2 kN | Spec Min: 15.0 kN
              </p>
            </div>
            <span className="text-xs font-mono text-slate-300 font-semibold">
              Current: {points[points.length - 1]?.compressionForce ?? 18.5} kN
            </span>
          </div>

          <div className="h-44 w-full bg-slate-950/70 rounded-lg p-2 relative flex flex-col justify-end border border-slate-800/80">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 500 120" preserveAspectRatio="none">
              <line x1="0" y1="60" x2="500" y2="60" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              <line x1="0" y1="95" x2="500" y2="95" stroke="#f43f5e" strokeWidth="1" strokeDasharray="2 2" opacity="0.8" />

              {points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="2.5"
                  points={points
                    .map((p, idx) => {
                      const x = (idx / (points.length - 1)) * 500;
                      // map 14 kN to y=110, 22 kN to y=10
                      const y = 110 - ((p.compressionForce - 14.0) / 8.0) * 100;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />
              )}

              {points.map((p, idx) => {
                const x = (idx / (points.length - 1)) * 500;
                const y = 110 - ((p.compressionForce - 14.0) / 8.0) * 100;
                return (
                  <circle
                    key={idx}
                    cx={x}
                    cy={y}
                    r={p.compressionForce < 16.0 ? 4 : 2.5}
                    fill={p.compressionForce < 16.0 ? "#f43f5e" : "#06b6d4"}
                  />
                );
              })}
            </svg>

            <div className="flex justify-between text-[10px] font-mono text-slate-500 pt-1">
              <span>Step 1 (Start)</span>
              <span className="text-cyan-400">Target Line: 18.5 kN</span>
              <span>Step 25 (Latest)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Lower Grid: Multivariate Drift Sentinel & Active Alarms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hotelling's T2 & SPE Drift Gauge Card */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-400" />
              <span>Multivariate Drift Sentinel</span>
            </h2>
            <span className="text-[10px] font-mono text-slate-400">Hotelling T² &amp; SPE</span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-slate-400">Hotelling’s T² (Threshold: 2.50)</span>
                <span className={`font-bold ${points[points.length - 1]?.hotellingT2 > 2.5 ? "text-amber-400" : "text-emerald-400"}`}>
                  {points[points.length - 1]?.hotellingT2 ?? 0.8}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${points[points.length - 1]?.hotellingT2 > 2.5 ? "bg-amber-400" : "bg-emerald-400"}`}
                  style={{ width: `${Math.min(100, ((points[points.length - 1]?.hotellingT2 ?? 0.8) / 4) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-slate-400">SPE Residual Q (Threshold: 0.80)</span>
                <span className={`font-bold ${points[points.length - 1]?.speQ > 0.8 ? "text-rose-400" : "text-cyan-400"}`}>
                  {points[points.length - 1]?.speQ ?? 0.22}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${points[points.length - 1]?.speQ > 0.8 ? "bg-rose-400" : "bg-cyan-400"}`}
                  style={{ width: `${Math.min(100, ((points[points.length - 1]?.speQ ?? 0.22) / 1.5) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-slate-800">
            PCA covariance model computes joint distribution distance across 8 physical parameters. Detects subtle multi-parameter coupling not visible on univariate charts.
          </p>
        </div>

        {/* Active Alerts List */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-white flex items-center gap-2">
              <BellRing className="w-4 h-4 text-amber-400" />
              <span>Active Alerts &amp; OOT Notifications ({activeAlerts.length})</span>
            </h2>
            <button
              onClick={() => onNavigate("alert_center")}
              className="text-xs text-teal-400 hover:text-teal-300 font-medium flex items-center gap-1"
            >
              <span>View All Alerts</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeAlerts.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-slate-950/40 rounded-lg border border-slate-800/80">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
              <span>No active alerts. All parameters conforming within reference boundaries.</span>
            </div>
          ) : (
            <div className="space-y-2">
              {activeAlerts.map((al) => (
                <div
                  key={al.id}
                  className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono">
                      <span className="font-bold text-slate-200">{al.parameter}</span>
                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                        al.severity === "Critical" ? "bg-rose-500/20 text-rose-300" : "bg-amber-500/20 text-amber-300"
                      }`}>
                        {al.severity}
                      </span>
                      <span className="text-slate-400 text-[11px]">{al.type}</span>
                    </div>
                    <p className="text-slate-300 text-[11px]">{al.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onNavigate("deviation_investigation")}
                      className="px-2.5 py-1 bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 border border-teal-500/30 rounded text-xs transition"
                    >
                      Investigate
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
