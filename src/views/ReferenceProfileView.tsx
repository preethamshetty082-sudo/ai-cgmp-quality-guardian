import React, { useState } from "react";
import {
  Sliders,
  ShieldCheck,
  Layers,
  Info,
  CheckCircle2,
  HelpCircle,
  Activity,
  Zap,
} from "lucide-react";

export function ReferenceProfileView() {
  const [selectedCpp, setSelectedCpp] = useState<string>("moisture");

  const cpps = [
    {
      key: "moisture",
      name: "Granulation Moisture (% LOD)",
      target: "1.85%",
      nor: "1.60% - 2.10%",
      oot: "1.45% - 2.30%",
      spec: "1.20% - 2.60%",
      unit: "% LOD",
      cqaImpact: "Directly affects tablet compressibility, punch sticking, and dissolution disintegration kinetics.",
      correlations: [
        { cqa: "Dissolution at 30 min", effect: "Negative correlation: Elevated moisture slows disintegration rate", strength: "High (r = -0.78)" },
        { cqa: "Tablet Hardness", effect: "Biphasic: Initial moisture lubricates bonding; excess creates softening", strength: "Moderate (r = -0.42)" },
      ],
    },
    {
      key: "compressionForce",
      name: "Main Compression Force",
      target: "18.5 kN",
      nor: "17.0 - 20.0 kN",
      oot: "16.2 - 21.0 kN",
      spec: "15.0 - 22.5 kN",
      unit: "kN",
      cqaImpact: "Governs inter-particulate bond formation, compact porosity, and tablet crushing strength.",
      correlations: [
        { cqa: "Tablet Hardness", effect: "Direct linear relationship (compact densification)", strength: "Strong (r = +0.89)" },
        { cqa: "Dissolution at 30 min", effect: "Negative: Higher compaction reduces pore diffusion pathways", strength: "Moderate (r = -0.65)" },
        { cqa: "Tablet Thickness", effect: "Inverse linear reduction", strength: "Strong (r = -0.84)" },
      ],
    },
    {
      key: "dryingTemperature",
      name: "FBD Drying Air Temperature",
      target: "60.0 °C",
      nor: "57.0 - 63.0 °C",
      oot: "55.0 - 65.0 °C",
      spec: "50.0 - 70.0 °C",
      unit: "°C",
      cqaImpact: "Controls moisture removal rate. Thermal stress risks API degradation or case-hardening of granules.",
      correlations: [
        { cqa: "Bulk Moisture LOD", effect: "Inversely controls drying endpoint kinetics", strength: "Strong (r = -0.82)" },
        { cqa: "API Chemical Assay", effect: "Excursions > 70°C risk thermal degradation of Atorvastatin", strength: "Critical Threshold" },
      ],
    },
    {
      key: "compressionSpeed",
      name: "Turret Speed",
      target: "45.0 RPM",
      nor: "42.0 - 48.0 RPM",
      oot: "40.0 - 50.0 RPM",
      spec: "35.0 - 55.0 RPM",
      unit: "RPM",
      cqaImpact: "Dictates die dwell time and volumetric filling dynamics.",
      correlations: [
        { cqa: "Tablet Weight Uniformity", effect: "High speed risks incomplete die fill in forced feeder", strength: "Moderate (r = +0.55)" },
        { cqa: "Hardness Plastic Flow", effect: "Shorter dwell time slightly reduces plastic deformation", strength: "Low (r = -0.32)" },
      ],
    },
    {
      key: "equipmentVibration",
      name: "Tooling Vibration RMS",
      target: "1.20 mm/s",
      nor: "0.80 - 1.60 mm/s",
      oot: "0.50 - 2.00 mm/s",
      spec: "0.00 - 2.50 mm/s",
      unit: "mm/s",
      cqaImpact: "Surveillance indicator for punch guide wear, scraper binding, or cam track misalignment.",
      correlations: [
        { cqa: "Tablet Ejection Force", effect: "Vibration correlates with punch tip binding in die cavity", strength: "Moderate (r = +0.61)" },
        { cqa: "Weight Variability", effect: "Feed frame chatter increases tablet weight RSD", strength: "Moderate (r = +0.48)" },
      ],
    },
  ];

  const cqas = [
    { name: "Tablet Crushing Hardness", target: "9.2 kP", nor: "8.0 - 10.5 kP", oot: "7.2 - 11.5 kP", spec: "6.5 - 13.0 kP", test: "Diametral Compression" },
    { name: "Core Tablet Weight", target: "250.0 mg", nor: "245.0 - 255.0 mg", oot: "242.0 - 258.0 mg", spec: "237.5 - 262.5 mg (±5%)", test: "USP <2091> Weight Variation" },
    { name: "In-Vitro Dissolution (30 min)", target: "88.0%", nor: "84.0 - 94.0%", oot: "82.0 - 96.0%", spec: "Q ≥ 80.0% at 30 min", test: "USP <711> Apparatus 2 (Paddle)" },
    { name: "Atorvastatin Assay Potency", target: "100.0%", nor: "98.0 - 102.0%", oot: "96.5 - 103.5%", spec: "95.0 - 105.0% Label Claim", test: "HPLC / In-Line PAT NIR" },
    { name: "Tablet Thickness", target: "3.85 mm", nor: "3.75 - 3.95 mm", oot: "3.70 - 4.00 mm", spec: "3.60 - 4.10 mm", test: "Digital Micrometer" },
    { name: "Ejection Force", target: "140 N", nor: "120 - 165 N", oot: "110 - 185 N", spec: "90 - 210 N", test: "Piezoelectric Lower Cam Sensor" },
  ];

  const patBands = [
    { wavelength: "1150 nm", name: "Moisture Second Overtone", refAbs: "0.285 AU", tolerance: "±0.025 AU", desc: "Tracks core granule residual moisture without destructive Karl Fischer sampling." },
    { wavelength: "1450 nm", name: "Water / Amorphous Matrix Band", refAbs: "0.412 AU", tolerance: "±0.030 AU", desc: "Detects solid-state hydration changes and excipient moisture binding." },
    { wavelength: "1680 nm", name: "Atorvastatin Carbonyl C=O API Band", refAbs: "0.845 AU", tolerance: "±0.045 AU", desc: "Key chemometric quantitative peak for active API concentration (USP <1119>)." },
    { wavelength: "2100 nm", name: "MCC Excipient Baseline", refAbs: "0.520 AU", tolerance: "±0.035 AU", desc: "Used as internal reference baseline to normalize physical scattering differences." },
  ];

  const activeCpp = cpps.find((c) => c.key === selectedCpp) || cpps[0];

  return (
    <div className="space-y-6 pb-12">
      {/* Overview Card */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30">
                PRODUCT MASTER PROFILE
              </span>
              <h1 className="text-lg font-bold text-white">Atorvastatin Calcium 20mg Tablets</h1>
              <span className="text-xs font-mono text-slate-400">PRD-ATV-020</span>
            </div>
            <p className="text-xs text-slate-400">
              Formulation: Core Immediate-Release (Lactose Monohydrate, Microcrystalline Cellulose PH-102, Croscarmellose Sodium, Magnesium Stearate). Batch size: 150,000 units.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>ICH Q8(R2) Design Space Approved</span>
            </span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs text-slate-300 flex items-start gap-2">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <span>
            <strong>Fundamental Principle:</strong> No single arbitrary value defines manufacturing acceptability. Quality Control bounds the process between empirical target centers, <strong>Normal Operating Ranges (NOR)</strong>, <strong>Alert/OOT limits (3-sigma)</strong>, and <strong>Proven Acceptable Ranges (PAR / Release Specs)</strong>.
          </span>
        </div>
      </div>

      {/* Critical Process Parameters (CPPs) Table */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-teal-400" />
            <span>Critical Process Parameters (CPPs) Operating Boundaries</span>
          </h2>
          <span className="text-xs font-mono text-slate-400">5 Unit Operations Monitored</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <th className="pb-2 font-medium">Parameter</th>
                <th className="pb-2 font-medium">Target Center</th>
                <th className="pb-2 font-medium text-emerald-400">Normal Range (NOR)</th>
                <th className="pb-2 font-medium text-amber-400">Alert / OOT (3σ)</th>
                <th className="pb-2 font-medium text-rose-400">Specification (PAR)</th>
                <th className="pb-2 font-medium">Unit</th>
                <th className="pb-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {cpps.map((c) => (
                <tr
                  key={c.key}
                  onClick={() => setSelectedCpp(c.key)}
                  className={`hover:bg-slate-800/50 cursor-pointer transition ${
                    selectedCpp === c.key ? "bg-teal-500/10 text-teal-300" : "text-slate-300"
                  }`}
                >
                  <td className="py-2.5 font-semibold text-white font-sans">{c.name}</td>
                  <td className="py-2.5 text-teal-300 font-bold">{c.target}</td>
                  <td className="py-2.5 text-emerald-300">{c.nor}</td>
                  <td className="py-2.5 text-amber-300">{c.oot}</td>
                  <td className="py-2.5 text-rose-300">{c.spec}</td>
                  <td className="py-2.5 text-slate-400">{c.unit}</td>
                  <td className="py-2.5 font-sans">
                    <button
                      onClick={() => setSelectedCpp(c.key)}
                      className="px-2 py-0.5 rounded text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      Inspect CQA Impact
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected CPP -> CQA Correlation Interactive Card */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>CPP to CQA Mechanistic Relationships: {activeCpp.name}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{activeCpp.cqaImpact}</p>
          </div>
          <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800 px-2 py-0.5 rounded">
            Multivariate Sensitivity
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeCpp.correlations.map((rel, idx) => (
            <div key={idx} className="p-4 rounded-lg bg-slate-950/80 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{rel.cqa}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-teal-400 border border-slate-800">
                  {rel.strength}
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed text-[11px]">{rel.effect}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Critical Quality Attributes (CQAs) Table */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Critical Quality Attributes (CQAs) Target &amp; Release Specifications</span>
          </h2>
          <span className="text-xs font-mono text-slate-400">USP &amp; Ph. Eur. Harmonized</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-mono text-[11px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2 font-medium font-sans">CQA Attribute</th>
                <th className="pb-2 font-medium">Target Center</th>
                <th className="pb-2 font-medium text-emerald-400">Normal Range (NOR)</th>
                <th className="pb-2 font-medium text-amber-400">Alert / OOT (3σ)</th>
                <th className="pb-2 font-medium text-rose-400">Specification Limit</th>
                <th className="pb-2 font-medium font-sans">Compendial Test Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {cqas.map((q, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30 transition text-slate-300">
                  <td className="py-2.5 font-semibold text-white font-sans">{q.name}</td>
                  <td className="py-2.5 text-teal-300 font-bold">{q.target}</td>
                  <td className="py-2.5 text-emerald-300">{q.nor}</td>
                  <td className="py-2.5 text-amber-300">{q.oot}</td>
                  <td className="py-2.5 text-rose-300 font-bold">{q.spec}</td>
                  <td className="py-2.5 font-sans text-slate-400">{q.test}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Synthetic In-Line PAT NIR Spectral Reference Bands */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>Synthetic PAT NIR Spectral Absorption Reference Bands (1100 - 2400 nm)</span>
          </h2>
          <span className="text-xs font-mono text-slate-400">Chemometric PLS Calibration</span>
        </div>

        <p className="text-xs text-slate-300">
          Prototype representation of continuous in-line NIR spectrometer mounted on tablet feed frame chute. Reflectance absorbance values are baseline-corrected and Standard Normal Variate (SNV) preprocessed.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {patBands.map((b, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-cyan-400">{b.wavelength}</span>
                <span className="text-[10px] font-mono text-slate-400">{b.tolerance}</span>
              </div>
              <div className="font-semibold text-white text-xs">{b.name}</div>
              <div className="text-[11px] font-mono text-teal-300">Target Abs: {b.refAbs}</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
