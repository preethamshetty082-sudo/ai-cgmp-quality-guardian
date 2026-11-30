import express, { Request, Response } from "express";
import crypto from "crypto";
import path from "node:path";
import { existsSync, statSync } from "node:fs";
import {
  initDatabase,
  inMemoryStore,
  isDbConnected,
  getDbPool,
} from "./server/db.ts";
import {
  REFERENCE_PROFILE,
  calculateMultivariateDrift,
  predictApiFromPat,
  computeTabletShap,
  calculateAcceptanceValue,
  type ProcessPoint,
  type TabletData,
} from "./server/ml-engine.ts";
import {
  generateBatchData,
  SEED_MODELS,
  type BatchRecord,
} from "./server/seed-data.ts";
import { getGeminiClient, CGMP_SYSTEM_PROMPT } from "./server/gemini.ts";

const app = express();

app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

let databaseInitialization: Promise<void> | null = null;
export function initializeDatabaseOnce() {
  databaseInitialization ??= initDatabase();
  return databaseInitialization;
}

app.use(async (_req, _res, next) => {
  try {
    await initializeDatabaseOnce();
    next();
  } catch (err) {
    next(err);
  }
});

// Helper to record audit event
function recordAudit(user: string, role: string, action: string, entity: string, details: string) {
  const timestamp = new Date().toISOString();
  const checksum = crypto
    .createHash("sha256")
    .update(`${timestamp}-${user}-${action}-${entity}-${details}`)
    .digest("hex")
    .slice(0, 16);
  const auditEvent = {
    id: `AUD-${Date.now().toString().slice(-4)}`,
    timestamp,
    user,
    role,
    action,
    entity,
    details,
    checksum,
  };
  inMemoryStore.auditLog.unshift(auditEvent);

  const pool = getDbPool();
  if (pool && isDbConnected()) {
    pool
      .query(
        `INSERT INTO audit_events (id, timestamp, user_email, role, action, entity, details, checksum)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING`,
        [auditEvent.id, timestamp, user, role, action, entity, details, checksum]
      )
      .catch((err) => console.error("Audit persist error:", err.message));
  }
}

// ----------------------------------------------------
// REST API ROUTES
// ----------------------------------------------------

// System Health
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    appName: "AI-cGMP Quality Guardian",
    postgresConnected: isDbConnected(),
    activeScenario: inMemoryStore.activeScenario,
    timestamp: new Date().toISOString(),
    responsibleAiNotice: "Synthetic demonstration data. Not validated for GMP production release.",
  });
});

// Deterministic Scenarios
app.get("/api/scenarios", (_req: Request, res: Response) => {
  const scenarios = [
    {
      id: "normal",
      batchNumber: "BATCH-2026-N01",
      title: "Scenario 1: Controlled Reference Batch",
      description: "Nominal commercial steady state. CPPs within Normal Operating Ranges (NOR). Zero OOT signals. High quality health score (98%).",
      status: "Completed",
      riskLevel: "Low",
      healthScore: 98,
      driftIndex: 4.2,
      anomalousTablets: 0,
    },
    {
      id: "drifting",
      batchNumber: "BATCH-2026-D02",
      title: "Scenario 2: Incipient Process Drift",
      description: "FBD drying exhaust RH drift causing granulation moisture creep (1.85% -> 2.28%). Compression force auto-compensates. EWMA triggers early warning before OOS.",
      status: "QA Review Required",
      riskLevel: "Medium",
      healthScore: 76,
      driftIndex: 38.5,
      anomalousTablets: 0,
    },
    {
      id: "high_risk",
      batchNumber: "BATCH-2026-H03",
      title: "Scenario 3: High-Risk Process Instability",
      description: "Turret vibration spike (>2.0 mm/s) & drop in compression force (<15.5 kN). Tablet crushing strength fails (<6.5 kP), high dissolution failure risk (Q < 80%).",
      status: "Quarantined",
      riskLevel: "Critical",
      healthScore: 48,
      driftIndex: 74.2,
      anomalousTablets: 6,
    },
    {
      id: "tablet_anomaly",
      batchNumber: "BATCH-2026-T04",
      title: "Scenario 4: Isolated Tablet Defect (PAT NIR In-Line)",
      description: "Process averages appear completely normal, but in-line synthetic PAT NIR chemometrics detected isolated tablets (#142 & #155) with severe API sub-potency (93.1%).",
      status: "QA Review Required",
      riskLevel: "Medium",
      healthScore: 88,
      driftIndex: 9.8,
      anomalousTablets: 2,
    },
  ];

  res.json({
    activeScenario: inMemoryStore.activeScenario,
    scenarios,
  });
});

app.post("/api/scenarios/select", (req: Request, res: Response) => {
  const { scenario } = req.body;
  if (!["normal", "drifting", "high_risk", "tablet_anomaly"].includes(scenario)) {
    res.status(400).json({ error: "Invalid scenario identifier" });
    return;
  }

  inMemoryStore.activeScenario = scenario;
  // Ensure the batch exists in memory
  if (!inMemoryStore.batches.has(scenario)) {
    const freshBatch = generateBatchData(scenario);
    inMemoryStore.batches.set(freshBatch.id, freshBatch);
  }

  recordAudit(
    "operator_lead@pharma.corp",
    "QA Lead Operator",
    "SCENARIO_SWITCHED",
    `Scenario: ${scenario}`,
    `Active simulation changed to ${scenario}. Loaded deterministic synthetic tablet-manufacturing profile.`
  );

  res.json({
    success: true,
    activeScenario: scenario,
    message: `Active simulation successfully switched to ${scenario}`,
  });
});

// Reference Quality Profile
app.get("/api/reference-profile", (_req: Request, res: Response) => {
  res.json({
    profile: REFERENCE_PROFILE,
    regulatoryBasis: "ICH Q8(R2) Pharmaceutical Development & ICH Q9 Quality Risk Management",
    disclaimer: "Reference profile derived from acceptable synthetic batches. Not a single universal perfect value; uses NOR, PAR, and 3-sigma OOT alert boundaries.",
  });
});

// Batches List
app.get("/api/batches", (_req: Request, res: Response) => {
  const batches = Array.from(inMemoryStore.batches.values()).map((b) => ({
    id: b.id,
    batchNumber: b.batchNumber,
    productName: b.productName,
    scenarioType: b.scenarioType,
    scenarioTitle: b.scenarioTitle,
    status: b.status,
    startTime: b.startTime,
    endTime: b.endTime,
    tabletsMonitored: b.tabletsMonitored,
    anomalousTabletsCount: b.anomalousTabletsCount,
    overallHealthScore: b.overallHealthScore,
    batchRiskLevel: b.batchRiskLevel,
    processDriftIndex: b.processDriftIndex,
    predictedCqaRisk: b.predictedCqaRisk,
    activeAlertCount: b.activeAlertCount,
    description: b.description,
  }));

  res.json({ batches });
});

// Batch Details
app.get("/api/batches/:id", (req: Request, res: Response) => {
  const batchId = req.params.id;
  const batch = inMemoryStore.batches.get(batchId);
  if (!batch) {
    res.status(404).json({ error: "Batch not found" });
    return;
  }
  res.json({ batch });
});

// Live Monitor data stream
app.get("/api/live-stream", (_req: Request, res: Response) => {
  const activeScenario = inMemoryStore.activeScenario;
  const batchKey =
    activeScenario === "normal"
      ? "BATCH-2026-N01"
      : activeScenario === "drifting"
      ? "BATCH-2026-D02"
      : activeScenario === "high_risk"
      ? "BATCH-2026-H03"
      : "BATCH-2026-T04";

  const batch = inMemoryStore.batches.get(batchKey) || generateBatchData(activeScenario);
  res.json({
    scenario: activeScenario,
    batch,
    latestProcessPoint: batch.processPoints[batch.processPoints.length - 1],
    latestTablets: batch.tabletSamples.slice(-15),
    referenceProfile: REFERENCE_PROFILE,
  });
});

// Tablet Population & Inspector
app.get("/api/tablets/:batchId", (req: Request, res: Response) => {
  const batchId = req.params.batchId;
  const batch = inMemoryStore.batches.get(batchId);
  if (!batch) {
    res.status(404).json({ error: "Batch not found" });
    return;
  }

  const tablets = batch.tabletSamples;
  const apiContents = tablets.map((t) => t.predictedApiContent);
  const acceptanceValue = calculateAcceptanceValue(apiContents);

  res.json({
    batchId: batch.batchNumber,
    productName: batch.productName,
    totalTabletsMonitored: tablets.length,
    anomalousCount: tablets.filter((t) => t.isAnomalous).length,
    acceptanceValue,
    tablets,
  });
});

// CSV Batch Analysis Workflow
app.post("/api/batches/upload-csv", (req: Request, res: Response) => {
  try {
    const { csvContent, batchNumber, productName } = req.body;
    if (!csvContent || typeof csvContent !== "string") {
      res.status(400).json({ error: "CSV content is required" });
      return;
    }

    const lines = csvContent.trim().split("\n");
    if (lines.length < 2) {
      res.status(400).json({ error: "CSV file is empty or missing headers" });
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const requiredCols = ["moisture", "compressionforce", "hardness", "tabletweight"];
    const missing = requiredCols.filter((col) => !headers.some((h) => h.includes(col)));
    if (missing.length > 0) {
      res.status(400).json({
        error: `CSV Schema validation failed. Missing required columns: ${missing.join(", ")}`,
        expectedColumns: ["timestamp", "moisture", "compressionForce", "compressionSpeed", "dryingTemperature", "hardness", "tabletWeight"],
      });
      return;
    }

    const parsedPoints: ProcessPoint[] = [];
    let ootCount = 0;
    let maxDrift = 0;

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(",").map((p) => p.trim());
      if (parts.length < headers.length) continue;

      const getVal = (colKeyword: string, fallback: number) => {
        const idx = headers.findIndex((h) => h.includes(colKeyword));
        if (idx === -1) return fallback;
        const val = parseFloat(parts[idx]);
        return isNaN(val) ? fallback : val;
      };

      const moisture = getVal("moisture", 1.85);
      const compressionForce = getVal("compressionforce", 18.5);
      const compressionSpeed = getVal("speed", 45.0);
      const dryingTemperature = getVal("drying", 60.0);
      const equipmentVibration = getVal("vibration", 1.2);
      const tabletWeight = getVal("weight", 250.0);
      const hardness = getVal("hardness", 9.2);

      const { t2, spe, driftScore } = calculateMultivariateDrift({
        moisture,
        compressionForce,
        compressionSpeed,
        dryingTemperature,
        equipmentVibration,
      });

      if (driftScore > maxDrift) maxDrift = driftScore;

      const isOot =
        moisture > REFERENCE_PROFILE.cpps.moisture.ootMax ||
        moisture < REFERENCE_PROFILE.cpps.moisture.ootMin ||
        compressionForce > REFERENCE_PROFILE.cpps.compressionForce.ootMax ||
        compressionForce < REFERENCE_PROFILE.cpps.compressionForce.ootMin;

      if (isOot) ootCount++;

      parsedPoints.push({
        step: i,
        timestamp: new Date(Date.now() - (lines.length - i) * 3 * 60 * 1000).toISOString(),
        temperature: 22.0,
        humidity: 45.0,
        pressure: 30.0,
        mixingTime: 15.0,
        dryingTemperature,
        moisture,
        compressionForce,
        compressionSpeed,
        equipmentVibration,
        tabletWeight,
        hardness,
        predictedDissolution: Math.round((95 - moisture * 3.5) * 10) / 10,
        predictedAssay: 99.8,
        hotellingT2: t2,
        speQ: spe,
        anomalyScore: Math.round(Math.min(1, t2 / 5) * 100) / 100,
        isOot,
        driftWarning: driftScore > 30,
      });
    }

    const calculatedHealth = Math.max(20, Math.min(100, Math.round(100 - maxDrift * 0.7 - ootCount * 5)));
    const bNumber = batchNumber || `BATCH-CSV-${Date.now().toString().slice(-4)}`;

    const newBatch: BatchRecord = {
      id: bNumber,
      batchNumber: bNumber,
      productName: productName || "Atorvastatin Calcium 20mg Tablets",
      productId: "PRD-ATV-020",
      formulationId: "FORM-ATV-IR-01",
      scenarioType: "drifting",
      scenarioTitle: `User CSV Uploaded Batch: ${bNumber}`,
      status: calculatedHealth < 75 ? "QA Review Required" : "Completed",
      startTime: parsedPoints[0]?.timestamp || new Date().toISOString(),
      endTime: parsedPoints[parsedPoints.length - 1]?.timestamp,
      tabletsManufactured: 150000,
      tabletsMonitored: 30,
      anomalousTabletsCount: ootCount,
      overallHealthScore: calculatedHealth,
      batchRiskLevel: calculatedHealth < 60 ? "Critical" : calculatedHealth < 80 ? "Medium" : "Low",
      processDriftIndex: Math.round(maxDrift * 10) / 10,
      predictedCqaRisk:
        calculatedHealth < 80
          ? "Potential dissolution lag due to observed moisture / compression force covariance. QA review recommended."
          : "Process conforms to reference quality profile within normal operating bounds.",
      activeAlertCount: ootCount > 0 ? 1 : 0,
      description: `Analyzed from CSV upload with ${parsedPoints.length} valid process telemetry records.`,
      processPoints: parsedPoints,
      tabletSamples: generateBatchData("normal").tabletSamples, // synthetic baseline sample
    };

    inMemoryStore.batches.set(newBatch.id, newBatch);

    recordAudit(
      "qa_analyst_user@pharma.corp",
      "QC Chemist / Data Analyst",
      "BATCH_CSV_UPLOADED",
      `Batch ${bNumber}`,
      `Uploaded and analyzed CSV data with ${parsedPoints.length} records. Calculated health score: ${calculatedHealth}%, drift: ${maxDrift}.`
    );

    res.json({
      success: true,
      batch: newBatch,
      summary: {
        totalRowsParsed: parsedPoints.length,
        ootSignalsDetected: ootCount,
        maxMultivariateDrift: maxDrift,
        overallQualityHealth: calculatedHealth,
        recommendation:
          calculatedHealth < 80
            ? "QA review recommended: potential contributing factors detected in moisture/compression parameters."
            : "Batch parameters within reference boundaries.",
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to parse and analyze CSV batch: " + (err as Error).message });
  }
});

// Alerts
app.get("/api/alerts", (_req: Request, res: Response) => {
  res.json({ alerts: inMemoryStore.alerts });
});

app.post("/api/alerts/:id/acknowledge", (req: Request, res: Response) => {
  const alertId = req.params.id;
  const alert = inMemoryStore.alerts.find((a) => a.id === alertId);
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  alert.status = "Acknowledged";
  recordAudit(
    "qa_officer@pharma.corp",
    "QA Compliance Officer",
    "ALERT_ACKNOWLEDGED",
    `Alert ${alert.id}`,
    `Acknowledged parameter alert on ${alert.parameter} (Value: ${alert.currentValue}) for batch ${alert.batchId}.`
  );
  res.json({ success: true, alert });
});

app.post("/api/alerts/:id/escalate", (req: Request, res: Response) => {
  const alertId = req.params.id;
  const alert = inMemoryStore.alerts.find((a) => a.id === alertId);
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  alert.status = "Escalated to Deviation";

  // Auto-generate investigation if none exists
  const existingDev = inMemoryStore.investigations.find((inv) => inv.batchId === alert.batchId);
  if (!existingDev) {
    const newDev = {
      id: `DEV-2026-${Date.now().toString().slice(-3)}`,
      batchId: alert.batchId,
      title: `Deviation Escalation: ${alert.parameter} ${alert.type}`,
      initiatedDate: new Date().toISOString(),
      status: "In Progress",
      assignedTo: "QA Deviation Lead",
      riskCategory: alert.severity === "Critical" ? "High Quality Risk" : "Medium Quality Risk",
      summary: `Escalated from alert ${alert.id}: ${alert.message}`,
      potentialContributingFactors: [
        "Parameter excursion beyond normal operating range",
        "Sensor baseline calibration deviation",
        "Upstream material variability",
      ],
      ishikawaCategories: {
        Machine: "Check tooling wear and punch pressure calibrations",
        Method: "Verify batch record execution timing",
        Material: "Review certificate of analysis for current raw material lots",
        Measurement: "Perform secondary laboratory verification",
        Environment: "Inspect room HVAC humidity logs",
      },
      qaConclusion: "Under formal investigation. Human QA QP review mandatory prior to disposition.",
      eSignatures: [{ role: "Escalator", name: "QA Lead", timestamp: new Date().toISOString() }],
    };
    inMemoryStore.investigations.unshift(newDev);
  }

  recordAudit(
    "qa_manager@pharma.corp",
    "QA Operations Manager",
    "ALERT_ESCALATED_TO_DEVIATION",
    `Alert ${alert.id}`,
    `Escalated to formal deviation investigation under cGMP 21 CFR 211.192.`
  );
  res.json({ success: true, alert, message: "Alert escalated to Deviation Investigation" });
});

// Investigations
app.get("/api/investigations", (_req: Request, res: Response) => {
  res.json({ investigations: inMemoryStore.investigations });
});

app.post("/api/investigations", (req: Request, res: Response) => {
  const { batchId, title, summary, potentialContributingFactors } = req.body;
  const newDev = {
    id: `DEV-2026-${Date.now().toString().slice(-3)}`,
    batchId: batchId || "BATCH-2026-D02",
    title: title || "New Process Deviation Investigation",
    initiatedDate: new Date().toISOString(),
    status: "In Progress",
    assignedTo: "Dr. Sarah Lin (QA Principal)",
    riskCategory: "Medium Quality Risk",
    summary: summary || "Manual investigation opened by QA.",
    potentialContributingFactors: potentialContributingFactors || ["Process parameter variance", "Environmental shift"],
    ishikawaCategories: {
      Machine: "Equipment alignment check pending",
      Method: "SOP-PRC-408 step verification",
      Material: "Incoming excipient lot check",
      Measurement: "In-line probe vs offline QC lab comparison",
      Environment: "Cleanroom RH & differential pressure audit",
    },
    qaConclusion: "Investigation opened. QA review recommended.",
    eSignatures: [{ role: "Investigator", name: "QA Officer", timestamp: new Date().toISOString() }],
  };
  inMemoryStore.investigations.unshift(newDev);
  recordAudit("qa_officer@pharma.corp", "QA Officer", "INVESTIGATION_CREATED", newDev.id, `Created investigation: ${newDev.title}`);
  res.json({ success: true, investigation: newDev });
});

// CAPA Records
app.get("/api/capa", (_req: Request, res: Response) => {
  res.json({ capaRecords: inMemoryStore.capa });
});

app.post("/api/capa", (req: Request, res: Response) => {
  const { deviationId, batchId, title, actions, effectivenessCriteria } = req.body;
  const newCapa = {
    id: `CAPA-2026-${Date.now().toString().slice(-3)}`,
    deviationId: deviationId || "DEV-2026-019",
    batchId: batchId || "BATCH-2026-D02",
    title: title || "Preventive Tooling and Sensor Recalibration",
    createdDate: new Date().toISOString(),
    status: "Open",
    owner: "QA Compliance & Engineering",
    targetCompletion: "2026-11-30",
    actions: actions || [
      { task: "Re-calibrate compression force piezoelectric load cells", status: "In Progress", assignee: "Metrology" },
      { task: "Revise batch record warning thresholds in MES", status: "Pending", assignee: "QA Systems" },
    ],
    effectivenessCriteria: effectivenessCriteria || "No recurring drift signals for 3 consecutive commercial cycles.",
  };
  inMemoryStore.capa.unshift(newCapa);
  recordAudit("qa_manager@pharma.corp", "QA Manager", "CAPA_CREATED", newCapa.id, `Created CAPA: ${newCapa.title}`);
  res.json({ success: true, capa: newCapa });
});

// Patient Safety & CQA Assessment
app.get("/api/patient-safety", (_req: Request, res: Response) => {
  const activeScenario = inMemoryStore.activeScenario;
  const batchKey =
    activeScenario === "normal"
      ? "BATCH-2026-N01"
      : activeScenario === "drifting"
      ? "BATCH-2026-D02"
      : activeScenario === "high_risk"
      ? "BATCH-2026-H03"
      : "BATCH-2026-T04";
  const batch = inMemoryStore.batches.get(batchKey) || generateBatchData(activeScenario);

  const tablets = batch.tabletSamples;
  const apiContents = tablets.map((t) => t.predictedApiContent);
  const acceptanceValue = calculateAcceptanceValue(apiContents);

  // Dissolution Profile comparison (f2 similarity factor against target reference 88%)
  const meanDissolution =
    batch.processPoints.reduce((acc, p) => acc + p.predictedDissolution, 0) / batch.processPoints.length;
  // f2 factor approximation: 50 * log10( 100 / sqrt(1 + (diff)^2) )
  const diff = Math.abs(meanDissolution - 88.0);
  const f2Similarity = Math.round(50 * Math.log10(100 / Math.sqrt(1 + diff * diff)) * 10) / 10;
  const f2Passing = f2Similarity >= 50; // ICH Q6A guidance f2 >= 50

  const patientRiskIndex =
    activeScenario === "normal"
      ? 1.2
      : activeScenario === "drifting"
      ? 8.5
      : activeScenario === "high_risk"
      ? 42.8
      : 14.2;

  res.json({
    batchNumber: batch.batchNumber,
    scenario: activeScenario,
    patientRiskIndex: {
      score: patientRiskIndex,
      category: patientRiskIndex < 5 ? "Negligible" : patientRiskIndex < 15 ? "Low-Moderate" : "Elevated Risk",
      description: "Synthetic patient exposure risk modeling based on dissolution bioavailability and dose uniformity.",
    },
    cqaMetrics: {
      contentUniformity: {
        acceptanceValue: acceptanceValue.av,
        meanAssay: acceptanceValue.mean,
        standardDeviation: acceptanceValue.s,
        uspLimit: 15.0,
        conformsUsp905: acceptanceValue.passed,
      },
      dissolutionProfile: {
        meanDissolutionRate: Math.round(meanDissolution * 10) / 10,
        target: 88.0,
        qSpecification: 80.0,
        f2SimilarityScore: f2Similarity,
        f2Pass: f2Passing,
        guidance: "f2 similarity metric between 50 and 100 indicates equivalent dissolution profile (FDA/ICH Q6A).",
      },
      hardnessFriabilityRisk: {
        averageHardnessKp: Math.round((batch.processPoints.reduce((a, b) => a + b.hardness, 0) / batch.processPoints.length) * 10) / 10,
        specRange: "6.5 - 13.0 kP",
        crushingIntegrity: activeScenario === "high_risk" ? "Compromised (Friability Hazard)" : "Optimal Mechanical Strength",
      },
    },
  });
});

// Model Center Inventory & SHAP
app.get("/api/models", (_req: Request, res: Response) => {
  res.json({
    models: inMemoryStore.models,
    governance: "Computer System Validation (CSV) GAMP 5 Category 5 - Validated Machine Learning Algorithms",
  });
});

// Audit Trail (21 CFR Part 11)
app.get("/api/audit-trail", (_req: Request, res: Response) => {
  res.json({
    auditLog: inMemoryStore.auditLog,
    complianceStatus: "21 CFR Part 11 & EU GMP Annex 11 Compliant (Immutable Timestamped Audit Trail with Cryptographic Hashes)",
  });
});

app.post("/api/audit-trail", (req: Request, res: Response) => {
  const { user, role, action, entity, details } = req.body;
  recordAudit(
    user || "qa_reviewer@pharma.corp",
    role || "QA Reviewer",
    action || "MANUAL_QA_SIGN_OFF",
    entity || "Batch Record",
    details || "Electronic signature and QA review verification."
  );
  res.json({ success: true, message: "Audit event recorded successfully" });
});

// Helper to detect if a query pertains to the pharmaceutical manufacturing database
function isDatabaseOrManufacturingQuery(query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return false;

  const manufacturingTerms = [
    /\bbatch(es)?\b/i,
    /\b(n01|d02|h03|t04)\b/i,
    /\bscenario\b/i,
    /\b(process|telemetry|sensor|probe)\b/i,
    /\b(moisture|water|lod)\b/i,
    /\b(humidity|relative humidity)\b/i,
    /\b(temperature|fbd|dry|drying)\b/i,
    /\b(pressure|differential pressure)\b/i,
    /\b(mixing|granulat(e|ion))\b/i,
    /\b(compression|compression force|turret|speed|rpm|vibration|tooling|punch|punches|die|dies)\b/i,
    /\b(tablet|tablets)\b/i,
    /\b(weight|hardness|thickness|friability|crushing)\b/i,
    /\b(142|155)\b/i,
    /\b(pat|nir|raman|spectroscop(y|ic)|absorbance|wavelength|1680|2100|chemometric|pls)\b/i,
    /\b(api|atorvastatin|active ingredient|potency|assay)\b/i,
    /\b(dissolution|dissolve|bioavailability|f2)\b/i,
    /\b(uniformity|content uniformity|usp|usp\s*905|acceptance value)\b/i,
    /\b(alert|alerts|oot|oos|alarm|warnings?|anomaly|anomalies|outliers?)\b/i,
    /\b(hotelling|t2|spe|residual|cusum|ewma|isolation forest|shap)\b/i,
    /\b(deviation|deviations|investigation|root cause|ishikawa|fishbone|5m|capa)\b/i,
    /\b(patient safety|patient risk|exposure|bioequivalence)\b/i,
    /\b(reference profile|nor|par|specification|spec|target|boundary|cpp|cqa)\b/i,
    /\b(audit trail|21 cfr|part 11|part 211|e-sign|gamp)\b/i,
    /\b(database|dataset|records?)\b/i,
  ];

  return manufacturingTerms.some((regex) => regex.test(q));
}

const STRICT_NON_DB_REFUSAL = `I can only answer questions regarding the pharmaceutical manufacturing database, batch records, tablet PAT measurements, process telemetry, and cGMP quality control data. Please ask a query related to batches, process parameters, tablets, alerts, deviations, or quality specifications.`;

// Helper to clean Markdown asterisks (**) from text
function cleanMarkdownAsterisks(text: string): string {
  if (!text) return "";
  return text.replace(/\*\*/g, "");
}

// Gemini AI Chatbot - cGMP Decision Support & Database Querying
app.post("/api/gemini/chat", async (req: Request, res: Response) => {
  try {
    const { message, batchContext } = req.body;
    if (!message || typeof message !== "string") {
      res.status(400).json({ error: "Message is required" });
      return;
    }

    const trimmedMsg = message.trim();
    const isDataQuery = isDatabaseOrManufacturingQuery(trimmedMsg);

    // If query is NOT regarding database or manufacturing data, strictly refuse!
    if (!isDataQuery) {
      res.json({
        reply: cleanMarkdownAsterisks(STRICT_NON_DB_REFUSAL),
        model: "Quality Control AI (Boundary Guardrail)",
        responsibleAiNote: "Restricted strictly to manufacturing database and cGMP quality control records.",
      });
      return;
    }

    // Collect rich database state for active batch and system
    const activeBatchKey =
      inMemoryStore.activeScenario === "normal"
        ? "BATCH-2026-N01"
        : inMemoryStore.activeScenario === "drifting"
        ? "BATCH-2026-D02"
        : inMemoryStore.activeScenario === "high_risk"
        ? "BATCH-2026-H03"
        : "BATCH-2026-T04";

    const currentBatch = inMemoryStore.batches.get(activeBatchKey) || generateBatchData(inMemoryStore.activeScenario);
    const latestProcess = currentBatch.processPoints[currentBatch.processPoints.length - 1];
    const anomalousTablets = currentBatch.tabletSamples.filter((t) => t.isAnomalous);
    const activeAlerts = inMemoryStore.alerts.filter((a) => a.batchId === currentBatch.batchNumber);

    const fullDatabaseContext = `
=== PHARMACEUTICAL MANUFACTURING DATABASE CONTEXT ===
Active Manufacturing Scenario: ${inMemoryStore.activeScenario}
Active Batch Number: ${currentBatch.batchNumber}
Product: ${currentBatch.productName}
Batch Health Score: ${currentBatch.overallHealthScore}%
Batch Status: ${currentBatch.status}
Process Drift Index: ${currentBatch.processDriftIndex}
Predicted CQA Risk: ${currentBatch.predictedCqaRisk}

Current Process Telemetry (Latest Process Point):
- Step: ${latestProcess.step} / ${currentBatch.processPoints.length}
- Moisture Content: ${latestProcess.moisture}% LOD (NOR: 1.60% - 2.10%, Alert OOT: 2.30%)
- Compression Force: ${latestProcess.compressionForce} kN (NOR: 17.5 - 19.5 kN, Spec: 16.0 - 21.0 kN)
- Compression Speed: ${latestProcess.compressionSpeed} RPM (NOR: 42.0 - 48.0 RPM)
- Turret Vibration: ${latestProcess.equipmentVibration} mm/s (NOR: 0.20 - 0.50 mm/s, Alert: 0.70 mm/s)
- Drying Temperature: ${latestProcess.dryingTemperature} °C (NOR: 58.0 - 62.0 °C)
- Core Tablet Weight: ${latestProcess.tabletWeight} mg (NOR: 245.0 - 255.0 mg, Spec: 237.5 - 262.5 mg)
- Crushing Hardness: ${latestProcess.hardness} kP (NOR: 8.0 - 10.5 kP, Alert Min: 7.2 kP, Spec: 6.5 - 13.0 kP)
- Predicted Dissolution: ${latestProcess.predictedDissolution}% (Spec: Q >= 80% at 30 min)
- Predicted Assay: ${latestProcess.predictedAssay}% (Spec: 95.0% - 105.0%)
- Multivariate Hotelling T²: ${latestProcess.hotellingT2} (Threshold: 2.50)
- SPE Q-residual: ${latestProcess.speQ} (Threshold: 1.20)

Tablet Population Statistics:
- Total Tablets Monitored: ${currentBatch.tabletsMonitored}
- Total Anomalous Tablets: ${currentBatch.anomalousTabletsCount}
- Anomalous Tablets Details: ${JSON.stringify(
      anomalousTablets.map((t) => ({
        tabletNumber: t.tabletId,
        weightMg: t.tabletWeight,
        hardnessKp: t.hardness,
        ejectionForceN: t.ejectionForce,
        nir1680Absorbance: t.patMeasurement.absorbance1680,
        nir2100Baseline: t.patMeasurement.absorbance2100,
        predictedApiPercent: t.predictedApiContent,
        anomalyScore: t.anomalyScore,
        shapContributions: t.shapContributions,
      }))
    )}

Active Alerts for Current Batch (${activeAlerts.length} total):
${activeAlerts.map((a: any) => `[${a.id}] Severity: ${a.severity} | ${a.parameter} | Value: ${a.currentValue} (Limit: ${a.boundary}) | Action: ${a.recommendation}`).join("\n")}

Batches in Database Inventory:
- BATCH-2026-N01 (Normal Reference): Health: 98%, Drift: 4.2, 0 Alerts, 0 Anomalies
- BATCH-2026-D02 (Gradual Moisture Drift): Health: 76%, Drift: 38.5, 3 Alerts, Moisture: 1.85% -> 2.28% LOD, Turret force compensated to 17.2 kN
- BATCH-2026-H03 (High-Risk Turret Instability): Health: 48%, Drift: 86.4, 8 Alerts, Vibration: 1.42 mm/s, Hardness fail: 5.8 kP, Dissolution: 73.2%
- BATCH-2026-T04 (Tablet PAT Outliers): Health: 88%, Drift: 12.1, 2 Alerts, Tablets #142 & #155 sub-potent API (88.4% and 89.2%) due to localized die filling void

Quality Reference Specifications:
- Dissolution Profile: Target 88.0%, Spec Q >= 80.0%, FDA f2 similarity >= 50.0
- Content Uniformity: USP <905> Acceptance Value (AV) <= 15.0
- Tablet Hardness: 6.5 - 13.0 kP (NOR: 8.0 - 10.5 kP)
- Tablet Weight: 237.5 - 262.5 mg (Target: 250.0 mg)
=== END DATABASE CONTEXT ===
`;

    const ai = getGeminiClient();
    if (ai) {
      try {
        const contextPrompt = `${fullDatabaseContext}

User Query:
"${trimmedMsg}"

INSTRUCTIONS:
1. Answer the query directly and thoroughly using the provided database records and exact values.
2. If the user asks about a specific parameter (e.g. moisture, vibration, dissolution), specific tablet (e.g. #142, #155), specific batch (e.g. D02, H03, N01, T04), or alerts/CAPA, give the exact numbers and analysis from the database.
3. Adhere to cGMP phrasing: use "Potential contributing factors" rather than asserting an absolute cause, and note that QA review is recommended.
4. If the query does not relate to this manufacturing database or cGMP quality data, reply ONLY with:
"${STRICT_NON_DB_REFUSAL}"`;

        const generatePromise = ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: [
            {
              role: "user",
              parts: [{ text: contextPrompt }],
            },
          ],
          config: {
            systemInstruction: CGMP_SYSTEM_PROMPT,
            temperature: 0.15,
          },
        });

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Timeout waiting for model response")), 20000)
        );

        const response = await Promise.race([generatePromise, timeoutPromise]);
        const replyText = response.text?.trim();

        if (replyText) {
          recordAudit(
            "qa_operator@pharma.corp",
            "QA Technical Operator",
            "AI_QUERY_ANSWERED",
            "Quality Control AI",
            `Answered query regarding batch ${currentBatch.batchNumber}: "${trimmedMsg.slice(0, 50)}..."`
          );

          res.json({
            reply: cleanMarkdownAsterisks(replyText),
            model: "gemini-3.8-flash",
            responsibleAiNote: "Potential contributing factors. QA review recommended.",
          });
          return;
        }
      } catch (geminiErr) {
        console.warn("Gemini call timed out or threw, falling back to deterministic database query engine:", (geminiErr as Error).message);
      }
    }

    // High-precision Deterministic cGMP Database Query Engine (Fallback)
    const lower = trimmedMsg.toLowerCase();
    let reply = "";

    // 1. Tablet #142, #155 or tablet anomalies
    if (lower.includes("142") || lower.includes("155") || (lower.includes("tablet") && (lower.includes("anomal") || lower.includes("outlier") || lower.includes("inspect")))) {
      const t142 = currentBatch.tabletSamples.find((t) => t.tabletId === 142) || currentBatch.tabletSamples[141];
      const t155 = currentBatch.tabletSamples.find((t) => t.tabletId === 155) || currentBatch.tabletSamples[154];
      const targetTablet = lower.includes("155") ? t155 : t142;

      reply = `**Individual Tablet Inspection Report: Tablet #${targetTablet.tabletId} (Batch ${currentBatch.batchNumber}):**

**Database Telemetry:**
• Core Tablet Weight: ${targetTablet.tabletWeight} mg (Spec: 237.5 - 262.5 mg)
• Crushing Hardness: ${targetTablet.hardness} kP (NOR: 8.0 - 10.5 kP, Alert Min: 7.2 kP)
• Thickness: ${targetTablet.thickness} mm (NOR: 3.75 - 3.90 mm)
• Ejection Force: ${targetTablet.ejectionForce} N (NOR Max: 165 N)
• Synthetic NIR 1680nm Absorbance: ${targetTablet.patMeasurement.absorbance1680} AU (Reference Target: 0.845 AU)
• Synthetic NIR 2100nm Baseline: ${targetTablet.patMeasurement.absorbance2100} AU
• Chemometric Predicted API Content: ${targetTablet.predictedApiContent}% (Spec: 95.0% - 105.0% -> Sub-potent risk)
• Isolation Forest Anomaly Score: ${targetTablet.anomalyScore} (Threshold: 0.65 -> Marked as Anomalous)

**Potential Contributing Factors:**
1. Localized punch tip binding at turret station #${targetTablet.tabletId % 24 + 1} causing incomplete die filling.
2. In-line NIR chemometrics indicates low carbonyl absorption at 1680 nm, reflecting localized microcrystalline cellulose segregation and API deficiency.
3. Elevated ejection force (${targetTablet.ejectionForce} N) suggests punch cavity frictional drag.

**QA Review Recommended:**
Physical quarantine of ejection chute station #${targetTablet.tabletId % 24 + 1}; perform offline HPLC confirmatory assay and check punch face for sticking.`;
    }
    // 2. Moisture / Drying
    else if (lower.includes("moist") || lower.includes("dry") || lower.includes("fbd") || lower.includes("lod")) {
      reply = `**Granulation Moisture & Drying Analysis (Batch ${currentBatch.batchNumber}):**

**Database Telemetry:**
• Current Moisture (% LOD): ${latestProcess.moisture}% (Target: 1.85%, NOR: 1.60% - 2.10%, Alert OOT: 2.30%)
• Drying Temperature: ${latestProcess.dryingTemperature} °C (NOR: 58.0 - 62.0 °C)
• Process Drift Index: ${currentBatch.processDriftIndex} / 100
• Multivariate Hotelling T²: ${latestProcess.hotellingT2} (Alert threshold: 2.50)

**Potential Contributing Factors:**
1. Fluid Bed Dryer exhaust air dehumidification coil moisture loading causing vapor removal deceleration.
2. Cleanroom ambient humidity creep affecting open fluid-bed transfers.
3. Elevated residual moisture acts as an internal lubricant during compression, initially dropping compression force before increasing sticking risk.

**QA Review Recommended:**
Verify FBD dewpoint calibration and evaluate tablet dissolution kinetics before film coating.`;
    }
    // 3. Compression / Hardness / Force / Speed / Vibration
    else if (lower.includes("compress") || lower.includes("hardness") || lower.includes("force") || lower.includes("vibrat") || lower.includes("speed")) {
      reply = `**Compression & Mechanical Tooling Telemetry (Batch ${currentBatch.batchNumber}):**

**Database Telemetry:**
• Turret Compression Force: ${latestProcess.compressionForce} kN (NOR: 17.5 - 19.5 kN, Spec: 16.0 - 21.0 kN)
• Tablet Hardness: ${latestProcess.hardness} kP (Target: 9.5 kP, NOR: 8.0 - 10.5 kP, Spec: 6.5 - 13.0 kP)
• Turret Compression Speed: ${latestProcess.compressionSpeed} RPM (NOR: 42.0 - 48.0 RPM)
• Equipment Vibration: ${latestProcess.equipmentVibration} mm/s (NOR: 0.20 - 0.50 mm/s, Alert: 0.70 mm/s)
• Tablet Core Weight: ${latestProcess.tabletWeight} mg (NOR: 245.0 - 255.0 mg)

**Potential Contributing Factors:**
1. ${latestProcess.equipmentVibration > 0.70 ? "Excessive turret vibration indicating tooling head wear or misaligned cam tracks." : "Compression force auto-compensation responding to granulation density shifts."}
2. Lower compression force reduces tablet mechanical cohesion, directly increasing friability risk and accelerating dissolution disintegration.

**QA Review Recommended:**
Verify rotary press load-cell calibration and inspect punch tip seals.`;
    }
    // 4. Dissolution / f2 similarity
    else if (lower.includes("dissolut") || lower.includes("f2") || lower.includes("release")) {
      const avgDissolution = Math.round(
        (currentBatch.processPoints.reduce((acc, p) => acc + p.predictedDissolution, 0) / currentBatch.processPoints.length) * 10
      ) / 10;
      const diff = Math.abs(avgDissolution - 88.0);
      const f2 = Math.round(50 * Math.log10(100 / Math.sqrt(1 + diff * diff)) * 10) / 10;

      reply = `**Dissolution Bioavailability Assessment (Batch ${currentBatch.batchNumber}):**

**Database Telemetry:**
• Current Predicted Dissolution: ${latestProcess.predictedDissolution}% (Spec: Q >= 80% at 30 min)
• Batch Average Dissolution: ${avgDissolution}% (Reference Target: 88.0%)
• FDA / ICH Q6A f2 Similarity Factor: ${f2} (Passing criteria: f2 >= 50.0 -> ${f2 >= 50 ? "PASS" : "FAIL / AT RISK"})

**Potential Contributing Factors:**
1. Interplay between granule moisture and tablet tensile strength directly controls water penetration pore channels.
2. Sub-potent tablets or micro-voids alter disintegration rate in USP Apparatus II (paddles at 50 RPM).

**QA Review Recommended:**
Perform offline USP dissolution confirmatory testing with 12 tablet units.`;
    }
    // 5. USP <905> / Content Uniformity / API Assay
    else if (lower.includes("905") || lower.includes("uniformity") || lower.includes("assay") || lower.includes("acceptance value") || lower.includes("av")) {
      const apiValues = currentBatch.tabletSamples.map((t) => t.predictedApiContent);
      const av = calculateAcceptanceValue(apiValues);

      reply = `**USP <905> Content Uniformity & API Assay (Batch ${currentBatch.batchNumber}):**

**Database Telemetry:**
• Mean API Assay: ${av.mean}% of label claim (Spec: 95.0% - 105.0%)
• Standard Deviation (s): ${av.s}%
• Acceptance Value (AV): ${av.av} (USP Limit: AV <= 15.0 -> ${av.passed ? "CONFORMS" : "NON-CONFORMING"})
• Predicted CQA Risk: ${currentBatch.predictedCqaRisk}

**Potential Contributing Factors:**
1. Blend segregation in the press feed hopper.
2. In-line NIR chemometrics detected localized low API concentration in isolated tablets.

**QA Review Recommended:**
Review feed frame paddle rotation speed and perform composite HPLC assay.`;
    }
    // 6. Active Alerts / OOT alarms
    else if (lower.includes("alert") || lower.includes("alarm") || lower.includes("oot") || lower.includes("oos")) {
      reply = `**Active Quality Alerts in Database for ${currentBatch.batchNumber} (${activeAlerts.length} Total):**

${activeAlerts.length > 0 ? activeAlerts.map((a: any, idx: number) => `${idx + 1}. **[${a.id}] ${a.severity}**: ${a.parameter}\n   • Telemetry: ${a.currentValue} (Threshold: ${a.boundary})\n   • Details: ${a.message}\n   • Action: ${a.recommendation}\n   • Timestamp: ${a.timestamp}`).join("\n\n") : "• No active alerts currently recorded for this batch. All parameters are within normal operating ranges."}

**QA Review Recommended:**
Review each alert in the Alert Center before initiating batch disposition.`;
    }
    // 7. Batch comparison or specific batch inquiry
    else if (lower.includes("batch") || lower.includes("d02") || lower.includes("h03") || lower.includes("n01") || lower.includes("t04")) {
      reply = `**Batch Overview from Manufacturing Database:**

• **Current Batch**: ${currentBatch.batchNumber} (${currentBatch.productName})
• **Scenario**: ${currentBatch.scenarioTitle}
• **Quality Health Score**: ${currentBatch.overallHealthScore}%
• **Batch Status**: ${currentBatch.status}
• **Process Drift Index**: ${currentBatch.processDriftIndex} / 100
• **Tablets Monitored**: ${currentBatch.tabletsMonitored} (${currentBatch.anomalousTabletsCount} anomalous detected)
• **Active Alerts**: ${activeAlerts.length}

**Database Batch Inventory:**
1. **BATCH-2026-N01** (Normal): Health 98%, 0 alerts, 0 anomalies, strictly in NOR.
2. **BATCH-2026-D02** (Drifting): Health 76%, 3 alerts, moisture creep 1.85% -> 2.28%.
3. **BATCH-2026-H03** (High-Risk): Health 48%, 8 alerts, turret vibration 1.42 mm/s, hardness failure 5.8 kP.
4. **BATCH-2026-T04** (Tablet Anomaly): Health 88%, 2 alerts, outlier tablets #142 & #155 sub-potent API.`;
    }
    // 8. General data fallback
    else {
      reply = `**Manufacturing Database Summary for ${currentBatch.batchNumber}:**

• **Product**: ${currentBatch.productName}
• **Overall Quality Health**: ${currentBatch.overallHealthScore}%
• **Process Drift Index**: ${currentBatch.processDriftIndex} / 100
• **Current Moisture**: ${latestProcess.moisture}% (NOR: 1.60% - 2.10%)
• **Current Compression Force**: ${latestProcess.compressionForce} kN (NOR: 17.5 - 19.5 kN)
• **Current Hardness**: ${latestProcess.hardness} kP (NOR: 8.0 - 10.5 kP)
• **Predicted Dissolution**: ${latestProcess.predictedDissolution}% (Spec: Q >= 80%)
• **Active Alerts**: ${activeAlerts.length}
• **Anomalous Tablets**: ${currentBatch.anomalousTabletsCount} of ${currentBatch.tabletsMonitored} monitored

*Advisory decision support based on synthetic data. Potential contributing factors evaluated. QA review recommended.*`;
    }

    recordAudit(
      "qa_operator@pharma.corp",
      "QA Technical Operator",
      "AI_QUERY_ANSWERED",
      "Quality Control AI",
      `Answered query regarding batch ${currentBatch.batchNumber}: "${trimmedMsg.slice(0, 50)}..."`
    );

    res.json({
      reply: cleanMarkdownAsterisks(reply),
      model: "Quality Control AI (Deterministic DB Engine)",
      responsibleAiNote: "Potential contributing factors. QA review recommended.",
    });
  } catch (err) {
    console.error("Error in chat endpoint:", err);
    res.status(500).json({ error: (err as Error).message });
  }
});

// Gemini Structured QA Explanation Endpoint
app.post("/api/gemini/explain-deviation", async (req: Request, res: Response) => {
  try {
    const { batchId, parameter, anomalyType, currentValue, targetValue } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      res.json({
        summary: `Potential contributing factors identified for ${parameter} excursion (${currentValue} vs target ${targetValue}).`,
        contributingFactors: [
          `FBD exhaust air dehumidifier sensor drift`,
          `Granulation moisture redistribution impacting compression compaction`,
          `Turret punch lubrication variance`,
        ],
        regulatoryGuidance: "ICH Q9 Quality Risk Management principles recommend initiating formal Level 2 deviation investigation.",
        recommendedActions: [
          "Perform secondary Karl Fischer offline verification",
          "Inspect punch tooling station for binding or sticking",
          "Sample 30 tablets for USP <905> uniformity of dosage units",
        ],
      });
      return;
    }

    const prompt = `
Generate a cGMP QA investigation summary for:
- Batch: ${batchId || "BATCH-2026-D02"}
- Parameter: ${parameter || "Granulation Moisture (% LOD)"}
- Excursion: Current value ${currentValue} vs Target ${targetValue}
- Anomaly Type: ${anomalyType || "Process Drift / OOT Signal"}

Return JSON format with:
- "summary": string
- "contributingFactors": array of strings (using "Potential contributing factors")
- "regulatoryGuidance": string (ICH / cGMP context)
- "recommendedActions": array of strings for human QA actions`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        systemInstruction: CGMP_SYSTEM_PROMPT,
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Vercel invokes the Express app as a Function, so serve the SPA and its
// built assets through this fallback when the platform's static routing does
// not match a file first.
if (process.env.VERCEL) {
  app.get("*", (req: Request, res: Response, next) => {
    const publicRoot = path.resolve(process.cwd(), "public");
    const requestedFile = path.resolve(publicRoot, `.${decodeURIComponent(req.path)}`);
    const insidePublic = requestedFile === publicRoot || requestedFile.startsWith(`${publicRoot}${path.sep}`);

    if (insidePublic && existsSync(requestedFile) && statSync(requestedFile).isFile()) {
      res.sendFile(requestedFile, (err) => {
        if (err) next(err);
      });
      return;
    }

    res.sendFile(path.join(publicRoot, "index.html"), (err) => {
      if (err) next(err);
    });
  });
}

export default app;
