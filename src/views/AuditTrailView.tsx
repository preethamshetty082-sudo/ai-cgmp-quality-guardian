import React, { useState } from "react";
import {
  History,
  ShieldCheck,
  Search,
  Download,
  CheckCircle2,
  Lock,
  Filter,
} from "lucide-react";
import type { AuditEvent } from "../types.ts";

interface AuditTrailViewProps {
  auditLog: AuditEvent[];
}

export function AuditTrailView({ auditLog }: AuditTrailViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  const filteredLog = auditLog.filter((evt) => {
    const matchesSearch =
      evt.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evt.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evt.entity.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evt.details.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction =
      actionFilter === "all" || evt.action.toLowerCase() === actionFilter.toLowerCase();

    return matchesSearch && matchesAction;
  });

  const exportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(auditLog, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `cgmp_audit_trail_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-400" />
              21 CFR PART 11 / ANNEX 11
            </span>
            <h1 className="text-base font-bold text-white font-mono">
              Immutable Electronic Audit Trail
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Time-stamped, tamper-evident record of all manufacturing quality events with SHA-256 cryptographic verification.
          </p>
        </div>

        <button
          onClick={exportJson}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition"
        >
          <Download className="w-4 h-4 text-teal-400" />
          <span>Export Audit Log (JSON)</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by User, Entity, or Event ID..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-slate-400 text-xs">Action:</span>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="Filter by action"
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            <option value="all">All Actions</option>
            <option value="BATCH_INITIATION">Batch Initiation</option>
            <option value="ALERT_GENERATED">Alert Generated</option>
            <option value="INVESTIGATION_OPENED">Investigation Opened</option>
            <option value="TABLET_ANOMALY_FLAGGED">Tablet Anomaly Flagged</option>
            <option value="SCENARIO_SWITCHED">Scenario Switched</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-mono text-[11px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-2 font-medium">Event ID</th>
                <th className="py-2.5 px-2 font-medium">Timestamp (UTC)</th>
                <th className="py-2.5 px-2 font-medium">User Identity</th>
                <th className="py-2.5 px-2 font-medium">Role</th>
                <th className="py-2.5 px-2 font-medium text-teal-400">Action Code</th>
                <th className="py-2.5 px-2 font-medium">Target Entity</th>
                <th className="py-2.5 px-2 font-medium font-sans">Details</th>
                <th className="py-2.5 px-2 font-medium text-right">SHA-256 Checksum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredLog.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-800/30 transition text-slate-300">
                  <td className="py-3 px-2 font-bold text-white">{evt.id}</td>
                  <td className="py-3 px-2 text-slate-400 whitespace-nowrap">
                    {new Date(evt.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-2 text-cyan-300">{evt.user}</td>
                  <td className="py-3 px-2 text-slate-300">{evt.role}</td>
                  <td className="py-3 px-2 text-teal-300 font-bold">{evt.action}</td>
                  <td className="py-3 px-2 text-white font-semibold">{evt.entity}</td>
                  <td className="py-3 px-2 font-sans text-slate-300 max-w-xs">{evt.details}</td>
                  <td className="py-3 px-2 text-right font-mono text-[10px] text-slate-500">
                    {evt.checksum}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
