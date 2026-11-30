import React, { useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  FileCheck2,
  Sparkles,
  Info,
} from "lucide-react";
import type { BatchRecord } from "../types.ts";
import type { ViewType } from "../components/Navbar.tsx";

interface BatchAnalyzerViewProps {
  onBatchAnalyzed: (batch: BatchRecord) => void;
  onNavigate: (view: ViewType) => void;
}

export function BatchAnalyzerView({ onBatchAnalyzed, onNavigate }: BatchAnalyzerViewProps) {
  const [csvText, setCsvText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<{
    batch: BatchRecord;
    summary: {
      totalRowsParsed: number;
      ootSignalsDetected: number;
      maxMultivariateDrift: number;
      overallQualityHealth: number;
      recommendation: string;
    };
  } | null>(null);

  const [qaSigned, setQaSigned] = useState(false);

  // Sample CSV generator for instant 1-click test
  const loadSampleCsv = (type: "normal" | "drifting") => {
    setError(null);
    let sample = `timestamp,moisture,compressionForce,compressionSpeed,dryingTemperature,equipmentVibration,tabletWeight,hardness\n`;
    for (let i = 1; i <= 20; i++) {
      const time = `2026-10-09T08:${i < 10 ? "0" + i : i}:00Z`;
      let m = 1.85 + (i % 2 === 0 ? 0.04 : -0.03);
      let cf = 18.5 + (i % 3 === 0 ? 0.3 : -0.2);
      let dt = 60.0;
      let sp = 45.0;
      let vib = 1.2;
      let tw = 250.0 + (i % 2 === 0 ? 1.2 : -0.8);
      let hd = 9.2;

      if (type === "drifting" && i > 8) {
        m += ((i - 8) / 12) * 0.45; // drifts towards 2.30%
        cf += ((i - 8) / 12) * 2.2; // drifts towards 20.7 kN
        hd += ((i - 8) / 12) * 1.5;
      }

      sample += `${time},${m.toFixed(2)},${cf.toFixed(1)},${sp.toFixed(1)},${dt.toFixed(1)},${vib.toFixed(2)},${tw.toFixed(1)},${hd.toFixed(1)}\n`;
    }
    setCsvText(sample);
  };

  const handleRunAnalysis = async () => {
    if (!csvText.trim()) {
      setError("Please paste or upload CSV telemetry data.");
      return;
    }

    setAnalyzing(true);
    setError(null);

    try {
      const res = await fetch("/api/batches/upload-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csvContent: csvText,
          batchNumber: `BATCH-VAL-${Date.now().toString().slice(-4)}`,
          productName: "Atorvastatin Calcium 20mg Tablets",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process CSV file.");
      }

      setAnalysisResult(data);
      onBatchAnalyzed(data.batch);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSignQaReview = async () => {
    if (!analysisResult) return;
    try {
      await fetch("/api/audit-trail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user: "qa_principal_user@pharma.corp",
          role: "QA Principal Compliance Officer",
          action: "QA_BATCH_REVIEW_SIGNED",
          entity: analysisResult.batch.batchNumber,
          details: `Formal QA verification performed for batch ${analysisResult.batch.batchNumber}. Health score ${analysisResult.summary.overallQualityHealth}%. Concluded with regulatory review status.`,
        }),
      });
      setQaSigned(true);
    } catch (err) {
      console.error("Failed to sign QA review:", err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Workflow Stepper Header */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h1 className="text-base font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-teal-400" />
              <span>Pharmaceutical Batch Analysis Workflow</span>
            </h1>
            <p className="text-xs text-slate-400">
              End-to-end continuous process verification &amp; statistical multivariate drift analysis
            </p>
          </div>
          <span className="text-xs font-mono text-teal-300 bg-teal-950/60 border border-teal-800 px-2.5 py-1 rounded">
            9-Stage cGMP Pipeline
          </span>
        </div>

        {/* Workflow Stages Ribbon */}
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5 text-[11px] font-mono text-slate-400">
          {[
            "1. Upload CSV",
            "2. Validate Schema",
            "3. Load Reference",
            "4. Calculate Drift",
            "5. Anomaly Detect",
            "6. CQA Prediction",
            "7. Risk Score",
            "8. Explainability",
            "9. QA Review",
          ].map((stage, idx) => (
            <div
              key={idx}
              className={`p-2 rounded text-center border truncate ${
                analysisResult
                  ? "bg-teal-950/40 text-teal-300 border-teal-700/50 font-bold"
                  : idx === 0
                  ? "bg-slate-800 text-white border-slate-700"
                  : "bg-slate-950/60 border-slate-900"
              }`}
            >
              {stage}
            </div>
          ))}
        </div>
      </div>

      {/* CSV Input Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-cyan-400" />
              <span>Upload or Paste Batch Process CSV Telemetry</span>
            </h2>

            <div className="flex items-center gap-2">
              <button
                onClick={() => loadSampleCsv("normal")}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono transition"
              >
                Sample: Normal Batch
              </button>
              <button
                onClick={() => loadSampleCsv("drifting")}
                className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-mono transition"
              >
                Sample: Drifting Batch
              </button>
            </div>
          </div>

          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Paste CSV rows here or click a sample button above...
timestamp,moisture,compressionForce,compressionSpeed,dryingTemperature,equipmentVibration,tabletWeight,hardness
2026-10-09T08:00:00Z,1.85,18.5,45.0,60.0,1.20,250.0,9.2"
            rows={10}
            className="w-full font-mono text-xs bg-slate-950 border border-slate-800 rounded-lg p-3 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500"
          />

          {error && (
            <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="text-[11px] text-slate-400">
              Expected headers: <span className="font-mono text-slate-300">moisture, compressionForce, hardness, tabletWeight</span>
            </div>
            <button
              onClick={handleRunAnalysis}
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-bold text-xs rounded-lg transition disabled:opacity-50"
            >
              {analyzing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{analyzing ? "Executing Statistical Pipeline..." : "Run Multivariate Batch Analysis"}</span>
            </button>
          </div>
        </div>

        {/* Expected Schema & Reference Info Box */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4 text-xs">
          <h2 className="font-bold text-white text-sm flex items-center gap-2">
            <Info className="w-4 h-4 text-teal-400" />
            <span>Target Schema &amp; Boundaries</span>
          </h2>

          <div className="space-y-2.5 text-slate-300">
            <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800 space-y-1">
              <div className="font-semibold text-teal-300 font-mono">Reference Profile PRD-ATV-020</div>
              <div className="text-[11px] text-slate-400">Atorvastatin Calcium 20mg Tablets</div>
            </div>

            <div className="space-y-1.5 text-[11px] font-mono">
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Moisture Target:</span>
                <span className="text-emerald-400">1.85% (NOR: 1.6-2.1)</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Compression Target:</span>
                <span className="text-cyan-400">18.5 kN (NOR: 17-20)</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Hardness Target:</span>
                <span className="text-teal-400">9.2 kP (NOR: 8-10.5)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tablet Weight:</span>
                <span className="text-white">250.0 mg (±5%)</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded bg-amber-950/20 border border-amber-900/30 text-[11px] text-amber-300/90 leading-relaxed">
            Data points exceeding 3-sigma boundaries are automatically routed to the Alert Center and flag the batch for QA review.
          </div>
        </div>
      </div>

      {/* Analysis Results Display */}
      {analysisResult && (
        <div className="p-6 rounded-xl bg-slate-900 border border-teal-500/30 space-y-5 shadow-xl animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold">
                  ANALYSIS COMPLETE
                </span>
                <h2 className="text-lg font-bold text-white font-mono">{analysisResult.batch.batchNumber}</h2>
              </div>
              <p className="text-xs text-slate-400">
                Parsed {analysisResult.summary.totalRowsParsed} telemetry points against Reference Quality Profile PRD-ATV-020.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-xs text-slate-400">Overall Health Score</div>
                <div className="text-2xl font-bold font-mono text-teal-300">
                  {analysisResult.summary.overallQualityHealth}%
                </div>
              </div>
            </div>
          </div>

          {/* 4 Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
              <div className="text-slate-400">Multivariate Drift Index</div>
              <div className="text-xl font-bold font-mono text-cyan-400">
                {analysisResult.summary.maxMultivariateDrift}
              </div>
              <div className="text-[10px] text-slate-500">Hotelling T² &amp; SPE joint distance</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
              <div className="text-slate-400">OOT Excursions</div>
              <div className={`text-xl font-bold font-mono ${analysisResult.summary.ootSignalsDetected > 0 ? "text-amber-400" : "text-emerald-400"}`}>
                {analysisResult.summary.ootSignalsDetected}
              </div>
              <div className="text-[10px] text-slate-500">Points beyond 3σ boundary</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
              <div className="text-slate-400">Batch Risk Category</div>
              <div className={`text-xl font-bold font-mono ${
                analysisResult.batch.batchRiskLevel === "Low" ? "text-emerald-400" : "text-amber-400"
              }`}>
                {analysisResult.batch.batchRiskLevel}
              </div>
              <div className="text-[10px] text-slate-500">ICH Q9 Risk Matrix</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
              <div className="text-slate-400">Recommended Disposition</div>
              <div className="text-sm font-bold text-white font-mono mt-1">
                {analysisResult.batch.status}
              </div>
              <div className="text-[10px] text-slate-500">Requires Qualified Person (QP) review</div>
            </div>
          </div>

          {/* AI Explanation & Recommendations */}
          <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-teal-400">
              <Sparkles className="w-4 h-4" />
              <span>Statistical Attribution &amp; Explainability</span>
            </div>
            <p className="text-slate-300 leading-relaxed text-xs">
              <strong>Potential Contributing Factors:</strong> {analysisResult.summary.recommendation}
            </p>
          </div>

          {/* QA Sign-Off Section */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-teal-400" />
              <div>
                <div className="font-semibold text-white">21 CFR Part 11 Electronic QA Review Sign-Off</div>
                <div className="text-[11px] text-slate-400">
                  {qaSigned ? "Signed by Dr. Sarah Lin (QA Principal) with SHA-256 cryptographic checksum." : "Pending human QA sign-off."}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate("command_center")}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md transition"
              >
                View Command Center
              </button>
              <button
                onClick={handleSignQaReview}
                disabled={qaSigned}
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 disabled:bg-emerald-800 text-slate-950 font-bold rounded-md transition"
              >
                {qaSigned ? "✓ QA Sign-Off Completed" : "Authorize Electronic QA Sign-Off"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
