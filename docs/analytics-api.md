# FactoryPulse - Analytics REST API Documentation (Phase 6.3)

This document details the analytics endpoints exposed under the `/api/v1/analytics` path, designed to query the Azure Predictive Maintenance data stored in PostgreSQL.

---

## 1. Authentication & Security
All endpoints under the `/api/v1/analytics` path require token authentication. 
- **Header format:** `Authorization: Bearer <JWT_TOKEN>`
- **Response if missing/invalid:** `401 Unauthorized`

---

## 2. API Endpoints

### A) KPI Metrics

#### 1. GET `/api/v1/analytics/kpis/fleet`
*   **Description:** Returns fleet-level average KPI values and maintenance priority counts.
*   **Example Response:**
```json
{
  "success": true,
  "data": {
    "averages": {
      "avgHealth": "91.82",
      "avgRisk": "39.46",
      "avgStability": "90.28",
      "avgReliability": "92.51",
      "avgAvailability": "93.47"
    },
    "priorityDistribution": [
      { "priority": "High", "count": 80 },
      { "priority": "Medium", "count": 18 },
      { "priority": "Low", "count": 2 }
    ]
  }
}
```

#### 2. GET `/api/v1/analytics/kpis/machines`
*   **Description:** Returns a paginated list of machines alongside their latest KPI statistics.
*   **Query Parameters:**
    *   `page` (optional): Page number (default: `1`).
    *   `limit` (optional): Items per page (default: `25`, max: `100`).
*   **Example Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "name": "Machine 1",
      "model": "model3",
      "healthIndex": 92.21,
      "riskScore": 36.34,
      "stabilityScore": 91.12,
      "reliabilityScore": 93.44,
      "availabilityScore": 92.89,
      "maintenancePriority": "High",
      "calculatedAt": "2026-08-07T10:00:00.000Z"
    }
  ],
  "page": 1,
  "limit": 1,
  "total": 100,
  "totalPages": 100
}
```

#### 3. GET `/api/v1/analytics/kpis/machines/:machineId`
*   **Description:** Returns the historical KPI assessments for a specific machine.
*   **Path Parameters:**
    *   `machineId`: The alphanumeric machine identifier.

---

### B) Anomaly Metrics

#### 1. GET `/api/v1/analytics/anomalies/summary`
*   **Description:** Returns total anomaly counts, severity distributions, and anomalies by sensor.
*   **Query Parameters (Optional Filters):**
    *   `startDate` (ISO 8601): Filter anomalies after date.
    *   `endDate` (ISO 8601): Filter anomalies before date.
*   **Example Response:**
```json
{
  "success": true,
  "data": {
    "total": 206825,
    "severityDistribution": [
      { "severity": "Warning", "count": 141703 },
      { "severity": "Critical", "count": 65122 }
    ],
    "sensorDistribution": [
      { "sensor": "volt", "count": 54442 },
      { "sensor": "rotate", "count": 42765 },
      { "sensor": "pressure", "count": 27757 },
      { "sensor": "vibration", "count": 81861 }
    ],
    "topMachines": [
      { "machineId": "87", "count": 2724 },
      { "machineId": "34", "count": 2690 }
    ]
  }
}
```

#### 2. GET `/api/v1/analytics/anomalies/timeline`
*   **Description:** Returns anomaly event counts grouped daily for timeline charts.
*   **Query Parameters (Optional):** `startDate`, `endDate`, `machineId`, `sensor`, `severity`.

#### 3. GET `/api/v1/analytics/anomalies`
*   **Description:** Returns a paginated list of anomaly logs.
*   **Query Parameters (Optional):** `page`, `limit`, `machineId`, `sensor`, `severity`, `anomalyType`, `startDate`, `endDate`.

---

### C) Risk Assessments

#### 1. GET `/api/v1/analytics/risk/summary`
*   **Description:** Returns fleet-level distribution counts of risk levels.

#### 2. GET `/api/v1/analytics/risk/top`
*   **Description:** Returns the top 10 highest risk assets based on current calculations.

#### 3. GET `/api/v1/analytics/risk`
*   **Description:** Returns the latest paginated risk assessments across the entire fleet.

---

### D) Time-Series History

#### 1. GET `/api/v1/analytics/timeseries/:machineId`
*   **Description:** Returns a combined paginated time-series listing sensor telemetry readings and rolling mean indicators.
*   **Query Parameters:**
    *   `page` (default `1`, max `100`).
    *   `limit` (default `25`, max `100`).
    *   `startDate` (optional).
    *   `endDate` (optional).
*   **Example Response:**
```json
{
  "success": true,
  "data": [
    {
      "timestamp": "2015-12-31T17:00:00.000Z",
      "volt": 191.87,
      "rotate": 382.74,
      "pressure": 100.89,
      "vibration": 37.94,
      "voltRollMean": 189.21,
      "pressureRollMean": 101.12,
      "vibrationRollMean": 38.04,
      "healthIndex": 92.21
    }
  ],
  "page": 1,
  "limit": 1,
  "total": 8761,
  "totalPages": 8761
}
```

---

### E) Correlation & Drift

#### 1. GET `/api/v1/analytics/correlation`
*   **Description:** Exposes fleet-wide linear regression slope, intercept, and classification of drift for all sensors.

#### 2. GET `/api/v1/analytics/correlation/:machineId`
*   **Description:** Returns regression models and classifications for a specific machine ID.

---

### F) Failures & Errors

#### 1. GET `/api/v1/analytics/failures/summary`
*   **Description:** Exposes total breakdown count, parts breakdown, and top failed assets.

#### 2. GET `/api/v1/analytics/failures`
*   **Description:** Returns paginated breakdown records.
