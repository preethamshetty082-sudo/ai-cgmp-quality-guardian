import pg from "pg";
const { Pool } = pg;
import {
  generateBatchData,
  SEED_ALERTS,
  SEED_INVESTIGATIONS,
  SEED_CAPA,
  SEED_AUDIT_LOG,
  SEED_MODELS,
  type BatchRecord,
} from "./seed-data.ts";
import { REFERENCE_PROFILE } from "./ml-engine.ts";

const NEON_DB_URL = process.env.DATABASE_URL;

let pool: pg.Pool | null = null;
let isConnectedToPostgres = false;

// In-memory caching/fallback store so operations are ultra-fast and resilient
export const inMemoryStore = {
  batches: new Map<string, BatchRecord>(),
  alerts: [...SEED_ALERTS],
  investigations: [...SEED_INVESTIGATIONS],
  capa: [...SEED_CAPA],
  auditLog: [...SEED_AUDIT_LOG],
  models: [...SEED_MODELS],
  activeScenario: "drifting" as "normal" | "drifting" | "high_risk" | "tablet_anomaly",
};

// Populate the 4 deterministic scenarios in inMemoryStore
export function initializeInMemoryStore() {
  const scenarios: ("normal" | "drifting" | "high_risk" | "tablet_anomaly")[] = [
    "normal",
    "drifting",
    "high_risk",
    "tablet_anomaly",
  ];
  for (const s of scenarios) {
    const batch = generateBatchData(s);
    inMemoryStore.batches.set(batch.id, batch);
  }
}

initializeInMemoryStore();

export async function initDatabase() {
  if (!NEON_DB_URL) {
    console.warn("DATABASE_URL is not set; using the in-memory store.");
    isConnectedToPostgres = false;
    return;
  }

  try {
    pool = new Pool({
      connectionString: NEON_DB_URL,
      ssl: {
        rejectUnauthorized: false,
      },
      connectionTimeoutMillis: 8000,
    });

    const client = await pool.connect();
    console.log("Successfully connected to Neon PostgreSQL database!");
    isConnectedToPostgres = true;

    // Create tables requested in the specification
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        formulation_id VARCHAR(64),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS formulations (
        id VARCHAR(64) PRIMARY KEY,
        product_id VARCHAR(64),
        name VARCHAR(255) NOT NULL,
        ingredients JSONB NOT NULL,
        target_weight_mg NUMERIC,
        target_hardness_kp NUMERIC,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS reference_profiles (
        id VARCHAR(64) PRIMARY KEY,
        product_id VARCHAR(64),
        cpp_targets JSONB NOT NULL,
        cqa_targets JSONB NOT NULL,
        pat_bands JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS batches (
        id VARCHAR(64) PRIMARY KEY,
        batch_number VARCHAR(100) NOT NULL UNIQUE,
        product_name VARCHAR(255) NOT NULL,
        product_id VARCHAR(64),
        scenario_type VARCHAR(50),
        scenario_title VARCHAR(255),
        status VARCHAR(50) NOT NULL,
        start_time TIMESTAMPTZ NOT NULL,
        end_time TIMESTAMPTZ,
        tablets_monitored INT DEFAULT 0,
        anomalous_tablets_count INT DEFAULT 0,
        overall_health_score INT DEFAULT 100,
        batch_risk_level VARCHAR(50) DEFAULT 'Low',
        process_drift_index NUMERIC DEFAULT 0,
        predicted_cqa_risk TEXT,
        active_alert_count INT DEFAULT 0,
        description TEXT,
        data_payload JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS alerts (
        id VARCHAR(64) PRIMARY KEY,
        batch_id VARCHAR(64) NOT NULL,
        timestamp TIMESTAMPTZ DEFAULT NOW(),
        parameter VARCHAR(100) NOT NULL,
        severity VARCHAR(50) NOT NULL,
        alert_type VARCHAR(100) NOT NULL,
        current_value NUMERIC,
        target_value NUMERIC,
        boundary VARCHAR(100),
        status VARCHAR(50) DEFAULT 'Active',
        message TEXT NOT NULL,
        recommendation TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS investigations (
        id VARCHAR(64) PRIMARY KEY,
        batch_id VARCHAR(64) NOT NULL,
        title VARCHAR(255) NOT NULL,
        initiated_date TIMESTAMPTZ DEFAULT NOW(),
        status VARCHAR(50) DEFAULT 'In Progress',
        assigned_to VARCHAR(100),
        risk_category VARCHAR(100),
        summary TEXT,
        potential_contributing_factors JSONB,
        ishikawa_categories JSONB,
        qa_conclusion TEXT,
        e_signatures JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS capa_records (
        id VARCHAR(64) PRIMARY KEY,
        deviation_id VARCHAR(64),
        batch_id VARCHAR(64),
        title VARCHAR(255) NOT NULL,
        created_date TIMESTAMPTZ DEFAULT NOW(),
        status VARCHAR(50) DEFAULT 'Open',
        owner VARCHAR(100),
        target_completion DATE,
        actions JSONB,
        effectiveness_criteria TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS model_versions (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        version VARCHAR(50) NOT NULL,
        type VARCHAR(100) NOT NULL,
        status VARCHAR(100) NOT NULL,
        trained_on TEXT,
        metrics JSONB,
        cpp_features JSONB,
        regulatory_basis TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS audit_events (
        id VARCHAR(64) PRIMARY KEY,
        timestamp TIMESTAMPTZ DEFAULT NOW(),
        user_email VARCHAR(255) NOT NULL,
        role VARCHAR(100) NOT NULL,
        action VARCHAR(100) NOT NULL,
        entity VARCHAR(255) NOT NULL,
        details TEXT NOT NULL,
        checksum VARCHAR(64) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Seed initial records into Neon PostgreSQL if batches table is empty
    const countRes = await client.query("SELECT COUNT(*) FROM batches");
    if (parseInt(countRes.rows[0].count, 10) === 0) {
      console.log("Seeding initial reference profiles and batches to Neon PostgreSQL...");

      // Products & Reference Profile
      await client.query(
        `INSERT INTO products (id, name, category, formulation_id) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`,
        ["PRD-ATV-020", "Atorvastatin Calcium 20mg", "Lipid-lowering Agent", "FORM-ATV-IR-01"]
      );

      await client.query(
        `INSERT INTO reference_profiles (id, product_id, cpp_targets, cqa_targets, pat_bands) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING`,
        [
          "REF-ATV-2026",
          "PRD-ATV-020",
          JSON.stringify(REFERENCE_PROFILE.cpps),
          JSON.stringify(REFERENCE_PROFILE.cqas),
          JSON.stringify(REFERENCE_PROFILE.patWavelengthBands),
        ]
      );

      // Seed Batches
      for (const [, batch] of inMemoryStore.batches) {
        await client.query(
          `INSERT INTO batches (
            id, batch_number, product_name, product_id, scenario_type, scenario_title,
            status, start_time, tablets_monitored, anomalous_tablets_count, overall_health_score,
            batch_risk_level, process_drift_index, predicted_cqa_risk, active_alert_count, description, data_payload
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            overall_health_score = EXCLUDED.overall_health_score,
            data_payload = EXCLUDED.data_payload`,
          [
            batch.id,
            batch.batchNumber,
            batch.productName,
            batch.productId,
            batch.scenarioType,
            batch.scenarioTitle,
            batch.status,
            batch.startTime,
            batch.tabletsMonitored,
            batch.anomalousTabletsCount,
            batch.overallHealthScore,
            batch.batchRiskLevel,
            batch.processDriftIndex,
            batch.predictedCqaRisk,
            batch.activeAlertCount,
            batch.description,
            JSON.stringify(batch),
          ]
        );
      }

      // Seed Alerts
      for (const alert of SEED_ALERTS) {
        await client.query(
          `INSERT INTO alerts (id, batch_id, timestamp, parameter, severity, alert_type, current_value, target_value, boundary, status, message, recommendation)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (id) DO NOTHING`,
          [
            alert.id,
            alert.batchId,
            alert.timestamp,
            alert.parameter,
            alert.severity,
            alert.type,
            alert.currentValue,
            alert.targetValue,
            alert.boundary,
            alert.status,
            alert.message,
            alert.recommendation,
          ]
        );
      }

      // Seed Audit Events
      for (const evt of SEED_AUDIT_LOG) {
        await client.query(
          `INSERT INTO audit_events (id, timestamp, user_email, role, action, entity, details, checksum)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO NOTHING`,
          [evt.id, evt.timestamp, evt.user, evt.role, evt.action, evt.entity, evt.details, evt.checksum]
        );
      }

      // Seed Models
      for (const m of SEED_MODELS) {
        await client.query(
          `INSERT INTO model_versions (id, name, version, type, status, trained_on, metrics, cpp_features, regulatory_basis)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO NOTHING`,
          [m.id, m.name, m.version, m.type, m.status, m.trainedOn, JSON.stringify(m.metrics), JSON.stringify(m.cppFeatures), m.regulatoryBasis]
        );
      }
      console.log("Seeding to Neon PostgreSQL complete.");
    }
    client.release();
  } catch (err) {
    console.warn("Neon PostgreSQL connection notice (falling back gracefully to in-memory store):", (err as Error).message);
    isConnectedToPostgres = false;
  }
}

export function getDbPool() {
  return pool;
}

export function isDbConnected() {
  return isConnectedToPostgres;
}
