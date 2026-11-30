import React from "react";
import { AlertTriangle, ShieldCheck, Info } from "lucide-react";

export function ResponsibleAiBanner() {
  return (
    <div className="bg-[#051525]/90 border-b border-sky-900/50 text-slate-300 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
        <span className="font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          Responsible AI & cGMP Governance Notice:
        </span>
        <span className="text-slate-300">
          Synthetic demonstration data. Not validated for GMP production use. Not for automatic batch release/rejection. Human QA review required.
        </span>
      </div>
      <div className="flex items-center gap-3 text-slate-400">
        <span className="flex items-center gap-1 text-[11px]">
          <ShieldCheck className="w-3 h-3 text-emerald-400" />
          ICH Q8/Q9/Q10 Aligned
        </span>
        <span className="flex items-center gap-1 text-[11px]">
          <Info className="w-3 h-3 text-cyan-400" />
          21 CFR Part 11 Audit Trail
        </span>
      </div>
    </div>
  );
}
