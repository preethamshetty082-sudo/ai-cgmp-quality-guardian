import React from "react";
import {
  ShieldAlert,
  Activity,
  Layers,
  Cpu,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Radio,
  FileSpreadsheet,
  Microscope,
  FileCheck2,
  Clock,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { ViewType } from "../components/Navbar.tsx";

interface LandingViewProps {
  onNavigate: (view: ViewType) => void;
  onSelectScenario: (scenario: "normal" | "drifting" | "high_risk" | "tablet_anomaly") => void;
  activeScenario: string;
}

export function LandingView({ onNavigate, onSelectScenario, activeScenario }: LandingViewProps) {
  const scenarios = [
    {
      id: "normal" as const,
      num: "01",
      title: "Controlled Reference Batch",
      batch: "BATCH-2026-N01",
      status: "In Specification",
      health: "98%",
      color: "border-emerald-500/30 bg-emerald-950/20 text-emerald-400",
      desc: "All critical parameters strictly adhere to Normal Operating Ranges (NOR). Baseline multivariate T² and SPE residuals minimal.",
    },
    {
      id: "drifting" as const,
      num: "02",
      title: "Gradually Drifting Batch",
      batch: "BATCH-2026-D02",
      status: "Early Warning Triggered",
      health: "76%",
      color: "border-amber-500/40 bg-amber-950/20 text-amber-400",
      desc: "FBD exhaust air humidity drift leads to gradual moisture creep (1.85% -> 2.28%). Compression force auto-compensates. EWMA triggers early warning before OOS.",
    },
    {
      id: "high_risk" as const,
      num: "03",
      title: "High-Risk Process Instability",
      batch: "BATCH-2026-H03",
      status: "Critical Hazard",
      health: "48%",
      color: "border-rose-500/40 bg-rose-950/20 text-rose-400",
      desc: "Tooling vibration spike coupled with severe compression drop. Tablets fail hardness spec (<6.5 kP) with severe predicted dissolution failure risk.",
    },
    {
      id: "tablet_anomaly" as const,
      num: "04",
      title: "Individual Anomalous Tablet",
      batch: "BATCH-2026-T04",
      status: "PAT Outlier Flagged",
      health: "88%",
      color: "border-cyan-500/40 bg-cyan-950/20 text-cyan-400",
      desc: "Batch-level averages appear within range, but in-line synthetic PAT NIR chemometrics detects discrete sub-potent tablets (#142 & #155) with internal voids.",
    },
  ];

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#08223a] to-[#051525] border border-sky-800/60 p-8 sm:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-4xl relative z-10 space-y-6">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Ai cGMP Quality control
          </h1>

          <p className="text-xl sm:text-2xl font-bold text-sky-300 tracking-wide font-mono uppercase">
            cGMP MATTERS : Ensuring Patient Safety
          </p>

          <p className="text-base sm:text-lg text-sky-100/90 leading-relaxed max-w-3xl font-medium">
            Transforming cGMP with Artificial Intelligence: Predictive Detection of Quality Deviations and Protection of Patient Safety
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => onNavigate("command_center")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold text-sm rounded-lg shadow-lg shadow-sky-500/20 transition"
            >
              <Activity className="w-4 h-4" />
              <span>Launch Quality Command Center</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate("live_monitor")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0a263f] hover:bg-[#0c2e4d] text-sky-100 border border-sky-700/60 font-medium text-sm rounded-lg transition"
            >
              <Radio className="w-4 h-4 text-sky-400" />
              <span>Live Manufacturing Stream</span>
            </button>
            <button
              onClick={() => onNavigate("reference_profile")}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#06192a] hover:bg-[#082035] text-sky-200 border border-sky-800/80 font-medium text-sm rounded-lg transition"
            >
              <span>Explore Reference Quality Profile</span>
            </button>
          </div>
        </div>
      </section>

      {/* Central Idea & Principles */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-[#061a2c]/80 border border-sky-900/50 space-y-3">
          <div className="p-2.5 w-fit rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-400">
            <Layers className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-white">No Arbitrary "Perfect" Value</h2>
          <p className="text-xs text-sky-200/80 leading-relaxed">
            Tablet manufacturing involves complex physicochemical interactions. The system rejects single rigid ideal numbers, operating across dynamic Target Values, Normal Operating Ranges (NOR), 3-sigma OOT alert limits, and ICH Q8 Proven Acceptable Ranges (PAR).
          </p>
        </div>

        <div className="p-6 rounded-xl bg-[#061a2c]/80 border border-sky-900/50 space-y-3">
          <div className="p-2.5 w-fit rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-400">
            <Activity className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-white">Multivariate Drift Sentinel</h2>
          <p className="text-xs text-sky-200/80 leading-relaxed">
            Combines Hotelling’s T², Squared Prediction Error (SPE / Q-residual), and EWMA/CUSUM sequential statistical tests to capture incipient multidimensional covariance shifts hours before classical single-variable alarms trigger.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-[#061a2c]/80 border border-sky-900/50 space-y-3">
          <div className="p-2.5 w-fit rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-white">Responsible Explainable AI</h2>
          <p className="text-xs text-sky-200/80 leading-relaxed">
            Machine learning calculations (Isolation Forest, PLS Chemometrics) are kept strictly separate from natural language generation. SHAP feature attributions clearly highlight potential contributing factors to empower Qualified Person (QP) review.
          </p>
        </div>
      </section>

      {/* Two Levels of Monitoring */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-sky-900/50 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white">Two Levels of Continuous Monitoring</h2>
            <p className="text-xs text-sky-300/70">
              Complete surveillance from bulk granulation to single-tablet continuous verification
            </p>
          </div>
          <span className="text-xs font-mono text-sky-300 bg-sky-950/80 border border-sky-800 px-2.5 py-1 rounded">
            ICH Q8 Continuous Process Verification (CPV)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Level 1: Process Level */}
          <div className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4 hover:border-slate-700 transition">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold">
                  LEVEL 1
                </span>
                <h3 className="font-bold text-white text-base">Bulk Process Level Surveillance</h3>
              </div>
              <button
                onClick={() => onNavigate("live_monitor")}
                className="text-xs text-teal-400 hover:text-teal-300 font-medium flex items-center gap-1"
              >
                <span>Live View</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Monitors critical unit operations across Fluid-Bed Drying (FBD), High-Shear Granulation, and Rotary Tablet Press tooling:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {[
                "Cleanroom Temp & RH",
                "Differential Pressure",
                "FBD Drying Temp",
                "Loss on Drying (LOD) Moisture",
                "Main Compression Force",
                "Turret Speed (RPM)",
                "Equipment Tooling Vibration",
                "Predicted Dissolution %",
                "Bulk Assay Concentration",
              ].map((param, i) => (
                <div key={i} className="p-2 rounded bg-slate-950/60 border border-slate-800 text-slate-300 font-mono text-[11px] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                  <span>{param}</span>
                </div>
              ))}
            </div>
            <div className="p-3 rounded bg-slate-950/80 border border-slate-800/80 text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300">Primary Anomaly Detectors:</div>
              <div>Hotelling’s T² Multivariate Analysis • CUSUM & EWMA Sequential Drift • CQA Impact Bounds</div>
            </div>
          </div>

          {/* Level 2: Tablet Level */}
          <div className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4 hover:border-slate-700 transition">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold">
                  LEVEL 2
                </span>
                <h3 className="font-bold text-white text-base">Individual Tablet & In-Line PAT Inspector</h3>
              </div>
              <button
                onClick={() => onNavigate("tablet_inspector")}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1"
              >
                <span>Inspect Tablets</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Inspects every individual compressed tablet using mechanical load sensors and synthetic in-line PAT NIR spectroscopy:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {[
                "Individual Tablet Weight",
                "Peak Compression Force",
                "Ejection Friction Force",
                "Crushing Hardness (kP)",
                "Tablet Thickness (mm)",
                "NIR 1150nm Moisture Band",
                "NIR 1680nm API Carbonyl",
                "NIR 2100nm Matrix Baseline",
                "Predicted API Potency %",
              ].map((param, i) => (
                <div key={i} className="p-2 rounded bg-slate-950/60 border border-slate-800 text-slate-300 font-mono text-[11px] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                  <span>{param}</span>
                </div>
              ))}
            </div>
            <div className="p-3 rounded bg-slate-950/80 border border-slate-800/80 text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300">Primary Tablet Anomaly Detectors:</div>
              <div>Isolation Forest Local Outlier Scoring • Chemometric PLS API Prediction • TreeSHAP Explainability</div>
            </div>
          </div>
        </div>
      </section>

      {/* The 4 Deterministic Scenarios Showcase */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white">Four Deterministic Validation Scenarios</h2>
            <p className="text-xs text-slate-400">
              Pre-configured scenarios illustrating the complete visual lifecycle: Normal → Drift → AI Detection → Early Warning → QA Intervention
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {scenarios.map((sc) => {
            const isSelected = activeScenario === sc.id;
            return (
              <div
                key={sc.id}
                onClick={() => onSelectScenario(sc.id)}
                className={`p-5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "ring-2 ring-teal-500 shadow-lg " + sc.color
                    : "bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      Scenario {sc.num}
                    </span>
                    <span className="font-mono text-xs font-bold">{sc.health} Health</span>
                  </div>

                  <h3 className="font-bold text-sm text-white">{sc.title}</h3>
                  <div className="text-[11px] font-mono text-slate-400">{sc.batch}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{sc.desc}</p>
                </div>

                <div className="pt-4 border-t border-slate-800/80 mt-4 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">{sc.status}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectScenario(sc.id);
                      onNavigate("command_center");
                    }}
                    className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
                  >
                    <span>Analyze</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Visual Storyline: The Quality Lifecycle */}
      <section className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-teal-400">
          Visual Story: How Early Detection Prevents Batch Scrap
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {[
            { step: "1", title: "Steady State", desc: "Batch begins within reference NOR bands.", icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" /> },
            { step: "2", title: "Drift Begins", desc: "Incipient moisture shift creeps upward.", icon: <TrendingUp className="w-4 h-4 text-cyan-400" /> },
            { step: "3", title: "AI Detects", desc: "EWMA & T² exceed alert thresholds at step 12.", icon: <Cpu className="w-4 h-4 text-teal-400" /> },
            { step: "4", title: "Early Warning", desc: "Explainable warning delivered before OOS.", icon: <AlertTriangle className="w-4 h-4 text-amber-400" /> },
            { step: "5", title: "QA Review", desc: "Operator inspects FBD dehumidifier.", icon: <FileCheck2 className="w-4 h-4 text-blue-400" /> },
            { step: "6", title: "Failure Prevented", desc: "Batch saved; patient safety guaranteed.", icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" /> },
          ].map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-slate-500 font-bold">STEP {item.step}</span>
                {item.icon}
              </div>
              <div className="font-semibold text-xs text-white">{item.title}</div>
              <p className="text-[11px] text-slate-400 leading-tight">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
