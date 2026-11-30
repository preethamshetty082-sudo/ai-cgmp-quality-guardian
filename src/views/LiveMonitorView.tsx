import React, { useState, useEffect } from "react";
import {
  Radio,
  Play,
  Pause,
  RotateCcw,
  FastForward,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  Layers,
  Activity,
  Microscope,
  Zap,
} from "lucide-react";
import type { BatchRecord, ProcessPoint, TabletData } from "../types.ts";
import type { ViewType } from "../components/Navbar.tsx";

interface LiveMonitorViewProps {
  batch: BatchRecord;
  onNavigate: (view: ViewType) => void;
  onInspectTablet?: (tablet: TabletData) => void;
}

export function LiveMonitorView({ batch, onNavigate, onInspectTablet }: LiveMonitorViewProps) {
  const points = batch.processPoints || [];
  const tablets = batch.tabletSamples || [];

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [currentStep, setCurrentStep] = useState<number>(points.length > 0 ? points.length : 1);
  const [tabletIndex, setTabletIndex] = useState<number>(Math.min(tablets.length, 12));

  // Auto-advance simulation ticker if playing
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= points.length) return 1; // loop around
        return prev + 1;
      });
      setTabletIndex((prev) => {
        if (prev >= tablets.length) return 6;
        return prev + 1;
      });
    }, 2500 / speedMultiplier);

    return () => clearInterval(interval);
  }, [isPlaying, speedMultiplier, points.length, tablets.length]);

  const activePoint: ProcessPoint =
    points[currentStep - 1] || points[0] || {
      step: 1,
      timestamp: new Date().toISOString(),
      temperature: 22.0,
      humidity: 45.0,
      pressure: 30.0,
      mixingTime: 15.0,
      dryingTemperature: 60.0,
      moisture: 1.85,
      compressionForce: 18.5,
      compressionSpeed: 45.0,
      equipmentVibration: 1.2,
      tabletWeight: 250.0,
      hardness: 9.2,
      predictedDissolution: 88.0,
      predictedAssay: 100.0,
      hotellingT2: 0.8,
      speQ: 0.2,
      anomalyScore: 0.05,
      isOot: false,
      driftWarning: false,
    };

  const visibleTablets = tablets.slice(Math.max(0, tabletIndex - 8), tabletIndex);

  return (
    <div className="space-y-6 pb-12">
      {/* Live Stream Controller Bar */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${isPlaying ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
            <span className="font-mono text-xs uppercase font-bold text-white tracking-wider flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-emerald-400" />
              LIVE TELEMETRY STREAM
            </span>
          </div>
          <span className="text-slate-400 text-xs hidden sm:inline">|</span>
          <span className="font-mono text-xs text-teal-300">
            Batch: <strong>{batch.batchNumber}</strong>
          </span>
          <span className="text-slate-400 text-xs">
            Step {currentStep} of {points.length}
          </span>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? "Pause simulation" : "Resume simulation"}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
            <span>{isPlaying ? "Pause" : "Resume"}</span>
          </button>

          <button
            onClick={() => {
              setCurrentStep(1);
              setTabletIndex(8);
            }}
            aria-label="Restart simulation"
            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            title="Restart simulation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-md border border-slate-800 text-xs font-mono">
            <span className="text-slate-400 text-[10px]">Speed:</span>
            {[1, 2, 5].map((s) => (
              <button
                key={s}
                onClick={() => setSpeedMultiplier(s)}
                className={`px-1.5 py-0.5 rounded text-[11px] transition ${
                  speedMultiplier === s ? "bg-teal-500 text-slate-950 font-bold" : "text-slate-400 hover:text-white"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Immediate Alert Ticker if active step is OOT or drifting */}
      {(activePoint.isOot || activePoint.driftWarning) && (
        <div className="p-3.5 rounded-lg bg-amber-950/40 border border-amber-500/40 text-amber-300 flex items-center justify-between text-xs animate-pulse">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>EARLY WARNING AT STEP {activePoint.step}:</strong> Process parameters drift detected. Hotelling T²: {activePoint.hotellingT2}. Moisture LOD: {activePoint.moisture}%.
            </span>
          </div>
          <button
            onClick={() => onNavigate("deviation_investigation")}
            className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 rounded text-[11px] font-semibold"
          >
            Review QA Protocol
          </button>
        </div>
      )}

      {/* SECTION 1: PROCESS LEVEL LIVE TELEMETRY GAUGES */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold">
              LEVEL 1
            </span>
            <h2 className="text-sm font-bold text-white">Live Process Critical Parameters (CPPs)</h2>
          </div>
          <span className="text-xs font-mono text-slate-400">Rotary Tablet Press &amp; FBD Sensors</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Gauge 1: Moisture LOD */}
          <div className={`p-4 rounded-xl border bg-slate-900 ${
            activePoint.moisture > 2.20 ? "border-amber-500/50 text-amber-300" : "border-slate-800 text-slate-200"
          }`}>
            <div className="text-[11px] font-medium text-slate-400">Moisture (% LOD)</div>
            <div className="text-2xl font-bold font-mono my-1.5">{activePoint.moisture}%</div>
            <div className="text-[10px] text-slate-400 font-mono">NOR: 1.60 - 2.10%</div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full ${activePoint.moisture > 2.20 ? "bg-amber-400" : "bg-teal-400"}`}
                style={{ width: `${Math.min(100, (activePoint.moisture / 2.6) * 100)}%` }}
              />
            </div>
          </div>

          {/* Gauge 2: Compression Force */}
          <div className={`p-4 rounded-xl border bg-slate-900 ${
            activePoint.compressionForce < 16.5 || activePoint.compressionForce > 20.5
              ? "border-amber-500/50 text-amber-300"
              : "border-slate-800 text-slate-200"
          }`}>
            <div className="text-[11px] font-medium text-slate-400">Compression Force</div>
            <div className="text-2xl font-bold font-mono my-1.5">{activePoint.compressionForce} kN</div>
            <div className="text-[10px] text-slate-400 font-mono">NOR: 17.0 - 20.0 kN</div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full ${activePoint.compressionForce < 16.5 ? "bg-rose-400" : "bg-cyan-400"}`}
                style={{ width: `${Math.min(100, (activePoint.compressionForce / 24) * 100)}%` }}
              />
            </div>
          </div>

          {/* Gauge 3: Drying Temperature */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900 text-slate-200">
            <div className="text-[11px] font-medium text-slate-400">FBD Drying Temp</div>
            <div className="text-2xl font-bold font-mono my-1.5">{activePoint.dryingTemperature} °C</div>
            <div className="text-[10px] text-slate-400 font-mono">NOR: 57.0 - 63.0 °C</div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-teal-400" style={{ width: `${(activePoint.dryingTemperature / 70) * 100}%` }} />
            </div>
          </div>

          {/* Gauge 4: Tooling Vibration */}
          <div className={`p-4 rounded-xl border bg-slate-900 ${
            activePoint.equipmentVibration > 1.8 ? "border-rose-500/50 text-rose-300" : "border-slate-800 text-slate-200"
          }`}>
            <div className="text-[11px] font-medium text-slate-400">Tooling Vibration</div>
            <div className="text-2xl font-bold font-mono my-1.5">{activePoint.equipmentVibration} mm/s</div>
            <div className="text-[10px] text-slate-400 font-mono">NOR: 0.80 - 1.60 mm/s</div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full ${activePoint.equipmentVibration > 1.8 ? "bg-rose-400" : "bg-cyan-400"}`}
                style={{ width: `${Math.min(100, (activePoint.equipmentVibration / 2.5) * 100)}%` }}
              />
            </div>
          </div>

          {/* Gauge 5: Hardness */}
          <div className={`p-4 rounded-xl border bg-slate-900 ${
            activePoint.hardness < 7.5 ? "border-rose-500/50 text-rose-300" : "border-slate-800 text-slate-200"
          }`}>
            <div className="text-[11px] font-medium text-slate-400">Tablet Hardness</div>
            <div className="text-2xl font-bold font-mono my-1.5">{activePoint.hardness} kP</div>
            <div className="text-[10px] text-slate-400 font-mono">NOR: 8.0 - 10.5 kP</div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full ${activePoint.hardness < 7.5 ? "bg-rose-400" : "bg-emerald-400"}`}
                style={{ width: `${Math.min(100, (activePoint.hardness / 13) * 100)}%` }}
              />
            </div>
          </div>

          {/* Gauge 6: Predicted Dissolution */}
          <div className={`p-4 rounded-xl border bg-slate-900 ${
            activePoint.predictedDissolution < 80 ? "border-rose-500/50 text-rose-300" : "border-slate-800 text-slate-200"
          }`}>
            <div className="text-[11px] font-medium text-slate-400">Pred. Dissolution 30m</div>
            <div className="text-2xl font-bold font-mono my-1.5">{activePoint.predictedDissolution}%</div>
            <div className="text-[10px] text-slate-400 font-mono">Spec: Q ≥ 80.0%</div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full ${activePoint.predictedDissolution < 80 ? "bg-rose-400" : "bg-teal-400"}`}
                style={{ width: `${Math.min(100, (activePoint.predictedDissolution / 100) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: TABLET LEVEL IN-LINE STREAM */}
      <div className="space-y-3 pt-4 border-t border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold">
              LEVEL 2
            </span>
            <h2 className="text-sm font-bold text-white">In-Line Tablet Inspector &amp; PAT Stream</h2>
          </div>
          <span className="text-xs text-slate-400">
            Real-time individual tablet ejection from 45-station Fette turret
          </span>
        </div>

        {/* Live Ejection Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {visibleTablets.map((tab) => {
            const isAnomaly = tab.isAnomalous;
            return (
              <div
                key={tab.tabletId}
                onClick={() => {
                  if (onInspectTablet) onInspectTablet(tab);
                  else onNavigate("tablet_inspector");
                }}
                className={`p-3 rounded-lg border cursor-pointer transition flex flex-col justify-between ${
                  isAnomaly
                    ? "bg-rose-950/40 border-rose-500/50 text-rose-200 hover:border-rose-400 shadow-md animate-pulse"
                    : "bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold text-white">#{tab.tabletId}</span>
                    <span className={isAnomaly ? "text-rose-400 font-bold" : "text-emerald-400"}>
                      {isAnomaly ? "OUTLIER" : "NORMAL"}
                    </span>
                  </div>

                  <div className="mt-2 space-y-1 font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Weight:</span>
                      <span>{tab.tabletWeight}mg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Hardness:</span>
                      <span>{tab.hardness}kP</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">API:</span>
                      <span className={tab.predictedApiContent < 95 ? "text-rose-400 font-bold" : "text-cyan-300"}>
                        {tab.predictedApiContent}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-slate-800/80 text-[10px] text-teal-400 flex items-center justify-between font-sans">
                  <span>Score: {tab.anomalyScore}</span>
                  <span className="underline">Inspect</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
