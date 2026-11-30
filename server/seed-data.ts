import {
  REFERENCE_PROFILE,
  calculateMultivariateDrift,
  predictApiFromPat,
  computeTabletShap,
  type ProcessPoint,
  type TabletData,
} from "./ml-engine.ts";

export interface BatchRecord {
  id: string;
  batchNumber: string;
  productName: string;
  productId: string;
  formulationId: string;
  scenarioType: "normal" | "drifting" | "high_risk" | "tablet_anomaly";
  scenarioTitle: string;
  status: "In Progress" | "Completed" | "QA Review Required" | "Quarantined";
  startTime: string;
  endTime?: string;
  tabletsManufactured: number;
  tabletsMonitored: number;
  anomalousTabletsCount: number;
  overallHealthScore: number; // 0-100
  batchRiskLevel: "Low" | "Medium" | "High" | "Critical";
  processDriftIndex: number; // 0-100
  predictedCqaRisk: string;
  activeAlertCount: number;
  description: string;
  processPoints: ProcessPoint[];
  tabletSamples: TabletData[];
}

export function generateBatchData(scenario: "normal" | "drifting" | "high_risk" | "tablet_anomaly"): BatchRecord {
  const now = Date.now();
  const processPoints: ProcessPoint[] = [];
  const tabletSamples: TabletData[] = [];

  let batchNumber = "BATCH-2026-N01";
  let scenarioTitle = "Scenario 1: Controlled Reference Batch";
  let status: BatchRecord["status"] = "Completed";
  let batchRiskLevel: BatchRecord["batchRiskLevel"] = "Low";
  let overallHealthScore = 98;
  let processDriftIndex = 4.2;
  let predictedCqaRisk = "Negligible risk. All CQAs conform to target distribution.";
  let desc = "Normal commercial run. Process parameters strictly within Normal Operating Ranges (NOR).";

  if (scenario === "drifting") {
    batchNumber = "BATCH-2026-D02";
    scenarioTitle = "Scenario 2: Incipient Process Drift (Moisture & Comp Force)";
    status = "QA Review Required";
    batchRiskLevel = "Medium";
    overallHealthScore = 76;
    processDriftIndex = 38.5;
    predictedCqaRisk = "Moderate dissolution latency risk if moisture creep continues.";
    desc = "Fluidized bed dryer exhaust humidity drift caused granulation moisture creep (1.85% -> 2.28%). Early warning triggered before OOS.";
  } else if (scenario === "high_risk") {
    batchNumber = "BATCH-2026-H03";
    scenarioTitle = "Scenario 3: High-Risk Process Instability";
    status = "Quarantined";
    batchRiskLevel = "Critical";
    overallHealthScore = 48;
    processDriftIndex = 74.2;
    predictedCqaRisk = "High risk of Dissolution failure (Q < 80% at 30 min) and low tablet crushing strength.";
    desc = "Turret tooling vibration spike coupled with insufficient compression force. Multi-parameter OOT alarm triggered.";
  } else if (scenario === "tablet_anomaly") {
    batchNumber = "BATCH-2026-T04";
    scenarioTitle = "Scenario 4: Isolated Tablet Defect (PAT NIR In-Line Detection)";
    status = "QA Review Required";
    batchRiskLevel = "Medium";
    overallHealthScore = 88;
    processDriftIndex = 9.8;
    predictedCqaRisk = "Bulk batch acceptable; 2 discrete tablets identified with localized density voids / sub-potent API.";
    desc = "Process level within normal ranges, but in-line synthetic PAT NIR chemometrics detected 2 sub-potent tablets.";
  }

  // Generate 25 process monitoring time points (e.g., every 5 min)
  for (let step = 1; step <= 25; step++) {
    const timestamp = new Date(now - (25 - step) * 5 * 60 * 1000).toISOString();
    let temp = 22.0 + (Math.sin(step) * 0.4);
    let humidity = 45.0 + (Math.cos(step) * 1.2);
    let pressure = 30.0 + (Math.sin(step * 0.5) * 1.5);
    let dryingTemp = 60.0 + (Math.cos(step * 0.8) * 0.6);
    let moisture = 1.85 + (Math.sin(step * 0.4) * 0.05);
    let compForce = 18.5 + (Math.cos(step * 0.3) * 0.2);
    let compSpeed = 45.0 + (Math.sin(step * 0.2) * 0.4);
    let vibration = 1.2 + (Math.cos(step * 0.5) * 0.1);
    let tabletWeight = 250.0 + (Math.sin(step) * 1.5);
    let hardness = 9.2 + (Math.cos(step) * 0.3);
    let predDissolution = 88.5 + (Math.sin(step * 0.7) * 1.2);
    let predAssay = 100.1 + (Math.cos(step * 0.5) * 0.4);

    if (scenario === "drifting") {
      // Step 1 to 12 normal, step 13+ starts drifting
      if (step > 10) {
        const driftFactor = (step - 10) / 15;
        moisture += driftFactor * 0.42; // increases towards 2.28%
        compForce += driftFactor * 2.3; // increases towards 20.8 kN
        dryingTemp -= driftFactor * 2.8; // drops slightly
        predDissolution -= driftFactor * 5.2; // dissolution slows down
        hardness += driftFactor * 1.8; // tablets get harder due to higher force
      }
    } else if (scenario === "high_risk") {
      if (step > 6) {
        const riskFactor = (step - 6) / 19;
        vibration += riskFactor * 1.1; // goes up to 2.3 mm/s
        compForce -= riskFactor * 3.2; // drops to 15.3 kN
        hardness -= riskFactor * 2.8; // drops to 6.4 kP (below spec)
        predDissolution -= riskFactor * 11.5; // drops to 77% (fails Q >= 80%)
        moisture += riskFactor * 0.55;
      }
    } else if (scenario === "tablet_anomaly") {
      // Process remains completely calm and normal
      temp += Math.sin(step) * 0.1;
      humidity += Math.cos(step) * 0.4;
    }

    const { t2, spe, driftScore } = calculateMultivariateDrift({
      moisture,
      compressionForce: compForce,
      compressionSpeed: compSpeed,
      dryingTemperature: dryingTemp,
      equipmentVibration: vibration,
    });

    const isOot =
      moisture > REFERENCE_PROFILE.cpps.moisture.ootMax ||
      moisture < REFERENCE_PROFILE.cpps.moisture.ootMin ||
      compForce > REFERENCE_PROFILE.cpps.compressionForce.ootMax ||
      compForce < REFERENCE_PROFILE.cpps.compressionForce.ootMin ||
      hardness < REFERENCE_PROFILE.cqas.hardness.ootMin;

    const driftWarning = t2 > 2.5 || spe > 0.8 || driftScore > 30;

    processPoints.push({
      step,
      timestamp,
      temperature: Math.round(temp * 10) / 10,
      humidity: Math.round(humidity * 10) / 10,
      pressure: Math.round(pressure * 10) / 10,
      mixingTime: 15.0,
      dryingTemperature: Math.round(dryingTemp * 10) / 10,
      moisture: Math.round(moisture * 100) / 100,
      compressionForce: Math.round(compForce * 10) / 10,
      compressionSpeed: Math.round(compSpeed * 10) / 10,
      equipmentVibration: Math.round(vibration * 100) / 100,
      tabletWeight: Math.round(tabletWeight * 10) / 10,
      hardness: Math.round(hardness * 10) / 10,
      predictedDissolution: Math.round(predDissolution * 10) / 10,
      predictedAssay: Math.round(predAssay * 10) / 10,
      hotellingT2: t2,
      speQ: spe,
      anomalyScore: Math.round(Math.min(1, (t2 / 6) + (spe / 3)) * 100) / 100,
      isOot,
      driftWarning,
    });
  }

  // Generate 60 synthetic individual tablet inspections
  let anomalousCount = 0;
  for (let i = 1; i <= 60; i++) {
    const tabletId = 100 + i;
    const timestamp = new Date(now - (60 - i) * 60 * 1000).toISOString();
    
    let weight = 250.0 + (Math.sin(i * 1.3) * 2.1) + ((i % 5 === 0 ? 0.8 : -0.5));
    let compForce = 18.5 + (Math.cos(i * 0.9) * 0.4);
    let ejectForce = 138.0 + (Math.sin(i * 0.6) * 8.0);
    let hardness = 9.2 + (Math.cos(i * 1.1) * 0.5);
    let thickness = 3.85 + (Math.sin(i * 0.8) * 0.03);

    let pat = {
      absorbance1150: 0.285 + (Math.sin(i * 0.4) * 0.008),
      absorbance1450: 0.412 + (Math.cos(i * 0.5) * 0.006),
      absorbance1680: 0.845 + (Math.sin(i * 0.7) * 0.012),
      absorbance2100: 0.520 + (Math.cos(i * 0.3) * 0.007),
      snvIndex: 1.01,
    };

    let isAnomalous = false;
    let anomalyScore = Math.round((0.08 + Math.abs(Math.sin(i * 2.1)) * 0.12) * 100) / 100;

    // In Scenario 4, tablet 142 and 219 are specific anomalous tablets!
    if (scenario === "tablet_anomaly" && (tabletId === 142 || tabletId === 155)) {
      isAnomalous = true;
      if (tabletId === 142) {
        // Sub-potent core void / excipient segregation
        pat.absorbance1680 = 0.722; // Very low API absorption
        pat.absorbance1150 = 0.335; // localized trapped moisture
        weight = 244.1;
        hardness = 7.1;
        ejectForce = 178;
        anomalyScore = 0.91;
      } else {
        // High ejection friction & high localized API hotspot
        pat.absorbance1680 = 0.965; // API hotspot
        pat.absorbance2100 = 0.460;
        hardness = 11.8;
        thickness = 3.71;
        ejectForce = 192;
        anomalyScore = 0.86;
      }
    } else if (scenario === "high_risk" && i > 40) {
      // Several tablets fail hardness/weight
      hardness = 6.4 + (i % 3) * 0.3;
      compForce = 15.2;
      anomalyScore = 0.78;
      isAnomalous = true;
    }

    const predictedApiContent = predictApiFromPat(pat);
    if (predictedApiContent < 95.0 || predictedApiContent > 105.0) {
      isAnomalous = true;
    }

    if (isAnomalous) anomalousCount++;

    const shapContributions = computeTabletShap({
      tabletWeight: weight,
      compressionForce: compForce,
      ejectionForce: ejectForce,
      hardness,
      thickness,
      predictedApiContent,
      patMeasurement: pat,
    });

    tabletSamples.push({
      tabletId,
      batchId: batchNumber,
      timestamp,
      tabletWeight: Math.round(weight * 10) / 10,
      compressionForce: Math.round(compForce * 10) / 10,
      ejectionForce: Math.round(ejectForce * 10) / 10,
      hardness: Math.round(hardness * 10) / 10,
      thickness: Math.round(thickness * 100) / 100,
      patMeasurement: {
        absorbance1150: Math.round(pat.absorbance1150 * 1000) / 1000,
        absorbance1450: Math.round(pat.absorbance1450 * 1000) / 1000,
        absorbance1680: Math.round(pat.absorbance1680 * 1000) / 1000,
        absorbance2100: Math.round(pat.absorbance2100 * 1000) / 1000,
        snvIndex: pat.snvIndex,
      },
      predictedApiContent,
      anomalyScore,
      isAnomalous,
      shapContributions,
      qaFlag: isAnomalous,
    });
  }

  return {
    id: batchNumber,
    batchNumber,
    productName: "Atorvastatin Calcium 20mg Tablets",
    productId: "PRD-ATV-020",
    formulationId: "FORM-ATV-IR-01",
    scenarioType: scenario,
    scenarioTitle,
    status,
    startTime: new Date(now - 125 * 60 * 1000).toISOString(),
    endTime: scenario === "normal" ? new Date(now).toISOString() : undefined,
    tabletsManufactured: 150000,
    tabletsMonitored: 60,
    anomalousTabletsCount: anomalousCount,
    overallHealthScore,
    batchRiskLevel,
    processDriftIndex,
    predictedCqaRisk,
    activeAlertCount: scenario === "normal" ? 0 : scenario === "drifting" ? 2 : scenario === "high_risk" ? 5 : 1,
    description: desc,
    processPoints,
    tabletSamples,
  };
}

export const SEED_ALERTS = [
  {
    id: "ALT-2026-081",
    batchId: "BATCH-2026-D02",
    timestamp: "2026-10-09T08:45:00Z",
    parameter: "Granulation Moisture (% LOD)",
    severity: "Major" as const,
    type: "Process Drift / OOT Signal",
    currentValue: 2.28,
    targetValue: 1.85,
    boundary: "OOT Max: 2.30% | Spec Max: 2.60%",
    status: "Active",
    message: "EWMA detector flagged consistent upward moisture drift across 6 consecutive timesteps. Potential impact on tablet dissolution rate.",
    recommendation: "Inspect FBD exhaust air dehumidifier filter; verify inlet air dewpoint sensor calibration.",
  },
  {
    id: "ALT-2026-082",
    batchId: "BATCH-2026-H03",
    timestamp: "2026-10-09T08:52:00Z",
    parameter: "Main Compression Force (kN)",
    severity: "Critical" as const,
    type: "Specification Boundary Hazard",
    currentValue: 15.3,
    targetValue: 18.5,
    boundary: "Spec Min: 15.0 kN",
    status: "Active",
    message: "Compression force dropped below 16.0 kN. Predicted crushing strength failure (kP < 7.0) with friability hazard.",
    recommendation: "Halt rotary press feeder. Perform physical sampling for friability and hardness verification.",
  },
  {
    id: "ALT-2026-083",
    batchId: "BATCH-2026-T04",
    timestamp: "2026-10-09T09:12:00Z",
    parameter: "In-Line PAT NIR 1680nm Band",
    severity: "Major" as const,
    type: "Individual Tablet Outlier",
    currentValue: 0.722,
    targetValue: 0.845,
    boundary: "Reference NIR Tolerance ± 0.080",
    status: "Active",
    message: "Tablet #142 exhibited severe negative absorption anomaly at 1680nm. Chemometric predicted API content: 93.1% (OOS risk).",
    recommendation: "Quarantine punch station #14 eject chute collection bin; evaluate punch tip adherence or feeder fill uniformity.",
  },
];

export const SEED_INVESTIGATIONS = [
  {
    id: "DEV-2026-019",
    batchId: "BATCH-2026-D02",
    title: "Granulation Moisture Creep & Turret Force Compensation Drift",
    initiatedDate: "2026-10-09T09:00:00Z",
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
    eSignatures: [
      { role: "Investigator", name: "Sarah Lin, Ph.D.", timestamp: "2026-10-09T09:05:00Z" }
    ],
  },
];

export const SEED_CAPA = [
  {
    id: "CAPA-2026-007",
    deviationId: "DEV-2026-019",
    batchId: "BATCH-2026-D02",
    title: "Implement Dual-Probe In-Line NIR Feedback for FBD Endpoint & Auto-Diverter",
    createdDate: "2026-10-09T09:15:00Z",
    status: "Open",
    owner: "Engineering & QA PAT Lead",
    targetCompletion: "2026-11-15",
    actions: [
      { task: "Install secondary redundant NIR optical probe in FBD bowl #2", status: "In Progress", assignee: "PAT Team" },
      { task: "Update SOP-PRC-408: define mandatory halt if EWMA drift persists for >10 min", status: "Pending Review", assignee: "QA Document Control" },
      { task: "Perform preventative maintenance check on cleanroom HVAC air handling unit AHU-04", status: "Completed", assignee: "Facilities Maintenance" },
    ],
    effectivenessCriteria: "Zero moisture-related OOT occurrences across 20 consecutive commercial validation batches.",
  },
];

export const SEED_AUDIT_LOG = [
  {
    id: "AUD-9901",
    timestamp: "2026-10-09T08:30:12Z",
    user: "operator_j_chen@pharma.corp",
    role: "Press Lead Operator",
    action: "BATCH_INITIATION",
    entity: "Batch BATCH-2026-D02",
    details: "Initiated commercial compression cycle on Fette 3090i turret press. Reference profile PRD-ATV-020 loaded.",
    checksum: "a4f89d0b67e331b2c4e8",
  },
  {
    id: "AUD-9902",
    timestamp: "2026-10-09T08:45:04Z",
    user: "system_guardian_ml",
    role: "Autonomous Quality Sentinel",
    action: "ALERT_GENERATED",
    entity: "Alert ALT-2026-081",
    details: "EWMA algorithm detected multi-step drift in Granulation Moisture. Hotelling T² reached 3.84 (> 2.50 limit).",
    checksum: "7c2e01a89b4f53dd1204",
  },
  {
    id: "AUD-9903",
    timestamp: "2026-10-09T09:00:22Z",
    user: "qa_principal_slin@pharma.corp",
    role: "QA Principal Officer",
    action: "INVESTIGATION_OPENED",
    entity: "Deviation DEV-2026-019",
    details: "Opened formal cGMP deviation investigation for BATCH-2026-D02 under 21 CFR Part 211.192.",
    checksum: "3e55dfbc12984a770e2a",
  },
  {
    id: "AUD-9904",
    timestamp: "2026-10-09T09:12:30Z",
    user: "system_pat_sentinel",
    role: "In-Line Chemometrics Engine",
    action: "TABLET_ANOMALY_FLAGGED",
    entity: "Tablet #142 (BATCH-2026-T04)",
    details: "In-line NIR spectrometer flagged tablet #142: predicted API content 93.1% (spec 95-105%). High ejection force 178N.",
    checksum: "99df4510bc287a118833",
  },
];

export const SEED_MODELS = [
  {
    id: "MOD-IF-24",
    name: "Isolation Forest Anomaly Classifier",
    version: "2.4.1",
    type: "Unsupervised Multivariate Outlier Detection",
    status: "Validated (IQ/OQ/PQ Certified)",
    trainedOn: "125,000 tablets across 45 validated commercial batches",
    metrics: { f1Score: 0.962, rocauc: 0.988, latencyMs: 2.4 },
    cppFeatures: ["compressionForce", "moisture", "hardness", "thickness", "tabletWeight", "ejectionForce"],
    regulatoryBasis: "ICH Q8(R2) Design Space Multivariate Boundary Verification",
  },
  {
    id: "MOD-PLS-18",
    name: "Chemometric Partial Least Squares (PLS) PAT Predictor",
    version: "1.8.0",
    type: "Chemometric NIR Spectral Regression",
    status: "Validated (USP <1119> / Ph. Eur. 2.2.40)",
    trainedOn: "8,500 NIR spectra calibrated against HPLC secondary reference standards",
    metrics: { rmseP: 0.62, rSquared: 0.978, latencyMs: 1.1 },
    cppFeatures: ["absorbance1150", "absorbance1450", "absorbance1680", "absorbance2100", "snvPreprocessed"],
    regulatoryBasis: "FDA Guidance for Industry: PAT — A Framework for Innovative Pharmaceutical Development",
  },
  {
    id: "MOD-CUSUM-31",
    name: "EWMA / CUSUM Statistical Process Drift Sentinel",
    version: "3.1.0",
    type: "Sequential Statistical Quality Control",
    status: "Active Monitoring",
    trainedOn: "Continuous moving-window baseline",
    metrics: { falseAlarmRate: "0.04%", avgRunLength: 420, latencyMs: 0.4 },
    cppFeatures: ["Hotelling T²", "SPE (Q-Residual)", "Loss on Drying Moisture", "Main Turret Force"],
    regulatoryBasis: "FDA Process Validation Guidance: Stage 3 Continued Process Verification",
  },
  {
    id: "MOD-SHAP-09",
    name: "TreeSHAP Local Explainability Attribution Engine",
    version: "0.9.4",
    type: "Additive Feature Attribution",
    status: "Active (Audit Trail Logged)",
    trainedOn: "Kernel & Tree-based Shapley value decomposition",
    metrics: { completeness: "100%", efficiency: "0.999", latencyMs: 3.8 },
    cppFeatures: ["All active CPPs and tablet mechanical attributes"],
    regulatoryBasis: "EU GMP Annex 11 / FDA GAMP 5 Explainable Quality Assurance",
  },
];
