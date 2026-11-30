# AI-cGMP Quality Guardian

> **Tagline:** *Predict the deviation. Prevent the failure. Protect the patient.*

**AI-cGMP Quality Guardian** is an enterprise-grade pharmaceutical manufacturing quality decision-support prototype. It evaluates continuous oral solid dosage (tablet) manufacturing process telemetry and individual tablet-level data against historical **Reference Quality Profiles** derived from acceptable synthetic batches.

---

## 🏛️ Central Idea & Philosophy

Pharmaceutical manufacturing quality does **not** exist at a single rigid, arbitrary "perfect" value. Instead, the system models acceptable behavior across:

* **Target Center Values**
* **Normal Operating Ranges (NOR)** — Nominal process operation bounds
* **Alert / Out-of-Trend (OOT) Boundaries** — Statistical 3-sigma thresholds
* **Specification Boundaries (PAR)** — Release criteria under ICH Q8(R2) / USP compendia
* **Historical Distributions & Covariance**
* **CPP to CQA Mechanistic Relationships**

By detecting multivariate covariance drift early, the system provides explainable warnings **before** out-of-specification (OOS) batch failure occurs.

---

## 🔍 Two Levels of Monitoring

### 1. Bulk Process Level Surveillance
Continuous unit operation telemetry across granulation, fluidized bed drying (FBD), and rotary tablet press:
* **Parameters Monitored:** Cleanroom Temperature & Relative Humidity, Differential Pressure, FBD Drying Temperature, Loss on Drying (LOD) Moisture %, Main Compression Force, Turret Speed (RPM), Tooling Vibration RMS, Core Tablet Weight, Hardness, In-vitro Dissolution % at 30 min, API Assay Potency.
* **Drift & Anomaly Sentinel:** Hotelling's $T^2$, Squared Prediction Error (SPE / $Q$-residual), EWMA & CUSUM sequential statistical process control.

### 2. Tablet Level & In-Line PAT Inspection
Monitors every individual tablet ejected from the turret:
* **Parameters Monitored:** Individual Tablet Weight, Peak Compression Force, Lower Cam Ejection Force, Diametral Crushing Hardness, Digital Thickness.
* **In-Line Synthetic PAT NIR Chemometrics:** Reflectance absorption across 1150 nm (Moisture 2nd Overtone), 1450 nm (Polymorph / Matrix), 1680 nm (Atorvastatin API Carbonyl $C=O$), and 2100 nm (Microcrystalline cellulose baseline).
* **Isolation Forest & TreeSHAP:** Flags localized sub-potency, core density voids, and tooling binding with exact additive feature attributions.

---

## 🧭 The 12 Website Pages

1. **Landing Page (`/`)**: Core mission, architecture breakdown, visual story of drift prevention, and responsible AI governance.
2. **Quality Command Center**: Executive dashboard displaying Overall Quality Health, Batch Risk Level, Process Drift Index, Active Alerts, OOT Signals, and multi-band parameter trends.
3. **Reference Quality Profile**: Product master specification (Atorvastatin Calcium 20mg), NOR/OOT/PAR tables, CPP-CQA correlation matrix, and synthetic NIR bands.
4. **Live Manufacturing Monitor**: Real-time telemetry simulation with interactive playback controls (Play/Pause, 1x/2x/5x speed), live gauges, and tablet ejection stream.
5. **Batch Analyzer**: 9-stage CSV upload pipeline with schema validation, drift calculation, CQA prediction, risk scoring, and QA review sign-off.
6. **Tablet Inspector**: Tablet population scatter analysis, individual tablet inspection drawer, PAT NIR spectrum comparison, and TreeSHAP explainability bars.
7. **Alert Center**: Prioritized alarm queue (Critical, Major, Minor) with boundary crossing context, acknowledgement, and deviation escalation.
8. **Deviation Investigation**: 21 CFR 211.192 non-conformance records, Ishikawa 5M+E fishbone analysis, and Gemini-powered hypothesis exploration.
9. **CAPA Support**: Corrective and preventive action tracking, root-cause assignment, target completion dates, and effectiveness criteria verification.
10. **Patient Safety**: Dissolution $f_2$ profile similarity factor, USP <905> Uniformity of Dosage Units Acceptance Value (AV) calculation, and dose exposure modeling.
11. **Model Center**: Model governance directory for Isolation Forest v2.4, Chemometric PLS v1.8, EWMA/CUSUM v3.1, and TreeSHAP v0.9 with GAMP 5 Category 5 validation credentials.
12. **Audit Trail**: 21 CFR Part 11 compliant immutable log recording timestamps, actor identities, roles, action codes, and SHA-256 cryptographic checksums.

---

## 🤖 Responsible AI & Regulatory Governance

* **Synthetic Demonstration Data:** Clearly labeled across all interfaces as a prototype decision-support tool.
* **No Automated Release/Rejection:** Not validated for automated GMP batch disposition. Human Qualified Person (QP) or QA review is required.
* **Non-Definitive Attribution:** The AI model never asserts absolute singular causality. Language strictly utilizes:
  * *"Potential contributing factors..."*
  * *"Indicates potential quality risk in..."*
  * *"QA review recommended."*

---

## 🗄️ Database Architecture (Neon PostgreSQL)

Connected to Neon Serverless PostgreSQL (`ep-bitter-night-b46qh2bd-pooler.c-6.us-east-2.aws.neon.tech/neondb`):

* `products` — Product master definitions & formulation identifiers
* `formulations` — Ingredient compositions, target weight, and target hardness
* `reference_profiles` — CPP and CQA target values, NOR ranges, and OOT boundaries
* `batches` — Batch runs, scenario types, overall health scores, and telemetry payloads
* `process_measurements` — High-frequency time-series process parameters
* `tablet_measurements` — Tablet-level mechanical and PAT NIR spectral readings
* `cqa_results` — In-vitro dissolution, assay, and content uniformity results
* `alerts` — Active and historical boundary excursions
* `investigations` — Formal 21 CFR 211.192 deviation files with Ishikawa breakdown
* `capa_records` — Corrective and preventive action tasks and verification criteria
* `model_versions` — Validated machine learning algorithms and IQ/OQ/PQ records
* `audit_events` — 21 CFR Part 11 tamper-evident logs with cryptographic checksums

---

## 🧪 Testing

Run the automated statistical calculation and API test suite:

```bash
npm test
```

Verifies:
* Reference profile NOR/OOT boundaries
* Hotelling's $T^2$ and SPE multivariate drift calculations
* Chemometric PLS API potency regression
* USP <905> Acceptance Value (AV) compliance
* Deterministic scenario generation

---

## 🚀 Running Locally & Docker

### Local Development
```bash
npm install --legacy-peer-deps
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Deploy to Vercel
The Express app runs as a Vercel Function, and the build packages the Vite output so the app can serve the frontend and API from one deployment.

1. Import this project in Vercel, or run `npx vercel` from the project directory and follow the prompts.
2. In the Vercel project settings, add `GEMINI_API_KEY` and `DATABASE_URL` as server-side environment variables. Set them for Production (and Preview if you want preview deployments to use the services). Never prefix these names with `VITE_`.
3. Deploy with `npx vercel --prod` or push a commit to the connected Git repository.

`DATABASE_URL` is needed for persistent records; without it the app uses its in-memory demo store, which does not persist across function instances. `GEMINI_API_KEY` enables Gemini-backed features. After changing environment variables, redeploy so the function receives them.

### Docker Deployment
The app listens on the `PORT` environment variable (default `3000`). Set `DATABASE_URL` and `GEMINI_API_KEY` in the hosting platform's secret/environment settings. Do not commit a `.env` file. Without `DATABASE_URL`, the app uses its in-memory demo store and data will not persist across restarts.

Build and run the production image:
```bash
docker build -t quality-guardian .
docker run --env-file .env -p 3000:3000 quality-guardian
```

For local Compose, copy `.env.example` to `.env`, replace the placeholders with your own values, then run:
```bash
docker compose up --build -d
```
