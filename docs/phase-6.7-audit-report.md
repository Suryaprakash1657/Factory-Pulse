# Phase 6.7 Full End-to-End QA, User Journey & Data Integrity Audit

This report presents a thorough, diagnostic analysis of the FactoryPulse application system, covering user workflows, authentication, role privileges, database integrity, data lineage, API responses, and visual components.

---

## 1. Executive Summary
An exhaustive diagnostic audit of the FactoryPulse platform was performed. The application successfully compiles, boots, and routes requests across the stack. However, several critical vulnerabilities, design defects, and data integrity leaks must be addressed before the platform can be considered production-ready.

The primary issues discovered include:
1. **Unrestricted Admin Privileges Escalation (BUG-001)**: The signup screen provides a dropdown of roles (Admin, Engineer, Operator), and the backend registration API accepts it without authentication, allowing any visitor to create an Admin account.
2. **Naive Data Retention Cleanup (BUG-002)**: The background data retention manager deletes telemetry and analytics logs older than 7 days relative to the current local date. Because the production-ingested Azure Predictive Maintenance dataset contains historical timestamps from the year 2015, this pruner wipes out all 206,825 anomaly events, 876,100 rolling timeseries records, and historical telemetry logs instantly upon server launch.
3. **Overview Count Mismatch (BUG-003)**: The overview stats endpoint `/api/v1/analytics/overview` assumes that any machine without a predictive risk assessment is "Low" risk (Healthy), ignoring the machine's actual static `status` stored in the `machines` table. This creates a severe user dashboard discrepancy where summary cards report 80 critical assets while the machine table reports 130.

---

## 2. User Journey Results

### Authentication & Redirection Flows
- **Unauthenticated Access**: Direct navigation to protected routes (e.g. `/analytics`, `/defects`) correctly triggers route guards in `App.jsx` and redirects to the login screen.
- **Login Validation**: Attempting login with incorrect passwords results in a proper rejection payload and triggers error toast notifications.
- **Session Restoration**: Refreshing the browser on active routes successfully maintains authentication by reloading cached localStorage states (`fp_token`, `fp_current_user`).
- **Logout Cleansing**: Clicking the logout button clears session tokens and state properties. Back-button history navigation is blocked.

---

## 3. RBAC Results

### RBAC Privilege Matrix

| Feature / UI Route | Admin | Maintenance Engineer | Quality Inspector | Operator |
| :--- | :--- | :--- | :--- | :--- |
| **Dashboard** | PASS | PASS | PASS | PASS |
| **Assets / Machines** | PASS | PASS | PASS | PASS |
| **Analytics** | PASS | PASS | PASS | PASS |
| **Maintenance Logging** | PASS | PASS | **FAIL (403)** | **FAIL (403)** |
| **Defects Logging** | PASS | **FAIL (403)** | PASS | **FAIL (403)** |
| **Alerts Management** | PASS | PASS | **FAIL (403)** | **FAIL (403)** |
| **Settings Modification** | PASS | **FAIL (403)** | **FAIL (403)** | **FAIL (403)** |

### RBAC Observations
- Role restrictions are correctly enforced at both the React UI rendering layer and the backend Express route middleware layer (`roleMiddleware`).
- Attempts by lower-privilege users (e.g. operators) to hit endpoints like `PUT /settings` or `POST /maintenance` return a proper `403 Forbidden` response.
- **Security Vulnerability**: The `POST /auth/register` API route is completely open and accepts arbitrary user roles (including `'Admin'`), rendering the entire RBAC structure bypassable at registration time.

---

## 4. Database End-to-End Audit

We queried actual row counts across all Postgres tables:

- **`users`**: 6 (includes pre-seeded roles and registered accounts)
- **`machines`**: 10,108 (**Warning**: Represents a mixture of 100 Azure machines, 8 seed mock machines, and 10,000 legacy AI4I machines).
- **`telemetry_logs`**: 11,574 (**FAIL**: Missing 876,100 historical readings due to pruner deletion. Only recent simulator entries remain).
- **`maintenance_logs`**: 3,296 (Matches 3,286 ingested records + 10 seed mock logs).
- **`defect_logs`**: 4 (Matches 4 seed mock defects).
- **`alerts`**: 580 (Matches pre-loaded events).
- **`failures`**: 761 (PASS: Matches ingestion).
- **`errors`**: 3,919 (PASS: Matches ingestion).
- **`etl_runs`**: 2 (Verifies successful execution records).
- **`machine_kpis`**: 100 (PASS: KPI records exist).
- **`anomaly_events`**: 0 (**FAIL**: Wiped out by data retention pruner).
- **`risk_assessments`**: 100 (PASS).
- **`time_series_metrics`**: 0 (**FAIL**: Wiped out by data retention pruner).
- **`correlation_metrics`**: 400 (PASS).

---

## 5. Critical Data Lineage Audit

We traced the lineage of the data currently active in the workspace:

### A. Obsolete Import Command
- The backend `package.json` maps `"db:import"` to `node src/utils/import-csv.js`, which imports the legacy `AI4I_2020.csv` dataset.
- The correct Azure Predictive Maintenance import script `import-azure-csv.js` has no corresponding entry in `package.json` and must be executed manually.

### B. Legacy Dataset Artifacts
- The `AI4I_2020.csv` file (522 KB) is still stored in `backend/database`.
- The `import-csv.js` script contains logic specifically parsing columns unique to the old dataset (e.g. `TWF`, `HDF`, `PWF`, `OSF`, `RNF`).

### C. Stale Component Fallbacks
- [SVGLines.jsx](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend/src/components/SVGLines.jsx) has static/mock array fallbacks for several components:
  - `TemperatureTrendChart` falls back to a hardcoded 8-point temperature curve if its input data is empty.
  - `DefectsTrendChart` falls back to a 7-day mock list (Mon–Sun).
  - `FailureCategoriesChart` falls back to default counts (`Warping: 12`, `Flash: 8`, `Microcrack: 3`) if the database query yields empty arrays.

---

## 6. Machine-Level Data Consistency Test

We verified machine parameters between database records and UI outputs:

### Discrepancy Found (Machine 1)
- **Database `machines` Table**: `id = '1'`, `name = 'Machine 1'`, `status = 'Warning'`, `health_score = 90` (static legacy columns).
- **Lateral KPI/Risk Joins**: `machine_kpis` contains an index score of `92`, and `risk_assessments` contains `risk_level = 'High'`, `failure_probability = 80.0`.
- **Backend API (`GET /api/v1/machines/1`)**: Resolves status as `Critical` because the join maps `risk_level = 'High'` to `Critical`.
- **Assets Page / Details View**: Successfully loads the live joined values (`Critical` status, `80%` failure probability, `92` health score).
- **Dashboard Overview KPI Card**: The machine is grouped as `Critical` under the overview aggregates but remains cataloged as `Warning` in the static database column. This is consistent but reveals the redundancy of the static fields.

---

## 7. Risk and Status Mappings

The status/risk mapping translation:
- `High` risk assessment $\rightarrow$ `Critical` status.
- `Medium` risk assessment $\rightarrow$ `Warning` status.
- `Low` risk assessment $\rightarrow$ `Healthy` status.

This mapping is applied correctly inside `machine.model.js` and `analytics.model.js` queries. However, a data source contradiction exists in `/api/v1/analytics/overview` due to the lack of mapping for machines without assessments.

---

## 8. Dashboard KPI Overview Contradiction

### Mismatch Analysis
- **Registry Table (Machine List)**: Displays **6,318 Warning** and **50 Critical** machines based on the fallback to static `m.status` columns for the 10,008 machines that lack predictive risk assessments.
- **Summary Cards (Dashboard)**: Displays **18 Warning** and **80 Critical** machines. This is because `/api/v1/analytics/overview` treats all machines without a risk assessment as `healthy` by default using `COALESCE(r.risk_level, 'Low')`, completely ignoring the `m.status` column.
- **Discrepancy**: The summary metrics differ from the totals in the machine list tables.

---

## 9. Operation Workflows & CRUD

- **Maintenance Logging**: Submitting a new maintenance log successfully updates `maintenance_logs`, creates the record in PostgreSQL, and refreshes the asset detail panel.
- **Defects Logging**: Swapping roles to Quality Inspector allowed log creation, successfully reflecting in the database.
- **Alerts**: Alerts can be acknowledged via the Incident Room, setting `acknowledged = TRUE` in the Postgres `alerts` table.

---

## 10. Simulator Audit
- **Telemetry Simulator**: Runs in the React frontend; posts telemetry logs every 5 seconds.
- **Retention Pruning Bug**: When pruner runs, it executes:
  `DELETE FROM anomaly_events WHERE timestamp < NOW() - INTERVAL '7 days';`
  Since the production-ingested Azure Predictive Maintenance dataset uses historical timestamps from 2015, this pruner deletes all imported records.

---

## 11. Error Handling & Console Messages
- **Console Warnings**:
  - React Router future flags warnings.
  - SVG path rendering alerts on charts.
- **Backend Stack Trace Leak**:
  - In development mode (`NODE_ENV=development`), Express responses return the full node stack trace in the JSON payload, which is a minor security risk.

---

## 12. List of Bugs Found

### BUG-001: Unauthenticated Admin Registration
- **Severity**: Critical (Privilege Escalation)
- **Page**: `/signup` (SignUp page) & `/api/v1/auth/register`
- **Steps to reproduce**: Register an account via SignUp page and select "Admin" from the role dropdown.
- **Expected**: Signup should not allow visitors to grant themselves Admin privileges.
- **Actual**: User accounts are registered with the chosen role, providing full database control.
- **Root cause**: The registration endpoint directly writes `role` parameters from the request body to the database without validation.

### BUG-002: Ingested Data Loss via Naive Retention Cleanup
- **Severity**: Critical (Data Corruption)
- **Page**: Analytics dashboard, anomaly tables, and timeseries charts.
- **Steps to reproduce**: Start the server with `TELEMETRY_RETENTION_DAYS=7`. Post a telemetry log.
- **Expected**: Only recently generated simulator logs should be pruned.
- **Actual**: All historical telemetry, anomaly, and timeseries data from 2015 are deleted.
- **Root cause**: The cleanup queries delete records older than 7 days using `recorded_at < NOW() - INTERVAL 'X days'`.
- **Affected files**: `backend/src/models/telemetry.model.js`

### BUG-003: Dashboard KPI Overview Count Mismatch
- **Severity**: Major (Data Discrepancy)
- **Page**: Dashboard Overview KPI panel.
- **Steps to reproduce**: Compare the Warning/Critical counts in the top cards with the sum of Warning/Critical machines in the registry table.
- **Expected**: Aggregates in cards should match the states in the table.
- **Actual**: Cards show 18 Warning / 80 Critical machines, while the table displays 6,318 Warning / 50 Critical machines.
- **Root cause**: The overview query hardcodes `'Low'` risk (Healthy) for all machines without assessments, ignoring their static status values in the `machines` table.
- **Affected files**: `backend/src/models/analytics.model.js`

### BUG-004: Ingestion Script Target Mismatch
- **Severity**: Minor (Data Lineage)
- **Page**: `backend/package.json`
- **Steps to reproduce**: Inspect scripts in `package.json`.
- **Expected**: `"db:import"` should run the Azure PDM import script.
- **Actual**: `"db:import"` runs the legacy AI4I import script.

---

## 13. Verdict

**NOT READY**

*The application cannot be deployed until the Admin self-registration exploit (BUG-001) and the data retention cleanup bug (BUG-002) are resolved.*
