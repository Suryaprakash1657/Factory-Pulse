-- backend/database/migrations/001_azure_pdm_integration.sql
-- Migration to support Azure Predictive Maintenance telemetry datasets and analytics reports.
-- Enforces backward compatibility: keeps existing columns in machines, but extends the schema.

BEGIN;

-- 1. Add static fields to machines (without dropping any existing fields to preserve compatibility)
ALTER TABLE machines ADD COLUMN IF NOT EXISTS age INT DEFAULT 0;

-- 2. Modify telemetry_logs to support volt, rotate, pressure, and make temperature/tool_wear nullable
ALTER TABLE telemetry_logs ADD COLUMN IF NOT EXISTS volt NUMERIC(6, 2) DEFAULT 0.00;
ALTER TABLE telemetry_logs ADD COLUMN IF NOT EXISTS rotate NUMERIC(6, 2) DEFAULT 0.00;
ALTER TABLE telemetry_logs ADD COLUMN IF NOT EXISTS pressure NUMERIC(6, 2) DEFAULT 0.00;
ALTER TABLE telemetry_logs ALTER COLUMN temperature DROP NOT NULL;
ALTER TABLE telemetry_logs ALTER COLUMN tool_wear DROP NOT NULL;

-- 3. Create Operational Failures Table
CREATE TABLE IF NOT EXISTS failures (
    id VARCHAR(50) PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    component VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_failures_machine_timestamp UNIQUE (machine_id, timestamp, component)
);
CREATE INDEX IF NOT EXISTS idx_failures_machine ON failures (machine_id, timestamp DESC);

-- 4. Create Operational Errors Table
CREATE TABLE IF NOT EXISTS errors (
    id VARCHAR(50) PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    error_code VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_errors_machine_timestamp UNIQUE (machine_id, timestamp, error_code)
);
CREATE INDEX IF NOT EXISTS idx_errors_machine ON errors (machine_id, timestamp DESC);

-- 5. Create ETL Runs Monitor Table
CREATE TABLE IF NOT EXISTS etl_runs (
    id SERIAL PRIMARY KEY,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    dataset_version VARCHAR(100) NOT NULL,
    records_processed INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL CHECK (status IN ('RUNNING', 'SUCCESS', 'FAILED')),
    error_message TEXT
);

-- 6. Create Analytics Table: Machine KPIs
CREATE TABLE IF NOT EXISTS machine_kpis (
    id SERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    health_index NUMERIC(5, 2) NOT NULL,
    risk_score NUMERIC(5, 2) NOT NULL,
    stability_score NUMERIC(5, 2) NOT NULL,
    reliability_score NUMERIC(5, 2) NOT NULL,
    availability_score NUMERIC(5, 2) NOT NULL,
    maintenance_count INT NOT NULL,
    failure_count INT NOT NULL,
    error_count INT NOT NULL,
    maintenance_priority VARCHAR(50) NOT NULL,
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_kpi_machine_calc UNIQUE (machine_id, calculated_at)
);
CREATE INDEX IF NOT EXISTS idx_kpis_machine ON machine_kpis (machine_id, calculated_at DESC);

-- 7. Create Analytics Table: Anomaly Events
-- Optimized for dashboard queries: stores machine, timestamp, sensor, severity, severity_score, anomaly_type
CREATE TABLE IF NOT EXISTS anomaly_events (
    id BIGSERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    sensor VARCHAR(50) NOT NULL,
    severity VARCHAR(50) NOT NULL CHECK (severity IN ('Warning', 'Critical')),
    severity_score INT NOT NULL,
    anomaly_type VARCHAR(100) NOT NULL, -- 'Z-Score', 'IQR', 'Rolling', 'Spike', 'Engineering'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_anomaly_event_unique UNIQUE (machine_id, timestamp, sensor, anomaly_type)
);
CREATE INDEX IF NOT EXISTS idx_anomaly_events_dashboard ON anomaly_events (machine_id, severity, timestamp DESC);

-- 8. Create Analytics Table: Risk Assessments
CREATE TABLE IF NOT EXISTS risk_assessments (
    id SERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    risk_score NUMERIC(5, 2) NOT NULL,
    failure_probability NUMERIC(5, 2) NOT NULL,
    risk_level VARCHAR(50) NOT NULL,
    maintenance_window VARCHAR(100) NOT NULL,
    primary_recommendation TEXT NOT NULL,
    action_recommendations TEXT,
    likely_cause VARCHAR(100) NOT NULL,
    cause_confidence NUMERIC(5, 2) NOT NULL,
    assessed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_risk_machine_assessed UNIQUE (machine_id, assessed_at)
);
CREATE INDEX IF NOT EXISTS idx_risk_assessments_machine ON risk_assessments (machine_id, assessed_at DESC);

-- 9. Create Analytics Table: Time Series Metrics (Rolling averages & trends)
CREATE TABLE IF NOT EXISTS time_series_metrics (
    id BIGSERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    volt_roll_mean NUMERIC(8, 2),
    pressure_roll_mean NUMERIC(8, 2),
    vibration_roll_mean NUMERIC(8, 2),
    health_index NUMERIC(5, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_ts_metrics_unique UNIQUE (machine_id, timestamp)
);
CREATE INDEX IF NOT EXISTS idx_time_series_metrics_search ON time_series_metrics (machine_id, timestamp DESC);

-- 10. Create Analytics Table: Correlation & Drift Metrics
CREATE TABLE IF NOT EXISTS correlation_metrics (
    id SERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    sensor VARCHAR(50) NOT NULL,
    slope NUMERIC(10, 6),
    intercept NUMERIC(10, 6),
    classification VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_correlation_metrics_unique UNIQUE (machine_id, sensor)
);

COMMIT;
