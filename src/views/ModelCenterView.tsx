import React, { useState } from "react";
import {
  Cpu,
  ShieldCheck,
  Activity,
  Layers,
  Sparkles,
  Zap,
  CheckCircle2,
  FileCheck2,
} from "lucide-react";

export function ModelCenterView() {
  const models = [
    {
      id: "MOD-IF-24",
      name: "Isolation Forest Anomaly Classifier",
      version: "v2.4.1",
      type: "Unsupervised Multivariate Outlier Detection",
      status: "Validated (IQ/OQ/PQ Certified)",
      trainingData: "125,000 synthetic tablets across 45 validated commercial batches",
      algorithm: "Ensemble of 150 Isolation Trees with randomized dimension splits",
      metrics: {
        "ROC-AUC": "0.988",
        "F1-Score": "0.962",
        "False Positive Rate": "0.02%",
        "Inference Latency": "2.4 ms",
      },
      cppFeatures: ["Compression Force", "Ejection Force", "Moisture LOD", "Hardness", "Tablet Thickness"],
      regulatory: "ICH Q8(R2) Multivariate Design Space Boundary Verification",
    },
    {
      id: "MOD-PLS-18",
      name: "Chemometric PLS In-Line PAT Model",
      version: "v1.8.0",
      type: "Partial Least Squares (PLS) Spectral Regression",
      status: "Validated (USP <1119> / Ph. Eur. 2.2.40)",
      trainingData: "8,500 NIR reflectance spectra calibrated against reference HPLC assays",
      algorithm: "7 Latent Variables with Standard Normal Variate (SNV) Preprocessing",
      metrics: {
        "RMSEP": "0.62% API",
        "R-Squared (R²)": "0.978",
        "Bias": "-0.04%",
        "Inference Latency": "1.1 ms",
      },
      cppFeatures: ["1150 nm Moisture", "1450 nm Polymorph", "1680 nm Carbonyl API", "2100 nm MCC Baseline"],
      regulatory: "FDA Guidance for Industry: PAT — A Framework for Innovative Development",
    },
    {
      id: "MOD-CUSUM-31",
      name: "EWMA / CUSUM Sequential Drift Sentinel",
      version: "v3.1.0",
      type: "Sequential Statistical Process Control (SPC)",
      status: "Active Monitoring (Validated)",
      trainingData: "Continuous sliding window of 30 process timesteps",
      algorithm: "Exponentially Weighted Moving Average (λ = 0.20, L = 3.0σ)",
      metrics: {
        "Average Run Length": "420 steps",
        "False Alarm Rate": "0.04%",
        "Drift Sensitivity": "0.5σ shift",
        "Inference Latency": "0.4 ms",
      },
      cppFeatures: ["Hotelling T²", "SPE (Q-Residual)", "Exhaust Air Dewpoint", "Main Turret Force"],
      regulatory: "FDA Process Validation: Stage 3 Continued Process Verification (CPV)",
    },
    {
      id: "MOD-SHAP-09",
      name: "TreeSHAP Local Explainability Engine",
      version: "v0.9.4",
      type: "Additive Feature Attribution",
      status: "Active (Audit Trail Logged)",
      trainingData: "Exact Shapley value polynomial decomposition",
      algorithm: "Tree-based recursive path traversal for exact local attribution",
      metrics: {
        "Efficiency": "1.000",
        "Symmetry": "1.000",
        "Additivity": "1.000",
        "Inference Latency": "3.8 ms",
      },
      cppFeatures: ["All active CPPs and tablet mechanical attributes"],
      regulatory: "GAMP 5 Category 5 CSV & Explainable Artificial Intelligence (XAI)",
    },
  ];

  const [selectedModel, setSelectedModel] = useState(models[0]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold border border-teal-500/30">
              GAMP 5 CATEGORY 5
            </span>
            <h1 className="text-base font-bold text-white font-mono">
              Model Center &amp; Statistical Machine Learning Governance
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Validated numerical algorithms for process drift, chemometrics, and SHAP explainability.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>IQ / OQ / PQ Validated</span>
          </span>
        </div>
      </div>

      {/* Model Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {models.map((m) => {
          const isSelected = selectedModel.id === m.id;
          return (
            <div
              key={m.id}
              onClick={() => setSelectedModel(m)}
              className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between space-y-3 ${
                isSelected
                  ? "bg-teal-500/10 border-teal-500/50 text-white shadow-lg"
                  : "bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300"
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-teal-400 font-bold">{m.version}</span>
                  <span className="text-emerald-400 font-medium">Certified</span>
                </div>
                <h2 className="font-bold text-sm text-white mt-1">{m.name}</h2>
                <div className="text-[11px] text-slate-400 mt-0.5">{m.type}</div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>{m.id}</span>
                <span className="text-teal-400 font-sans">Inspect &rarr;</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Selected Model Dossier */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-white">{selectedModel.name}</span>
              <span className="text-xs font-mono text-teal-300 bg-teal-950 px-2 py-0.5 rounded border border-teal-800">
                {selectedModel.id}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">{selectedModel.type}</div>
          </div>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-800 px-3 py-1 rounded">
            {selectedModel.status}
          </span>
        </div>

        {/* Validation Metrics Grid */}
        <div>
          <div className="text-xs font-bold uppercase tracking-wider font-mono text-slate-400 mb-2">
            Model Validation &amp; Verification Performance Metrics
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(selectedModel.metrics).map(([k, v]) => (
              <div key={k} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                <div className="text-slate-400 text-[11px]">{k}</div>
                <div className="text-lg font-bold font-mono text-teal-300 mt-0.5">{v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Training & Features Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="font-semibold text-white">Algorithm &amp; Training Dataset:</div>
            <p className="text-slate-300 leading-relaxed text-[11px]">{selectedModel.algorithm}</p>
            <div className="text-[10px] text-slate-500 font-mono pt-1">
              Data: {selectedModel.trainingData}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="font-semibold text-white">Input Feature Dimensionality:</div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {selectedModel.cppFeatures.map((f, i) => (
                <span key={i} className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-cyan-300 font-mono text-[10px]">
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Regulatory Basis Strip */}
        <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs flex items-center gap-2.5">
          <FileCheck2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="text-slate-300">
            <strong>Regulatory Standard:</strong> {selectedModel.regulatory}
          </div>
        </div>
      </div>
    </div>
  );
}
