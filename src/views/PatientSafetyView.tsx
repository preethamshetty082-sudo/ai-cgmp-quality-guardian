import React, { useState, useEffect } from "react";
import {
  HeartPulse,
  ShieldCheck,
  AlertTriangle,
  Activity,
  CheckCircle2,
  TrendingDown,
  Layers,
  HelpCircle,
  Pill,
} from "lucide-react";
import type { BatchRecord } from "../types.ts";

interface PatientSafetyViewProps {
  batch: BatchRecord;
}

export function PatientSafetyView({ batch }: PatientSafetyViewProps) {
  const [safetyData, setSafetyData] = useState<{
    patientRiskIndex: { score: number; category: string; description: string };
    cqaMetrics: {
      contentUniformity: {
        acceptanceValue: number;
        meanAssay: number;
        standardDeviation: number;
        uspLimit: number;
        conformsUsp905: boolean;
      };
      dissolutionProfile: {
        meanDissolutionRate: number;
        target: number;
        qSpecification: number;
        f2SimilarityScore: number;
        f2Pass: boolean;
        guidance: string;
      };
      hardnessFriabilityRisk: {
        averageHardnessKp: number;
        specRange: string;
        crushingIntegrity: string;
      };
    };
  } | null>(null);

  useEffect(() => {
    fetch("/api/patient-safety")
      .then((res) => res.json())
      .then((data) => setSafetyData(data))
      .catch((err) => console.error(err));
  }, [batch.batchNumber]);

  if (!safetyData) {
    return (
      <div className="p-12 text-center text-xs text-slate-400">
        Loading patient exposure &amp; CQA risk assessment...
      </div>
    );
  }

  const { patientRiskIndex, cqaMetrics } = safetyData;
  const isElevated = patientRiskIndex.score > 15;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
              PATIENT PROTECTION METRICS
            </span>
            <h1 className="text-base font-bold text-white font-mono">
              Patient Safety &amp; Critical Quality Attribute (CQA) Impact
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Bioequivalence simulation, in-vitro dissolution kinetics, and USP &lt;905&gt; dosage uniformity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400 font-mono">Batch:</span>
          <span className="text-xs font-mono font-bold text-teal-300 bg-slate-800 px-2.5 py-1 rounded">
            {batch.batchNumber}
          </span>
        </div>
      </div>

      {/* Patient Risk Index Hero Meter */}
      <div className={`p-6 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-6 ${
        isElevated
          ? "bg-rose-950/20 border-rose-500/40"
          : patientRiskIndex.score > 5
          ? "bg-amber-950/20 border-amber-500/40"
          : "bg-emerald-950/20 border-emerald-500/30"
      }`}>
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2">
            <HeartPulse className={`w-5 h-5 ${isElevated ? "text-rose-400" : "text-emerald-400"}`} />
            <h2 className="text-lg font-bold text-white">Patient Risk Index: {patientRiskIndex.category}</h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {patientRiskIndex.description}
          </p>
          <div className="text-[11px] text-slate-400">
            Composite index derived from dissolution bioavailability variance, sub-potent tablet counts, and friability loss.
          </div>
        </div>

        <div className="text-center sm:text-right shrink-0">
          <div className="text-xs text-slate-400 font-mono">Risk Index Score</div>
          <div className={`text-4xl font-extrabold font-mono my-1 ${
            isElevated ? "text-rose-400" : patientRiskIndex.score > 5 ? "text-amber-400" : "text-emerald-400"
          }`}>
            {patientRiskIndex.score}
          </div>
          <div className="text-[10px] text-slate-500 font-mono">Baseline Target: &lt; 5.0</div>
        </div>
      </div>

      {/* 3 Core CQA Assessments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Content Uniformity (USP <905>) */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Pill className="w-4 h-4 text-cyan-400" />
              <span>Content Uniformity</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400">USP &lt;905&gt;</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center font-mono">
              <span className="text-slate-400">Acceptance Value (AV):</span>
              <span className={`text-lg font-bold ${cqaMetrics.contentUniformity.conformsUsp905 ? "text-emerald-400" : "text-rose-400"}`}>
                {cqaMetrics.contentUniformity.acceptanceValue}
              </span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">USP L1 Limit:</span>
              <span>15.0</span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">Mean Assay (X̄):</span>
              <span className="text-white font-bold">{cqaMetrics.contentUniformity.meanAssay}%</span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">Standard Deviation (s):</span>
              <span>{cqaMetrics.contentUniformity.standardDeviation}%</span>
            </div>

            <div className={`p-2.5 rounded font-mono text-[11px] font-bold text-center border ${
              cqaMetrics.contentUniformity.conformsUsp905
                ? "bg-emerald-950/30 text-emerald-300 border-emerald-500/30"
                : "bg-rose-950/30 text-rose-300 border-rose-500/30"
            }`}>
              {cqaMetrics.contentUniformity.conformsUsp905 ? "✓ CONFORMS TO USP <905> STAGE 1" : "✗ EXCEEDS USP <905> L1 LIMIT"}
            </div>
          </div>
        </div>

        {/* Card 2: Dissolution Profile & f2 Similarity */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-400" />
              <span>Dissolution Profile (f2)</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400">ICH Q6A</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center font-mono">
              <span className="text-slate-400">f2 Similarity Factor:</span>
              <span className={`text-lg font-bold ${cqaMetrics.dissolutionProfile.f2Pass ? "text-emerald-400" : "text-rose-400"}`}>
                {cqaMetrics.dissolutionProfile.f2SimilarityScore}
              </span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">Observed Mean Release:</span>
              <span className="text-white font-bold">{cqaMetrics.dissolutionProfile.meanDissolutionRate}%</span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">Target Reference:</span>
              <span>88.0%</span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">Q Specification:</span>
              <span>Q ≥ 80.0% at 30 min</span>
            </div>

            <div className={`p-2.5 rounded font-mono text-[11px] font-bold text-center border ${
              cqaMetrics.dissolutionProfile.f2Pass
                ? "bg-emerald-950/30 text-emerald-300 border-emerald-500/30"
                : "bg-rose-950/30 text-rose-300 border-rose-500/30"
            }`}>
              {cqaMetrics.dissolutionProfile.f2Pass ? "✓ EQUIVALENT IN-VITRO DISSOLUTION (f2 ≥ 50)" : "✗ NON-EQUIVALENT PROFILE (f2 < 50)"}
            </div>
          </div>
        </div>

        {/* Card 3: Mechanical Friability & Crushing Strength */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Tablet Physical Integrity</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400">USP &lt;1217&gt;</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center font-mono">
              <span className="text-slate-400">Mean Hardness:</span>
              <span className="text-lg font-bold text-white">
                {cqaMetrics.hardnessFriabilityRisk.averageHardnessKp} kP
              </span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">Release Spec Range:</span>
              <span>6.5 - 13.0 kP</span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">Friability Loss Risk:</span>
              <span className="text-emerald-400 font-semibold">&lt; 0.5% (Spec &lt; 1.0%)</span>
            </div>

            <div className="flex justify-between text-slate-300 font-mono text-[11px]">
              <span className="text-slate-400">Packaging Integrity:</span>
              <span>Optimal</span>
            </div>

            <div className="p-2.5 rounded font-mono text-[11px] font-bold text-center bg-slate-950 border border-slate-800 text-teal-300">
              {cqaMetrics.hardnessFriabilityRisk.crushingIntegrity}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
