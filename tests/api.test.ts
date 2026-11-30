/**
 * Unit & Integration Tests for AI-cGMP Quality Guardian
 * Verifies statistical calculations, cGMP boundary validations, and API contracts.
 */

import {
  calculateMultivariateDrift,
  predictApiFromPat,
  calculateAcceptanceValue,
  REFERENCE_PROFILE,
} from "../server/ml-engine.ts";
import { generateBatchData } from "../server/seed-data.ts";

function runTests() {
  console.log("=== Running AI-cGMP Quality Guardian Test Suite ===");
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      failed++;
    }
  }

  // Test 1: Reference Profile Boundaries
  assert(
    REFERENCE_PROFILE.cpps.moisture.target === 1.85 &&
      REFERENCE_PROFILE.cpps.moisture.norMax === 2.10 &&
      REFERENCE_PROFILE.cpps.moisture.ootMax === 2.30,
    "Test 1: Reference Profile has correct NOR & OOT boundaries for Granulation Moisture"
  );

  // Test 2: Multivariate Drift calculation (Hotelling T2 and SPE)
  const driftNormal = calculateMultivariateDrift({
    moisture: 1.85,
    compressionForce: 18.5,
    compressionSpeed: 45.0,
    dryingTemperature: 60.0,
    equipmentVibration: 1.2,
  });
  assert(
    driftNormal.t2 < 0.5 && driftNormal.driftScore < 10,
    "Test 2: Normal process parameters yield low Hotelling T2 (< 0.5) and drift score (< 10)"
  );

  const driftExcursion = calculateMultivariateDrift({
    moisture: 2.35,
    compressionForce: 21.5,
    compressionSpeed: 45.0,
    dryingTemperature: 56.0,
    equipmentVibration: 2.2,
  });
  assert(
    driftExcursion.t2 > 2.5 && driftExcursion.driftScore > 40,
    "Test 3: Multivariate parameter excursion triggers Hotelling T2 > 2.5 alert boundary"
  );

  // Test 4: Chemometric PLS Model (NIR Absorbance to API Potency %)
  const nominalApi = predictApiFromPat({
    absorbance1150: 0.285,
    absorbance1450: 0.412,
    absorbance1680: 0.845,
    absorbance2100: 0.520,
  });
  assert(
    nominalApi === 100.0,
    `Test 4: Nominal NIR absorbance yields exactly 100.0% predicted API content (got ${nominalApi})`
  );

  const subPotentApi = predictApiFromPat({
    absorbance1150: 0.335,
    absorbance1450: 0.412,
    absorbance1680: 0.722, // reduced API carbonyl
    absorbance2100: 0.520,
  });
  assert(
    subPotentApi < 95.0,
    `Test 5: Depleted 1680nm absorbance yields sub-potent predicted API < 95.0% (got ${subPotentApi})`
  );

  // Test 6: USP <905> Uniformity of Dosage Units Acceptance Value (AV)
  const normalContents = [99.5, 100.2, 98.8, 101.1, 99.8, 100.5, 99.1, 100.9, 100.0, 99.4];
  const avNormal = calculateAcceptanceValue(normalContents);
  assert(
    avNormal.passed && avNormal.av < 15.0,
    `Test 6: Normal dosage population passes USP <905> with AV < 15.0 (got ${avNormal.av})`
  );

  const highVarContents = [88.0, 114.0, 91.5, 110.2, 89.1, 112.5, 93.0, 109.8, 87.2, 113.1];
  const avFailing = calculateAcceptanceValue(highVarContents);
  assert(
    !avFailing.passed || avFailing.av > 15.0,
    `Test 7: High variability dosage population fails USP <905> L1 threshold (got AV ${avFailing.av})`
  );

  // Test 8: Deterministic Scenarios Generation
  const normalBatch = generateBatchData("normal");
  const driftingBatch = generateBatchData("drifting");
  const highRiskBatch = generateBatchData("high_risk");
  const tabletAnomalyBatch = generateBatchData("tablet_anomaly");

  assert(
    normalBatch.overallHealthScore >= 95 && normalBatch.anomalousTabletsCount === 0,
    "Test 8: Scenario 1 (Normal Batch) exhibits >=95% quality health and zero anomalous tablets"
  );

  assert(
    driftingBatch.overallHealthScore < 85 && driftingBatch.processDriftIndex > 30,
    "Test 9: Scenario 2 (Drifting Batch) captures incipient drift before catastrophic failure"
  );

  assert(
    highRiskBatch.batchRiskLevel === "Critical" && highRiskBatch.overallHealthScore < 60,
    "Test 10: Scenario 3 (High-Risk Batch) flags Critical risk level"
  );

  assert(
    tabletAnomalyBatch.anomalousTabletsCount > 0,
    "Test 11: Scenario 4 (Tablet Anomaly) identifies individual anomalous tablets via in-line PAT"
  );

  console.log(`\n=== Test Results: ${passed} Passed, ${failed} Failed ===`);
  if (failed > 0) process.exit(1);
}

runTests();
