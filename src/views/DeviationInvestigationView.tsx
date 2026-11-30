import React, { useState } from "react";
import {
  FileSearch,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Sparkles,
  ShieldCheck,
  FileCheck2,
  Clock,
  User,
  Plus,
} from "lucide-react";
import type { DeviationRecord } from "../types.ts";

interface DeviationInvestigationViewProps {
  investigations: DeviationRecord[];
  onRefreshInvestigations: () => void;
}

export function DeviationInvestigationView({
  investigations,
  onRefreshInvestigations,
}: DeviationInvestigationViewProps) {
  const [selectedInv, setSelectedInv] = useState<DeviationRecord>(
    investigations[0] || {
      id: "DEV-2026-019",
      batchId: "BATCH-2026-D02",
      title: "Granulation Moisture Creep & Turret Force Compensation Drift",
      initiatedDate: new Date().toISOString(),
      status: "In Progress",
      assignedTo: "Dr. Sarah Lin (QA Principal)",
      riskCategory: "Medium Quality Risk",
      summary: "Investigation into upward moisture drift during fluid-bed drying stage resulting in compensatory compression force increase.",
      potentialContributingFactors: [
        "HVAC humidity pre-conditioning unit coil condensation buildup",
        "Peristaltic binder spray nozzle slight micro-clogging",
        "Exhaust filter differential pressure sensor calibration lag",
      ],
      ishikawaCategories: {
        Machine: "FBD spray gun atomization air pressure fluctuated by ±0.2 bar",
        Method: "Granulation endpoint determined by timer rather than inline moisture probe",
        Material: "Microcrystalline cellulose lot MC-988 had baseline moisture 4.8% vs 4.2% standard",
        Measurement: "Offline Karl Fischer titration verified 2.24% vs inline sensor 2.28%",
        Environment: "Cleanroom RH elevated from 44% to 52% during humid weather spike",
      },
      qaConclusion: "Under evaluation. Preliminary test confirms dissolution at 30 min is 83.2% (above Q=80% spec limit). No batch release decision without QP approval.",
      eSignatures: [{ role: "Investigator", name: "Sarah Lin, Ph.D.", timestamp: "2026-10-09T09:05:00Z" }],
    }
  );

  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiHypothesis, setAiHypothesis] = useState<string | null>(null);

  const handleConsultAiHypothesis = async () => {
    setAiGenerating(true);
    try {
      const res = await fetch("/api/gemini/explain-deviation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: selectedInv.batchId,
          parameter: "Granulation Moisture / Comp Force",
          anomalyType: "Multivariate Drift",
          currentValue: 2.28,
          targetValue: 1.85,
        }),
      });
      const data = await res.json();
      setAiHypothesis(
        `**AI Decision Support Hypothesis:**\n${data.summary || ""}\n\n**Potential Contributing Factors Evaluated:**\n${(data.contributingFactors || []).map((f: string) => `• ${f}`).join("\n")}\n\n**Regulatory Guidance:** ${data.regulatoryGuidance || "ICH Q9 Risk Assessment"}`
      );
    } catch (err) {
      console.error(err);
    } finally {
      setAiGenerating(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
              cGMP 21 CFR 211.192
            </span>
            <h1 className="text-base font-bold text-white font-mono">
              Deviation Investigation &amp; Root Cause Analysis
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Formal non-conformance records, Ishikawa 5M+E categorization, and explainable AI hypotheses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Total Open:</span>
          <span className="text-xs font-mono font-bold text-amber-400 bg-slate-800 px-2 py-1 rounded">
            {investigations.length} File(s)
          </span>
        </div>
      </div>

      {/* Main Two-Column View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Investigation List (4 cols) */}
        <div className="lg:col-span-4 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-teal-400" />
            <span>Investigation Files</span>
          </h2>

          <div className="space-y-2">
            {investigations.map((inv) => {
              const isSelected = selectedInv.id === inv.id;
              return (
                <div
                  key={inv.id}
                  onClick={() => setSelectedInv(inv)}
                  className={`p-3.5 rounded-lg border cursor-pointer transition text-xs space-y-1.5 ${
                    isSelected
                      ? "bg-teal-500/10 border-teal-500/40 text-teal-300"
                      : "bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-white">{inv.id}</span>
                    <span className="text-amber-400">{inv.status}</span>
                  </div>
                  <div className="font-sans font-semibold text-xs text-slate-200 line-clamp-1">{inv.title}</div>
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>Batch: {inv.batchId}</span>
                    <span>{new Date(inv.initiatedDate).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detailed Investigation Dossier (8 cols) */}
        <div className="lg:col-span-8 p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-white">{selectedInv.id}</span>
                <span className="text-xs font-mono text-teal-300 bg-teal-950/60 border border-teal-800 px-2 py-0.5 rounded">
                  Batch: {selectedInv.batchId}
                </span>
                <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-amber-500/20 text-amber-300">
                  {selectedInv.riskCategory}
                </span>
              </div>
              <h2 className="text-base font-bold text-white mt-1">{selectedInv.title}</h2>
            </div>
            <div className="text-xs text-slate-400 font-mono">
              Lead: <span className="text-slate-200">{selectedInv.assignedTo}</span>
            </div>
          </div>

          {/* Investigation Summary */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-xs">
            <div className="font-semibold text-slate-300">Executive Summary:</div>
            <p className="text-slate-300 leading-relaxed text-xs">{selectedInv.summary}</p>
          </div>

          {/* Ishikawa 5M+E Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-400 font-mono flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                <span>Ishikawa Cause-and-Effect Analysis (5M+E)</span>
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">Potential contributing factors</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {[
                { factor: "Machine / Equipment", text: selectedInv.ishikawaCategories?.Machine || "Turret punch tooling lubrication and alignment check." },
                { factor: "Method / SOP", text: selectedInv.ishikawaCategories?.Method || "SOP-PRC-408 step verification and drying time controls." },
                { factor: "Material / Lots", text: selectedInv.ishikawaCategories?.Material || "Incoming raw excipient lot moisture verification." },
                { factor: "Measurement / Sensors", text: selectedInv.ishikawaCategories?.Measurement || "In-line probe vs offline Karl Fischer laboratory calibration." },
                { factor: "Environment / Facility", text: selectedInv.ishikawaCategories?.Environment || "Cleanroom humidity and differential pressure record." },
              ].map((m, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-mono text-[11px] font-bold text-cyan-400">{m.factor}</div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">{m.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* AI Decision Support Hypothesis Assistant */}
          <div className="p-4 rounded-xl bg-slate-950/90 border border-teal-500/30 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-400" />
                <span className="font-bold text-white">AI cGMP Investigation Assistant</span>
              </div>
              <button
                onClick={handleConsultAiHypothesis}
                disabled={aiGenerating}
                className="px-3 py-1 bg-teal-600 hover:bg-teal-500 text-slate-950 font-bold rounded text-xs transition"
              >
                {aiGenerating ? "Generating Assessment..." : "Consult AI Hypothesis"}
              </button>
            </div>

            {aiHypothesis ? (
              <div className="p-3 rounded bg-slate-900 border border-slate-800 text-slate-300 whitespace-pre-line text-[11px] leading-relaxed">
                {aiHypothesis}
              </div>
            ) : (
              <p className="text-slate-400 text-[11px]">
                Click above to generate a structured cGMP root cause hypothesis using server-side Gemini 3.8. Formulates "Potential contributing factors" without asserting definitive singular cause.
              </p>
            )}
          </div>

          {/* QA Conclusion & Sign-Off */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-emerald-400" />
              <span>QA Conclusion &amp; Electronic Signature</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed italic bg-slate-900/60 p-2.5 rounded border border-slate-800">
              "{selectedInv.qaConclusion}"
            </p>

            {selectedInv.eSignatures && (
              <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400 pt-1">
                {selectedInv.eSignatures.map((sig, i) => (
                  <span key={i} className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Signed by {sig.name} ({sig.role}) at {new Date(sig.timestamp).toLocaleTimeString()}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
