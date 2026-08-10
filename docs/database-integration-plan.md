# FactoryPulse - Database Integration Plan (Phase 6.1)

This integration plan outlines the strategy, architecture, and column mappings for migrating and integrating the Microsoft Azure Predictive Maintenance ETL datasets and analytics outputs into the existing FactoryPulse PostgreSQL database backend. 

---

## 1. Current Architecture Review

### Existing PostgreSQL Schema (`backend/database/schema.sql`)
The current schema is designed for operational monitoring of a factory floor, focusing on machine attributes, telemetry log tracking, maintenance, and product defect logs. 

*   **`users`**: Manages authentication and RBAC roles (`Admin`, `Maintenance Engineer`, `Quality Inspector`, `Operator`).
*   **`machines`**: Core asset table tracking status, health, and location.
*   **`telemetry_logs`**: Tracks high-frequency sensor readings (`temperature`, `tool_wear`, `vibration`) at specific timestamps.
*   **`maintenance_logs`**: Tracks scheduled/unscheduled component repairs and technician assignments.
*   **`defect_logs`**: Records product-specific quality issues (e.g. quantity, defect type, inspector).
*   **`alerts`**: Tracks machine warning and critical notifications.
*   **`system_settings`**: Global thresholds (temperature, vibration, tool wear).

---

## 2. Azure Dataset → PostgreSQL Mapping

The following mappings standardize fields between the Azure Predictive Maintenance raw telemetry structures and the PostgreSQL target schema.

### A) Machines Mapping

| Azure Dataset Field (ETL Output) | Target PostgreSQL Column | Data Type | Notes |
| :--- | :--- | :--- | :--- |
| `PdM_machines.machineID` | `machines.id` | `VARCHAR(50)` | Cast integer (1–100) to string to preserve Express compatibility. |
| (Derived from name/id) | `machines.name` | `VARCHAR(150)` | Standardized as `"Machine " || machineID`. |
| (Constant) | `machines.type` | `VARCHAR(100)` | Standardized as `"Rotary Machine"`. |
| `PdM_machines.model` | `machines.model` | `VARCHAR(100)` | Standardized lowercase string (e.g. `'model1'`). |
| (Derived) | `machines.installation_date`| `DATE` | Default to a standard baseline or derived from oldest record. |
| `PdM_machines.age` | `machines.age` | `INT` | **[NEW COLUMN]** Machine age in years. |
| `kpi_summary.Health Index` | `machines.health_score` | `INT` | Latest computed health score (0-100). |
| `machine_risk_summary.Risk Level`| `machines.status` | `VARCHAR(50)` | Maps directly to `'Healthy'`, `'Warning'`, or `'Critical'`. |

### B) Telemetry Logs Mapping

| Azure Dataset Field (ETL Output) | Target PostgreSQL Column | Data Type | Notes |
| :--- | :--- | :--- | :--- |
| `PdM_telemetry.machineID` | `telemetry_logs.machine_id` | `VARCHAR(50)` | FK referencing `machines.id`. |
| `PdM_telemetry.datetime` | `telemetry_logs.recorded_at` | `TIMESTAMPTZ` | Standardized UTC timestamp. |
| `PdM_telemetry.volt` | `telemetry_logs.volt` | `NUMERIC(6,2)` | **[NEW COLUMN]** Operational voltage. |
| `PdM_telemetry.rotate` | `telemetry_logs.rotate` | `NUMERIC(6,2)` | **[NEW COLUMN]** Spindle rotational speed. |
| `PdM_telemetry.pressure` | `telemetry_logs.pressure` | `NUMERIC(6,2)` | **[NEW COLUMN]** System operating pressure. |
| `PdM_telemetry.vibration` | `telemetry_logs.vibration` | `NUMERIC(6,2)` | Spindle vibration. |

### C) Maintenance Logs Mapping

| Azure Dataset Field (ETL Output) | Target PostgreSQL Column | Data Type | Notes |
| :--- | :--- | :--- | :--- |
| (Generated UUID) | `maintenance_logs.id` | `VARCHAR(50)` | Unique key generated during import. |
| `PdM_maint.machineID` | `maintenance_logs.machine_id`| `VARCHAR(50)` | FK referencing `machines.id`. |
| `PdM_maint.datetime` | `maintenance_logs.date` | `DATE` | Maps to the maintenance date. |
| (Assigned Operator) | `maintenance_logs.technician`| `VARCHAR(100)` | Maps to a default name or a technician from `users`. |
| (Derived component replace) | `maintenance_logs.type` | `VARCHAR(50)` | Standardized as `'Breakdown'` if matching failure date, else `'Scheduled'`. |
| `PdM_maint.comp` | `maintenance_logs.parts_replaced`| `TEXT` | Standardized component name (e.g. `'comp1'`). |

### D) Failures Mapping (New Operational Table)

| Azure Dataset Field (ETL Output) | Target PostgreSQL Column | Data Type | Notes |
| :--- | :--- | :--- | :--- |
| (Generated UUID) | `failures.id` | `VARCHAR(50)` | Primary Key. |
| `PdM_failures.machineID` | `failures.machine_id` | `VARCHAR(50)` | FK referencing `machines.id`. |
| `PdM_failures.datetime` | `failures.timestamp` | `TIMESTAMPTZ` | Precise component failure timestamp. |
| `PdM_failures.failure` | `failures.component` | `VARCHAR(50)` | The failed component ID (e.g. `'comp1'`). |

### E) Errors Mapping (New Operational Table)

| Azure Dataset Field (ETL Output) | Target PostgreSQL Column | Data Type | Notes |
| :--- | :--- | :--- | :--- |
| (Generated UUID) | `errors.id` | `VARCHAR(50)` | Primary Key. |
| `PdM_errors.machineID` | `errors.machine_id` | `VARCHAR(50)` | FK referencing `machines.id`. |
| `PdM_errors.datetime` | `errors.timestamp` | `TIMESTAMPTZ` | Timestamp when non-failure error occurred. |
| `PdM_errors.errorID` | `errors.error_code` | `VARCHAR(50)` | The error identifier (e.g. `'error1'`). |

---

## 3. Schema Conflicts & Resolutions

### A) Obsolete/Redundant Columns
*   `telemetry_logs.temperature` & `telemetry_logs.tool_wear` are not present in the Azure dataset.
    *   **Resolution:** Make these columns `NULLABLE` in `telemetry_logs` to maintain compatibility with legacy telemetry-dependent route definitions, or keep default values ($0.0$).
*   `machines.temperature` & `machines.tool_wear` are not present in the Azure machine profile.
    *   **Resolution:** Maintain these columns with default values of $0.0$ or make them nullable to prevent Express route crash errors on older endpoints.

### B) Missing Telemetry Columns
*   `volt`, `rotate`, and `pressure` are required.
    *   **Resolution:** Add these as `NUMERIC(6, 2)` columns to both `machines` (to hold current state) and `telemetry_logs` (for historical logs).

### C) Failures & Errors Overlap
*   `defect_logs` in the original schema represents quality inspector counts for manufactured parts. Operational breakdowns and machine warnings are distinct engineering events.
    *   **Resolution:** Introduce separate `failures` and `errors` tables instead of forcing them into `defect_logs`.

---

## 4. Final PostgreSQL Architecture Recommendation

Below is the proposed SQL definition of the modified database schema. The design is separated into **Operational Tables** and **Analytics Tables**.

```sql
-- Operational Tables modification plan (Do not execute directly yet)

-- Extend operational tables
ALTER TABLE machines ADD COLUMN IF NOT EXISTS age INT DEFAULT 0;
ALTER TABLE machines ADD COLUMN IF NOT EXISTS volt NUMERIC(6,2) DEFAULT 0.0;
ALTER TABLE machines ADD COLUMN IF NOT EXISTS rotate NUMERIC(6,2) DEFAULT 0.0;
ALTER TABLE machines ADD COLUMN IF NOT EXISTS pressure NUMERIC(6,2) DEFAULT 0.0;

ALTER TABLE telemetry_logs ADD COLUMN IF NOT EXISTS volt NUMERIC(6,2) DEFAULT 0.0;
ALTER TABLE telemetry_logs ADD COLUMN IF NOT EXISTS rotate NUMERIC(6,2) DEFAULT 0.0;
ALTER TABLE telemetry_logs ADD COLUMN IF NOT EXISTS pressure NUMERIC(6,2) DEFAULT 0.0;
ALTER TABLE telemetry_logs ALTER COLUMN temperature DROP NOT NULL;
ALTER TABLE telemetry_logs ALTER COLUMN tool_wear DROP NOT NULL;

-- Create New Operational Tables
CREATE TABLE IF NOT EXISTS failures (
    id VARCHAR(50) PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    component VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS errors (
    id VARCHAR(50) PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    error_code VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create Analytics Tables

-- 1. Machine KPIs
CREATE TABLE IF NOT EXISTS machine_kpis (
    id SERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    health_index NUMERIC(5,2) NOT NULL,
    risk_score NUMERIC(5,2) NOT NULL,
    stability_score NUMERIC(5,2) NOT NULL,
    reliability_score NUMERIC(5,2) NOT NULL,
    availability_score NUMERIC(5,2) NOT NULL,
    maintenance_count INT NOT NULL,
    failure_count INT NOT NULL,
    error_count INT NOT NULL,
    maintenance_priority VARCHAR(50) NOT NULL,
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Anomaly Events Log
CREATE TABLE IF NOT EXISTS anomaly_events (
    id BIGSERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    sensor VARCHAR(50) NOT NULL,
    value NUMERIC(8,2) NOT NULL,
    z_score NUMERIC(6,2),
    z_severity VARCHAR(50),
    iqr_deviation NUMERIC(6,2),
    iqr_severity VARCHAR(50),
    roll_deviation NUMERIC(6,2),
    roll_severity VARCHAR(50),
    spike_pct NUMERIC(8,2),
    spike_severity VARCHAR(50),
    engineering_violation BOOLEAN,
    severity VARCHAR(50) NOT NULL,
    severity_score INT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Risk Assessments
CREATE TABLE IF NOT EXISTS risk_assessments (
    id SERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    risk_score NUMERIC(5,2) NOT NULL,
    failure_probability NUMERIC(5,2) NOT NULL,
    risk_level VARCHAR(50) NOT NULL,
    maintenance_window VARCHAR(100) NOT NULL,
    primary_recommendation TEXT NOT NULL,
    action_recommendations TEXT,
    likely_cause VARCHAR(100) NOT NULL,
    cause_confidence NUMERIC(5,2) NOT NULL,
    assessed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Time Series Metrics (Rolling Averages & Trends)
CREATE TABLE IF NOT EXISTS time_series_metrics (
    id BIGSERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    volt_roll_mean NUMERIC(8,2),
    pressure_roll_mean NUMERIC(8,2),
    vibration_roll_mean NUMERIC(8,2),
    health_index NUMERIC(5,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Correlation & Drift Metrics
CREATE TABLE IF NOT EXISTS correlation_metrics (
    id SERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    sensor VARCHAR(50) NOT NULL,
    slope NUMERIC(10,6),
    intercept NUMERIC(10,6),
    classification VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### Primary Indexes for Query Performance
*   `CREATE INDEX idx_failures_machine ON failures (machine_id, timestamp DESC);`
*   `CREATE INDEX idx_errors_machine ON errors (machine_id, timestamp DESC);`
*   `CREATE INDEX idx_anomaly_events_search ON anomaly_events (machine_id, severity, timestamp DESC);`
*   `CREATE INDEX idx_time_series_search ON time_series_metrics (machine_id, timestamp DESC);`

---

## 5. Migration Strategy & Import Protocol

To import the large cleaned dataset (Telemetry contains ~876,000 rows) without locking issues or database crashes, the following protocol is recommended:

### A) Dependency Import Order
1.  **Users:** Ensure default technician profiles exist to associate with maintenance events.
2.  **Machines:** Populated using `machines_cleaned.csv`.
3.  **Telemetry Logs:** High-speed streaming insert of `telemetry_cleaned.csv` (using PostgreSQL `COPY` command or fast bulk insert).
4.  **Maintenance Logs:** Populated using `maintenance_cleaned.csv` with randomized technician names matching system settings.
5.  **Failures & Errors:** Loaded from `failures_cleaned.csv` and `errors_cleaned.csv`.
6.  **Analytics Tables:** Populated with summaries from `kpi_summary.csv`, `anomaly_report.csv`, `sensor_drift.csv`, and `rolling_health.csv`.

### B) Database Validation Checks (Post-Import)
1.  **Count Verifications:** Ensure the rows imported in `telemetry_logs` matches `876,100`.
2.  **Foreign Key Verifications:** Execute checks to confirm no orphan logs exist:
    ```sql
    SELECT COUNT(*) FROM telemetry_logs WHERE machine_id NOT IN (SELECT id FROM machines);
    ```
3.  **Range Bounds Check:** Run checks ensuring sensor inputs are clean:
    ```sql
    SELECT COUNT(*) FROM telemetry_logs WHERE volt < 50.0 OR volt > 300.0;
    ```
4.  **Null Integrity:** Confirm critical numeric columns have no null values.

---

## 6. Risks & Considerations

1.  **Database Size & Performance:** Telemetry logs will occupy substantial storage space. Continuous partition management (e.g. pg_partman) by `recorded_at` month should be planned.
2.  **Express API Compatibility:** Changes to `telemetry_logs` fields must not break existing controllers. Maintain standard Express query definitions by ensuring legacy properties are handled or defaulted gracefully.
3.  **Transaction Size during migration:** Import telemetry in chunks of 50,000 rows inside single database transactions to avoid memory exhaustion on small development instances.
