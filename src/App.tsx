/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Sidebar, type ViewType } from "./components/Sidebar.tsx";
import { AiChatbot } from "./components/AiChatbot.tsx";
import { LandingView } from "./views/LandingView.tsx";
import { CommandCenterView } from "./views/CommandCenterView.tsx";
import { ReferenceProfileView } from "./views/ReferenceProfileView.tsx";
import { LiveMonitorView } from "./views/LiveMonitorView.tsx";
import { BatchAnalyzerView } from "./views/BatchAnalyzerView.tsx";
import { TabletInspectorView } from "./views/TabletInspectorView.tsx";
import { AlertCenterView } from "./views/AlertCenterView.tsx";
import { DeviationInvestigationView } from "./views/DeviationInvestigationView.tsx";
import { CapaSupportView } from "./views/CapaSupportView.tsx";
import { PatientSafetyView } from "./views/PatientSafetyView.tsx";
import { ModelCenterView } from "./views/ModelCenterView.tsx";
import { AuditTrailView } from "./views/AuditTrailView.tsx";
import { Bot, RefreshCw, Activity, ShieldCheck } from "lucide-react";
import type {
  BatchRecord,
  ScenarioInfo,
  AlertItem,
  DeviationRecord,
  CapaRecord,
  AuditEvent,
  TabletData,
} from "./types.ts";

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>("landing");
  const [activeScenario, setActiveScenario] = useState<string>("drifting");
  const [scenarios, setScenarios] = useState<ScenarioInfo[]>([]);
  const [activeBatch, setActiveBatch] = useState<BatchRecord | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [investigations, setInvestigations] = useState<DeviationRecord[]>([]);
  const [capaRecords, setCapaRecords] = useState<CapaRecord[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>([]);
  const [postgresConnected, setPostgresConnected] = useState<boolean>(true);
  const [isAiChatOpen, setIsAiChatOpen] = useState<boolean>(false);
  const [selectedTabletForInspection, setSelectedTabletForInspection] = useState<TabletData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Load initial data
  const fetchData = async () => {
    try {
      // 1. Health
      const healthRes = await fetch("/api/health");
      if (healthRes.ok) {
        const hData = await healthRes.json();
        setPostgresConnected(hData.postgresConnected);
        if (hData.activeScenario) setActiveScenario(hData.activeScenario);
      }

      // 2. Scenarios
      const scRes = await fetch("/api/scenarios");
      if (scRes.ok) {
        const scData = await scRes.json();
        setScenarios(scData.scenarios || []);
      }

      // 3. Batches / Active Batch
      const bRes = await fetch("/api/batches");
      if (bRes.ok) {
        const bData = await bRes.json();
        const batches: BatchRecord[] = bData.batches || [];
        const current = batches.find((b) => b.scenarioType === activeScenario) || batches[0];
        if (current) {
          // fetch full details
          const detailRes = await fetch(`/api/batches/${current.id}`);
          if (detailRes.ok) {
            const detailData = await detailRes.json();
            setActiveBatch(detailData.batch);
          }
        }
      }

      // 4. Alerts
      const alRes = await fetch("/api/alerts");
      if (alRes.ok) {
        const alData = await alRes.json();
        setAlerts(alData.alerts || []);
      }

      // 5. Investigations
      const invRes = await fetch("/api/investigations");
      if (invRes.ok) {
        const invData = await invRes.json();
        setInvestigations(invData.investigations || []);
      }

      // 6. CAPA
      const capaRes = await fetch("/api/capa");
      if (capaRes.ok) {
        const capaData = await capaRes.json();
        setCapaRecords(capaData.capaRecords || []);
      }

      // 7. Audit Trail
      const audRes = await fetch("/api/audit-trail");
      if (audRes.ok) {
        const audData = await audRes.json();
        setAuditLog(audData.auditLog || []);
      }
    } catch (err) {
      console.error("Error fetching initial application state:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Scenario Switcher
  const handleSelectScenario = async (scenarioId: "normal" | "drifting" | "high_risk" | "tablet_anomaly") => {
    setActiveScenario(scenarioId);
    try {
      const res = await fetch("/api/scenarios/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: scenarioId }),
      });
      if (res.ok) {
        const bId =
          scenarioId === "normal"
            ? "BATCH-2026-N01"
            : scenarioId === "drifting"
            ? "BATCH-2026-D02"
            : scenarioId === "high_risk"
            ? "BATCH-2026-H03"
            : "BATCH-2026-T04";

        const detailRes = await fetch(`/api/batches/${bId}`);
        if (detailRes.ok) {
          const detailData = await detailRes.json();
          setActiveBatch(detailData.batch);
        }
        const alRes = await fetch("/api/alerts");
        if (alRes.ok) {
          const alData = await alRes.json();
          setAlerts(alData.alerts || []);
        }
        const audRes = await fetch("/api/audit-trail");
        if (audRes.ok) {
          const audData = await audRes.json();
          setAuditLog(audData.auditLog || []);
        }
      }
    } catch (err) {
      console.error("Error switching scenario:", err);
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      const res = await fetch(`/api/alerts/${alertId}/acknowledge`, { method: "POST" });
      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? { ...a, status: "Acknowledged" } : a))
        );
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEscalateAlert = async (alertId: string) => {
    try {
      const res = await fetch(`/api/alerts/${alertId}/escalate`, { method: "POST" });
      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? { ...a, status: "Escalated to Deviation" } : a))
        );
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleInspectSpecificTablet = (tablet: TabletData) => {
    setSelectedTabletForInspection(tablet);
    setCurrentView("tablet_inspector");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#071927] flex flex-col items-center justify-center text-sky-200 space-y-4">
        <RefreshCw className="w-8 h-8 text-sky-400 animate-spin" />
        <div className="font-mono text-sm tracking-wider">INITIALIZING AI-cGMP QUALITY CONTROL...</div>
        <div className="text-xs text-sky-400/70">Loading Reference Profiles &amp; Process Telemetry...</div>
      </div>
    );
  }

  const activeAlertCount = alerts.filter(
    (a) => a.batchId === activeBatch?.batchNumber && a.status === "Active"
  ).length;

  const viewTitles: Record<ViewType, string> = {
    landing: "Overview",
    command_center: "Quality Command Center",
    reference_profile: "Reference Quality Profile",
    live_monitor: "Live Manufacturing Monitor",
    batch_analyzer: "Batch Analyzer (CSV Pipeline)",
    tablet_inspector: "Tablet Inspector (PAT NIR)",
    alert_center: "Alert Center",
    deviation_investigation: "Deviation Investigation (21 CFR 211.192)",
    capa_support: "CAPA Support System",
    patient_safety: "Patient Safety & CQA Assessment",
    model_center: "Model Center & Algorithm Governance",
    audit_trail: "Audit Trail (21 CFR Part 11)",
  };

  return (
    <div className="min-h-screen bg-[#071927] bg-gradient-to-br from-[#071927] via-[#09233a] to-[#041424] text-slate-100 flex flex-row font-sans selection:bg-sky-500 selection:text-slate-950">
      {/* 1. Left Sidebar Navigation: All categories on the left side */}
      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        activeScenario={activeScenario}
        onSelectScenario={handleSelectScenario}
        scenarios={scenarios}
        activeAlertCount={activeAlertCount}
        postgresConnected={postgresConnected}
        toggleAiChat={() => setIsAiChatOpen(!isAiChatOpen)}
        isAiChatOpen={isAiChatOpen}
      />

      {/* 2. Right Side Main Content Container */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        {/* Top Control Bar with Breadcrumb and AI Chatbot Button */}
        <div className="px-6 py-2.5 bg-[#06192a]/80 border-b border-sky-900/40 flex items-center justify-between text-xs backdrop-blur-sm sticky top-0 z-30">
          <div className="flex items-center gap-2 font-mono">
            <span className="text-sky-400 font-semibold uppercase">{viewTitles[currentView]}</span>
            <span className="text-sky-800">•</span>
            <span className="text-slate-300">
              Active Batch: <strong className="text-sky-300">{activeBatch?.batchNumber || "BATCH-2026-D02"}</strong>
            </span>
            <span className="hidden md:inline text-sky-800">•</span>
            <span className="hidden md:inline px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800/80">
              Status: {activeBatch?.status || "QA Review Required"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAiChatOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold text-xs rounded-md shadow-sm transition"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>AI Chatbot</span>
            </button>
          </div>
        </div>

        {/* Main Body View Routing */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
          {currentView === "landing" && (
            <LandingView
              onNavigate={setCurrentView}
              onSelectScenario={handleSelectScenario}
              activeScenario={activeScenario}
            />
          )}

          {currentView === "command_center" && activeBatch && (
            <CommandCenterView
              batch={activeBatch}
              alerts={alerts}
              onNavigate={setCurrentView}
              onSelectScenario={handleSelectScenario}
              activeScenario={activeScenario}
            />
          )}

          {currentView === "reference_profile" && <ReferenceProfileView />}

          {currentView === "live_monitor" && activeBatch && (
            <LiveMonitorView
              batch={activeBatch}
              onNavigate={setCurrentView}
              onInspectTablet={handleInspectSpecificTablet}
            />
          )}

          {currentView === "batch_analyzer" && (
            <BatchAnalyzerView
              onBatchAnalyzed={(newBatch) => {
                setActiveBatch(newBatch);
                fetchData();
              }}
              onNavigate={setCurrentView}
            />
          )}

          {currentView === "tablet_inspector" && activeBatch && (
            <TabletInspectorView
              batch={activeBatch}
              selectedTabletInit={selectedTabletForInspection}
            />
          )}

          {currentView === "alert_center" && (
            <AlertCenterView
              alerts={alerts}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onEscalateAlert={handleEscalateAlert}
              onNavigate={setCurrentView}
            />
          )}

          {currentView === "deviation_investigation" && (
            <DeviationInvestigationView
              investigations={investigations}
              onRefreshInvestigations={fetchData}
            />
          )}

          {currentView === "capa_support" && (
            <CapaSupportView capaRecords={capaRecords} onRefreshCapa={fetchData} />
          )}

          {currentView === "patient_safety" && activeBatch && (
            <PatientSafetyView batch={activeBatch} />
          )}

          {currentView === "model_center" && <ModelCenterView />}

          {currentView === "audit_trail" && <AuditTrailView auditLog={auditLog} />}
        </main>

        {/* Footer */}
        <footer className="bg-[#051524] border-t border-sky-900/40 py-5 px-4 sm:px-6 lg:px-8 text-xs text-sky-400/70 flex flex-col sm:flex-row items-center justify-between gap-3 mt-auto">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sky-200">Ai cGMP Quality control</span>
            <span>•</span>
            <span>Ensuring Patient Safety</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-sky-300/80">
            <span>ICH Q8(R2) / Q9 / Q10</span>
            <span>21 CFR Part 11 Compliant</span>
          </div>
        </footer>
      </div>

      {/* AI Chatbot Drawer */}
      <AiChatbot
        isOpen={isAiChatOpen}
        onClose={() => setIsAiChatOpen(false)}
        activeBatch={activeBatch || undefined}
      />

      {/* Floating Action Button for AI Chatbot (renamed from copilot) */}
      {!isAiChatOpen && (
        <button
          onClick={() => setIsAiChatOpen(true)}
          aria-label="Open AI Chatbot"
          className="fixed bottom-6 right-6 z-30 px-4 py-3 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold rounded-full shadow-2xl transition transform hover:scale-105 flex items-center gap-2 border border-sky-200/40"
        >
          <Bot className="w-5 h-5" />
          <span className="text-xs font-mono">AI Chatbot</span>
        </button>
      )}
    </div>
  );
}
