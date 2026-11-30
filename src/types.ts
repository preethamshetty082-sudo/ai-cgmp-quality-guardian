export interface ProcessPoint {
  step: number;
  timestamp: string;
  temperature: number;
  humidity: number;
  pressure: number;
  mixingTime: number;
  dryingTemperature: number;
  moisture: number;
  compressionForce: number;
  compressionSpeed: number;
  equipmentVibration: number;
  tabletWeight: number;
  hardness: number;
  predictedDissolution: number;
  predictedAssay: number;
  hotellingT2: number;
  speQ: number;
  anomalyScore: number;
  isOot: boolean;
  driftWarning: boolean;
}

export interface TabletData {
  tabletId: number;
  batchId: string;
  timestamp: string;
  tabletWeight: number;
  compressionForce: number;
  ejectionForce: number;
  hardness: number;
  thickness: number;
  patMeasurement: {
    absorbance1150: number;
    absorbance1450: number;
    absorbance1680: number;
    absorbance2100: number;
    snvIndex: number;
  };
  predictedApiContent: number;
  anomalyScore: number;
  isAnomalous: boolean;
  shapContributions: {
    feature: string;
    shapValue: number;
    impact: "positive" | "negative";
  }[];
  qaFlag: boolean;
}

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
  overallHealthScore: number;
  batchRiskLevel: "Low" | "Medium" | "High" | "Critical";
  processDriftIndex: number;
  predictedCqaRisk: string;
  activeAlertCount: number;
  description: string;
  processPoints?: ProcessPoint[];
  tabletSamples?: TabletData[];
}

export interface ScenarioInfo {
  id: "normal" | "drifting" | "high_risk" | "tablet_anomaly";
  batchNumber: string;
  title: string;
  description: string;
  status: string;
  riskLevel: "Low" | "Medium" | "High" | "Critical";
  healthScore: number;
  driftIndex: number;
  anomalousTablets: number;
}

export interface AlertItem {
  id: string;
  batchId: string;
  timestamp: string;
  parameter: string;
  severity: "Critical" | "Major" | "Minor";
  type: string;
  currentValue: number;
  targetValue: number;
  boundary: string;
  status: "Active" | "Acknowledged" | "Escalated to Deviation" | "Resolved";
  message: string;
  recommendation: string;
}

export interface DeviationRecord {
  id: string;
  batchId: string;
  title: string;
  initiatedDate: string;
  status: string;
  assignedTo: string;
  riskCategory: string;
  summary: string;
  potentialContributingFactors: string[];
  ishikawaCategories?: {
    Machine?: string;
    Method?: string;
    Material?: string;
    Measurement?: string;
    Environment?: string;
  };
  qaConclusion: string;
  eSignatures?: { role: string; name: string; timestamp: string }[];
}

export interface CapaRecord {
  id: string;
  deviationId: string;
  batchId: string;
  title: string;
  createdDate: string;
  status: string;
  owner: string;
  targetCompletion: string;
  actions: { task: string; status: string; assignee: string }[];
  effectivenessCriteria: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  entity: string;
  details: string;
  checksum: string;
}

export interface ModelMetadata {
  id: string;
  name: string;
  version: string;
  type: string;
  status: string;
  trainedOn: string;
  metrics: Record<string, string | number>;
  cppFeatures: string[];
  regulatoryBasis: string;
}
