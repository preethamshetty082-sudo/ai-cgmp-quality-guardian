import React, { useState } from "react";
import {
  Microscope,
  Layers,
  AlertTriangle,
  CheckCircle2,
  X,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Filter,
} from "lucide-react";
import type { TabletData, BatchRecord } from "../types.ts";

interface TabletInspectorViewProps {
  batch: BatchRecord;
  selectedTabletInit?: TabletData | null;
}

export function TabletInspectorView({ batch, selectedTabletInit }: TabletInspectorViewProps) {
  const tablets = batch.tabletSamples || [];
  const [selectedTablet, setSelectedTablet] = useState<TabletData | null>(
    selectedTabletInit || (tablets.find((t) => t.isAnomalous) || tablets[0] || null)
  );
  const [filterAnomalousOnly, setFilterAnomalousOnly] = useState(false);
  const [qaFlagged, setQaFlagged] = useState<Record<number, boolean>>({});

  const displayedTablets = filterAnomalousOnly ? tablets.filter((t) => t.isAnomalous) : tablets;
  const anomalousCount = tablets.filter((t) => t.isAnomalous).length;

  const handleFlagTablet = async (tabletId: number) => {
    setQaFlagged((prev) => ({ ...prev, [tabletId]: true }));
    try {
      await fetch("/api/audit-trail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user: "qa_analyst@pharma.corp",
          role: "PAT In-Line Specialist",
          action: "TABLET_QUARANTINE_FLAGGED",
          entity: `Tablet #${tabletId} (${batch.batchNumber})`,
          details: `Manual QA quarantine flag applied to tablet #${tabletId}. Initiated punch tooling station verification for corresponding punch index.`,
        }),
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30">
              TABLET-LEVEL ANALYTICS
            </span>
            <h1 className="text-base font-bold text-white font-mono">
              Batch {batch.batchNumber} Tablet Population ({tablets.length} Sampled)
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Continuous mechanical load sensing &amp; in-line synthetic PAT NIR chemometrics (USP &lt;1119&gt;).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setFilterAnomalousOnly(!filterAnomalousOnly)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition ${
              filterAnomalousOnly
                ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Show Anomalies Only ({anomalousCount})</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Layout: Population List & Tablet Detailed Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Tablet Table (7 cols) */}
        <div className="lg:col-span-7 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Microscope className="w-4 h-4 text-teal-400" />
              <span>Tablet Population Telemetry</span>
            </h2>
            <span className="text-[11px] font-mono text-slate-400">
              Showing {displayedTablets.length} tablets
            </span>
          </div>

          <div className="overflow-x-auto max-h-[600px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-left text-xs border-collapse font-mono text-[11px]">
              <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 px-2 font-medium">Tablet #</th>
                  <th className="py-2 px-2 font-medium">Weight (mg)</th>
                  <th className="py-2 px-2 font-medium">Force (kN)</th>
                  <th className="py-2 px-2 font-medium">Hardness (kP)</th>
                  <th className="py-2 px-2 font-medium">Eject (N)</th>
                  <th className="py-2 px-2 font-medium">NIR API %</th>
                  <th className="py-2 px-2 font-medium">Outlier Score</th>
                  <th className="py-2 px-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {displayedTablets.map((tab) => {
                  const isSelected = selectedTablet?.tabletId === tab.tabletId;
                  const isAnom = tab.isAnomalous;
                  return (
                    <tr
                      key={tab.tabletId}
                      onClick={() => setSelectedTablet(tab)}
                      className={`hover:bg-slate-800/60 cursor-pointer transition ${
                        isSelected
                          ? "bg-teal-500/15 text-white font-bold"
                          : isAnom
                          ? "bg-rose-950/20 text-rose-300"
                          : "text-slate-300"
                      }`}
                    >
                      <td className="py-2 px-2 font-bold text-white">#{tab.tabletId}</td>
                      <td className="py-2 px-2">{tab.tabletWeight}</td>
                      <td className="py-2 px-2">{tab.compressionForce}</td>
                      <td className="py-2 px-2">{tab.hardness}</td>
                      <td className="py-2 px-2">{tab.ejectionForce}</td>
                      <td className={`py-2 px-2 font-bold ${tab.predictedApiContent < 95.0 ? "text-rose-400" : "text-cyan-300"}`}>
                        {tab.predictedApiContent}%
                      </td>
                      <td className="py-2 px-2">{tab.anomalyScore}</td>
                      <td className="py-2 px-2">
                        {isAnom ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            Anomaly
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-300">
                            Normal
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Detailed Tablet Inspector (5 cols) */}
        <div className="lg:col-span-5 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          {selectedTablet ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-white font-mono">
                      Tablet #{selectedTablet.tabletId} Detailed Inspection
                    </h3>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                        selectedTablet.isAnomalous
                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                          : "bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      {selectedTablet.isAnomalous ? "ANOMALOUS OUTLIER" : "WITHIN SPEC"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    Batch: {selectedTablet.batchId} • Sampled: {new Date(selectedTablet.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>

              {/* Anomaly Score Meter */}
              <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">Isolation Forest Anomaly Score:</span>
                  <span className={`text-base font-bold ${selectedTablet.anomalyScore > 0.6 ? "text-rose-400" : "text-emerald-400"}`}>
                    {selectedTablet.anomalyScore} / 1.00
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${selectedTablet.anomalyScore > 0.6 ? "bg-rose-400" : "bg-teal-400"}`}
                    style={{ width: `${selectedTablet.anomalyScore * 100}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500">
                  Threshold &gt; 0.60 indicates statistically significant departure from historical reference cluster.
                </div>
              </div>

              {/* Synthetic PAT NIR Absorption Spectrum Curve Comparison */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-cyan-400" />
                    <span>In-Line PAT NIR Absorption vs Reference Baseline</span>
                  </h4>
                  <span className="text-[10px] font-mono text-slate-400">Absorbance (AU)</span>
                </div>

                <div className="space-y-2 text-xs font-mono">
                  {[
                    { band: "1150 nm (Moisture)", actual: selectedTablet.patMeasurement.absorbance1150, ref: 0.285 },
                    { band: "1450 nm (Polymorph)", actual: selectedTablet.patMeasurement.absorbance1450, ref: 0.412 },
                    { band: "1680 nm (API Carbonyl)", actual: selectedTablet.patMeasurement.absorbance1680, ref: 0.845 },
                    { band: "2100 nm (Matrix Baseline)", actual: selectedTablet.patMeasurement.absorbance2100, ref: 0.520 },
                  ].map((b, idx) => {
                    const diff = Math.abs(b.actual - b.ref);
                    const isDeviant = diff > 0.05;
                    return (
                      <div key={idx} className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="text-slate-300 text-[11px] font-sans font-medium">{b.band}</div>
                          <div className="text-[10px] text-slate-500">Target: {b.ref} AU</div>
                        </div>
                        <div className="text-right">
                          <div className={`font-bold ${isDeviant ? "text-rose-400" : "text-emerald-400"}`}>
                            {b.actual} AU
                          </div>
                          <div className="text-[10px] text-slate-400">Δ {diff.toFixed(3)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800/80 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400 font-sans">PLS Chemometric Predicted API:</span>
                  <span className={`text-sm font-bold ${selectedTablet.predictedApiContent < 95.0 ? "text-rose-400" : "text-cyan-300"}`}>
                    {selectedTablet.predictedApiContent}% (Spec: 95-105%)
                  </span>
                </div>
              </div>

              {/* TreeSHAP Local Feature Contributions */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-teal-400" />
                    <span>TreeSHAP Anomaly Attribution</span>
                  </h4>
                  <span className="text-[10px] font-mono text-slate-400">Local Contribution</span>
                </div>

                <div className="space-y-2 text-xs">
                  {selectedTablet.shapContributions.map((sc, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-slate-300">{sc.feature}</span>
                        <span className={sc.shapValue > 0 ? "text-rose-400 font-bold" : "text-emerald-400"}>
                          {sc.shapValue > 0 ? `+${sc.shapValue}` : sc.shapValue}
                        </span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${sc.shapValue > 0 ? "bg-rose-400" : "bg-emerald-400"}`}
                          style={{ width: `${Math.min(100, Math.abs(sc.shapValue) * 80)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button: Flag for QA Review */}
              <div className="pt-2 flex items-center justify-between">
                <div className="text-[11px] text-slate-400">
                  Responsible AI: Potential contributing factors for review.
                </div>
                <button
                  onClick={() => handleFlagTablet(selectedTablet.tabletId)}
                  disabled={qaFlagged[selectedTablet.tabletId]}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-400 text-white font-bold text-xs rounded-lg transition"
                >
                  {qaFlagged[selectedTablet.tabletId] ? "✓ Flagged for QA Review" : "Flag for QA Quarantine"}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-500">
              Select a tablet from the list on the left to inspect its individual PAT NIR and mechanical sensor readings.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
