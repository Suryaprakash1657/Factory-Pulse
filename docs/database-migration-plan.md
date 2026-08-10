# FactoryPulse - PostgreSQL Migration Plan (Phase 6.2)

This document details the versioned database schema migration script, the bulk import strategy using PostgreSQL `COPY`, the idempotent import execution order, and the post-import validation checklist.

---

## 1. Migration Command & execution

To ensure a non-destructive deployment, we use versioned migrations:
*   **UP Migration Script:** `backend/database/migrations/001_azure_pdm_integration.sql`
*   **DOWN Rollback Script:** `backend/database/migrations/001_azure_pdm_integration_down.sql`

To run the migration:
```powershell
$env:PGPASSWORD='1657'; psql -h localhost -U postgres -d factorypulse -f backend/database/migrations/001_azure_pdm_integration.sql
```

To roll back the migration:
```powershell
$env:PGPASSWORD='1657'; psql -h localhost -U postgres -d factorypulse -f backend/database/migrations/001_azure_pdm_integration_down.sql
```

---

## 2. Updated Schema Details (`schema.sql` Diff)

We preserve all existing tables and columns for complete backward compatibility. Dynamic metrics (like `health_score` and `status`) are retained temporarily as columns in `machines` to avoid breaking legacy queries, but the JavaScript models are updated to fetch their active, real-time values dynamically from the analytics tables.

### New and Modified Tables in `001_azure_pdm_integration.sql`
- **`machines`**: Static metadata table, extended with `age` column.
- **`telemetry_logs`**: Modified to support `volt`, `rotate`, `pressure`, with `temperature` and `tool_wear` columns altered to `NULLABLE`.
- **`failures`**: Records historical component breakdowns.
- **`errors`**: Records historical telemetry error events.
- **`etl_runs`**: Records ETL run tracking metadata.
- **`machine_kpis`**: Records computed health, reliability, availability parameters.
- **`anomaly_events`**: Stores simplified dashboard-optimized anomaly records.
- **`risk_assessments`**: Stores machine risk, likely causes, and failure probability scores.
- **`time_series_metrics`**: Stores rolling health indicators over time.
- **`correlation_metrics`**: Stores sensor drift classification metrics.

---

## 3. High-Speed Bulk Ingestion Strategy (COPY STDIN)

For the large telemetry dataset (`~876,100` rows) and the rolling series logs (`~876,100` rows), we stream CSV files into a temporary staging table using the Node.js `pg-copy-streams` module, and then merge them using SQL `ON CONFLICT DO NOTHING`. This keeps Node's memory foot-print extremely small and runs 10x faster than batch inserts.

### Stream Transformation & Ingestion Pipeline
```
[File Stream: CSV] -> [pg-copy-streams] -> [PostgreSQL Temp Staging Table]
                                                   |
                                                   v
                                   [SQL MERGE ON CONFLICT DO NOTHING]
```

---

## 4. Idempotency & Duplicate Prevention

To ensure that running the importer multiple times does not result in duplicate records, we enforce key constraints and unique indexes:

1.  **Machines:** Upsert on `id` conflict:
    ```sql
    INSERT INTO machines (id, name, type, model, installation_date, age, location, manufacturer)
    VALUES (...)
    ON CONFLICT (id) DO UPDATE SET age = EXCLUDED.age, model = EXCLUDED.model;
    ```
2.  **Telemetry Logs:** Staged via temp table and merged with `ON CONFLICT (machine_id, recorded_at) DO NOTHING`.
3.  **Maintenance Logs:** Unique ID generated deterministically:
    `maint_id = 'maint-' + machine_id + '-' + date_timestamp + '-' + comp`.
    Merged with `ON CONFLICT (id) DO NOTHING`.
4.  **Failures & Errors:** Unique constraints on `(machine_id, timestamp, component/error_code)`. Deterministic keys prevent duplicate insertion.
5.  **Analytics KPI Records:** Upserted using `ON CONFLICT (machine_id, calculated_at) DO UPDATE`.
6.  **Risk Assessments:** Unique key constraint on `(machine_id, assessed_at)`.
7.  **Alerts Deduplication:** Alerts generated from high failure probability are given a deterministic ID based on the assessment timestamp:
    `alert_id = 'alert-risk-' + machine_id + '-' + assessed_at_timestamp`.
    This prevents duplicate alerts from being created during repeat imports.

---

## 5. Ingestion Stage Ordering & Expected Row Counts

The importer runs sequentially to preserve referential integrity:

| Step | Target Table | Source Data File | Expected Rows |
| :--- | :--- | :--- | :--- |
| **1** | `machines` | `machines_cleaned.csv` | 100 |
| **2** | `telemetry_logs` | `telemetry_cleaned.csv` | 876,100 |
| **3** | `maintenance_logs` | `maintenance_cleaned.csv` | 3,286 |
| **4** | `failures` | `failures_cleaned.csv` | 761 |
| **5** | `errors` | `errors_cleaned.csv` | 3,919 |
| **6** | `machine_kpis` | `kpi_summary.csv` | 100 |
| **7** | `time_series_metrics` | `rolling_health.csv` | 876,100 |
| **8** | `correlation_metrics` | `sensor_drift.csv` | 400 (4 sensors per machine) |
| **9** | `risk_assessments` | `machine_risk_summary.csv` | 100 |
| **10**| `anomaly_events` | `anomaly_report.csv` (split by triggers) | 206,825 |
| **11**| `alerts` | (Risk failure triggers $\ge 70.0\%$) | 0 (after tuned limits) |

---

## 6. Verification and Smoke Testing

Verify the database state using the verification script:
```powershell
node backend/src/utils/verify-azure-import.js
```

### Verification Expected Output Format
```
Dataset             | Expected | Actual  | Status
--------------------|----------|---------|-------
Machines            | 100      | 100     | PASS
Telemetry Logs      | 876100   | 876100  | PASS
Maintenance Logs    | 3286     | 3286    | PASS
Failures            | 761      | 761     | PASS
Errors              | 3919     | 3919    | PASS
KPI Summary         | 100      | 100     | PASS
Anomaly Events      | 206825   | 206825  | PASS
Risk Assessments    | 100      | 100     | PASS
Time-Series Metrics | 876100   | 876100  | PASS
Correlation Metrics | 400      | 400     | PASS
```

---

## 7. Troubleshooting & Recovery
*   **Out of Memory on Telemetry Import:** Check that `fs.createReadStream` is piped directly to the `pg-copy-streams` write stream. Never load telemetry into memory via array buffers.
*   **Database Constraints Fails:** Ensure that `machines` are fully loaded before copying telemetry logs.
