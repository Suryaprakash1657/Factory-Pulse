# FactoryPulse — Frontend Integration Documentation
This document outlines the connection details between the React/Vite frontend and the PostgreSQL-backed REST API analytics server.

## 1. Authentication Flow
FactoryPulse implements secure JWT-based authentication for all protected endpoints.
- **Login Endpoint:** `POST /api/v1/auth/login`
- **Token Storage:** The JWT token returned on success is stored in `localStorage` under `fp_token`.
- **API Client:** Shared Axios client configured in [factoryService.js](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend/src/services/factoryService.js) automatically injects the token into headers:
  `Authorization: Bearer <token>`
- **Session Expiry Handling:** A central global window listener detects `auth-failure` events (triggered by 401 response interceptors) and logs the user out, redirecting them back to the login screen.

## 2. Frontend → Backend API Mapping

| Frontend Function | Backend Route | Description |
|---|---|---|
| `getAnalyticsOverview()` | `GET /analytics/overview` | Retrieves plant-wide health, risk, and pending maintenance summaries. |
| `getFleetKPIs()` | `GET /analytics/kpis/fleet` | Fleet KPI scores (health index, stability, reliability). |
| `getMachineKPIHistory(machineId)` | `GET /analytics/kpis/machines/:machineId` | Historical KPI list for a specific machine. |
| `getAnomalySummary(params)` | `GET /analytics/anomalies/summary` | Distribution of anomalies by severity and sensor type. |
| `getAnomalyTimeline(params)` | `GET /analytics/anomalies/timeline` | Daily anomaly frequency timeline. |
| `getAnomalies(params)` | `GET /analytics/anomalies` | Paginated anomaly events list. |
| `getFleetRiskSummary()` | `GET /analytics/risk/summary` | Aggregated machine count by risk levels. |
| `getTopHighRiskMachines()` | `GET /analytics/risk/top` | Top 10 machines sorted by predictive failure risk. |
| `getRiskAssessments(params)` | `GET /analytics/risk` | General paginated list of risk assessments. |
| `getMachineRiskHistory(machineId)` | `GET /analytics/risk/:machineId` | Historical predictive risk forecasts for a specific machine. |
| `getCombinedTimeSeries(machineId, params)`| `GET /analytics/timeseries/:machineId` | High-frequency telemetry log roll-mean and sensors trend. |
| `getFleetDrift()` | `GET /analytics/correlation` | Fleet-wide linear regression and sensor drift categories. |
| `getMachineDrift(machineId)` | `GET /analytics/correlation/:machineId` | Linear regression slope, intercept, and drift classification for machine sensors. |
| `getFailureSummary(params)` | `GET /analytics/failures/summary` | Yield failure distributions. |
| `getFailures(params)` | `GET /analytics/failures` | Paginated list of yield failures. |
| `getErrorSummary(params)` | `GET /analytics/errors/summary` | Active error codes and distribution. |
| `getErrors(params)` | `GET /analytics/errors` | Paginated list of error logs. |

## 3. Data Property Name Mapping
Field mapping between backend (snake_case) and frontend (camelCase) is handled in models and component states:
- `health_index` / `health_score` → `healthScore`
- `risk_score` → `riskScore`
- `failure_probability` → `failureProbability`
- `risk_level` → `riskLevel`
- `likely_cause` → `likelyCause`
- `cause_confidence` → `causeConfidence`
- `maintenance_priority` → `maintenancePriority`
- `maintenance_window` → `maintenanceWindow`
- `recorded_at` → `recordedAt`

## 4. Server-Side Pagination
To maintain optimal browser performance, heavy telemetry log, anomaly event, and risk assessment tables are paginated on the server:
- Default page size: `25`
- Max limit: `100`
- Query params: `?page=1&limit=25`
Clients request pages as the user clicks paginate buttons, avoiding storing huge arrays in React memory.

## 5. Visualizations & SVG Charts Mapping

### A. Machine Health Distribution
- **Component:** `HealthDistributionChart` in [Analytics.jsx](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend/src/pages/Analytics.jsx)
- **Data Source:** `GET /analytics/risk/summary` mapping to `riskLevelDistribution` (Healthy, Warning, Critical counts).

### B. Daily Defects / Failures
- **Component:** `DefectsTrendChart` in [Dashboard.jsx](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend/src/pages/Dashboard.jsx)
- **Data Source:** Aggregated counts from `GET /defects` grouped by day.

### C. Live Telemetry/Thermal Window
- **Component:** `TemperatureTrendChart` in [Dashboard.jsx](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend/src/pages/Dashboard.jsx) and [MachineDetails.jsx](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend/src/pages/MachineDetails.jsx)
- **Data Source:** `GET /analytics/timeseries/:machineId` or `GET /telemetry` logs. Falls back to scaled volt trend metric if temperature sensor readings are null.

### D. High Risk Predictive Register
- **Component:** High risk table in [Analytics.jsx](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend/src/pages/Analytics.jsx)
- **Data Source:** `GET /analytics/risk/top` to show true predictive causes and confidence scores.

## 6. Error & Loading Handling
- **Loading:** All main page views display a styled Lucide spinning spinner (`Loader2`) and descriptive text indicating the database queries in progress.
- **Error Boundaries:** Each controller request has non-blocking `try/catch` wrappers. If a route fails, a Toast alert displays without crashing the page layout, rendering appropriate empty states ("No data available").
- **Empty States:** Clear icons, warning signs, or checkmarks display when list contents are empty (e.g. "No quality defects reported. 100% yield compliance.").
