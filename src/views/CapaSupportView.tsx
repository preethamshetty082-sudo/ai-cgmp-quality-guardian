import React, { useState } from "react";
import {
  CheckSquare,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Calendar,
  User,
} from "lucide-react";
import type { CapaRecord } from "../types.ts";

interface CapaSupportViewProps {
  capaRecords: CapaRecord[];
  onRefreshCapa: () => void;
}

export function CapaSupportView({ capaRecords, onRefreshCapa }: CapaSupportViewProps) {
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [deviationId, setDeviationId] = useState("DEV-2026-019");
  const [owner, setOwner] = useState("QA & Engineering Lead");
  const [targetDate, setTargetDate] = useState("2026-11-20");
  const [effectiveness, setEffectiveness] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreateCapa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    setCreating(true);
    try {
      await fetch("/api/capa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          deviationId,
          owner,
          targetCompletion: targetDate,
          effectivenessCriteria: effectiveness || "Zero recurring drift alarms across 20 commercial validation batches.",
        }),
      });
      setShowModal(false);
      setTitle("");
      setEffectiveness("");
      onRefreshCapa();
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold border border-teal-500/30">
              ICH Q10 CONTINUAL IMPROVEMENT
            </span>
            <h1 className="text-base font-bold text-white font-mono">
              Corrective &amp; Preventive Action (CAPA) Support
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Systemic risk mitigation, effectiveness verification criteria, and cross-functional task tracking.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-500 text-slate-950 font-bold text-xs rounded-lg transition"
        >
          <Plus className="w-4 h-4" />
          <span>Initiate New CAPA</span>
        </button>
      </div>

      {/* CAPA Cards List */}
      <div className="space-y-4">
        {capaRecords.map((c) => (
          <div key={c.id} className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-bold text-white text-sm">{c.id}</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-teal-400">Deviation Ref: {c.deviationId}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 font-bold">
                    {c.status}
                  </span>
                </div>
                <h2 className="text-sm font-bold text-white">{c.title}</h2>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <span>Owner: {c.owner}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>Target: {c.targetCompletion}</span>
                </span>
              </div>
            </div>

            {/* Action Items Table */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Action Plan Tasks:</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                {c.actions.map((act, i) => (
                  <div key={i} className="p-3 rounded-lg bg-slate-950/80 border border-slate-800/80 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-teal-300 font-semibold">{act.assignee}</span>
                      <span className={`px-1.5 py-0.2 rounded text-[10px] ${
                        act.status === "Completed" ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"
                      }`}>
                        {act.status}
                      </span>
                    </div>
                    <p className="text-slate-200 text-xs">{act.task}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Effectiveness Criteria */}
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 text-xs flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-200">Effectiveness Verification Criteria: </span>
                <span className="text-slate-400">{c.effectivenessCriteria}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* New CAPA Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h2 className="text-sm font-bold text-white font-mono flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-teal-400" />
              <span>Initiate Corrective &amp; Preventive Action (CAPA)</span>
            </h2>

            <form onSubmit={handleCreateCapa} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">CAPA Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Implement Dual-Probe In-Line NIR for FBD Granulation"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Deviation ID</label>
                  <input
                    type="text"
                    value={deviationId}
                    onChange={(e) => setDeviationId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Target Completion</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Effectiveness Criteria</label>
                <textarea
                  value={effectiveness}
                  onChange={(e) => setEffectiveness(e.target.value)}
                  placeholder="Define measurable acceptance criteria to verify non-recurrence..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-slate-950 font-bold rounded text-xs"
                >
                  {creating ? "Submitting..." : "Create CAPA Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
