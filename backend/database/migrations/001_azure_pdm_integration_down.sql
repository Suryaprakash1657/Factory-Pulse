-- backend/database/migrations/001_azure_pdm_integration_down.sql
-- Rollback migration for Azure Predictive Maintenance database integration.

BEGIN;

-- 1. Drop newly created tables
DROP TABLE IF EXISTS correlation_metrics CASCADE;
DROP TABLE IF EXISTS time_series_metrics CASCADE;
DROP TABLE IF EXISTS risk_assessments CASCADE;
DROP TABLE IF EXISTS anomaly_events CASCADE;
DROP TABLE IF EXISTS machine_kpis CASCADE;
DROP TABLE IF EXISTS etl_runs CASCADE;
DROP TABLE IF EXISTS errors CASCADE;
DROP TABLE IF EXISTS failures CASCADE;

-- 2. Restore telemetry_logs columns to non-nullable (will fail if nulls exist, so filter/impute beforehand if doing manual down)
ALTER TABLE telemetry_logs DROP COLUMN IF EXISTS volt;
ALTER TABLE telemetry_logs DROP COLUMN IF EXISTS rotate;
ALTER TABLE telemetry_logs DROP COLUMN IF EXISTS pressure;

-- Re-enforce not null constraints on legacy telemetry_logs columns
UPDATE telemetry_logs SET temperature = 0.00 WHERE temperature IS NULL;
UPDATE telemetry_logs SET tool_wear = 0.00 WHERE tool_wear IS NULL;
ALTER TABLE telemetry_logs ALTER COLUMN temperature SET NOT NULL;
ALTER TABLE telemetry_logs ALTER COLUMN tool_wear SET NOT NULL;

-- 3. Restore machines columns (removes age, keeps legacy compatibility columns intact)
ALTER TABLE machines DROP COLUMN IF EXISTS age;

COMMIT;
