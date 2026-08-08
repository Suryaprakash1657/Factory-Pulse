-- FactoryPulse PostgreSQL Database Schema
-- Run this script to initialize the database tables, constraints, and triggers.

-- Drop existing tables if they exist (in reverse dependency order)
DROP TABLE IF EXISTS alerts CASCADE;
DROP TABLE IF EXISTS defect_logs CASCADE;
DROP TABLE IF EXISTS maintenance_logs CASCADE;
DROP TABLE IF EXISTS telemetry_logs CASCADE;
DROP TABLE IF EXISTS machines CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS system_settings CASCADE;

-- Drop trigger function if exists
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. USERS TABLE
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Operator' CHECK (role IN ('Admin', 'Maintenance Engineer', 'Quality Inspector', 'Operator')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. MACHINES TABLE
CREATE TABLE machines (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    type VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    installation_date DATE,
    temperature NUMERIC(5, 2) DEFAULT 0.00 CHECK (temperature >= 0),
    tool_wear NUMERIC(5, 2) DEFAULT 0.00 CHECK (tool_wear >= 0),
    vibration NUMERIC(5, 2) DEFAULT 0.00 CHECK (vibration >= 0),
    last_maintenance DATE,
    health_score INT DEFAULT 100 CHECK (health_score BETWEEN 0 AND 100),
    status VARCHAR(50) NOT NULL DEFAULT 'Healthy' CHECK (status IN ('Healthy', 'Warning', 'Critical')),
    location VARCHAR(150),
    manufacturer VARCHAR(150),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER update_machines_updated_at
    BEFORE UPDATE ON machines
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 3. TELEMETRY LOGS TABLE
CREATE TABLE telemetry_logs (
    id BIGSERIAL PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    temperature NUMERIC(5, 2) NOT NULL,
    tool_wear NUMERIC(5, 2) NOT NULL,
    vibration NUMERIC(5, 2) NOT NULL,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_telemetry_machine_recorded UNIQUE (machine_id, recorded_at)
);

CREATE INDEX idx_telemetry_machine_recorded ON telemetry_logs (machine_id, recorded_at DESC);

-- 4. MAINTENANCE LOGS TABLE
CREATE TABLE maintenance_logs (
    id VARCHAR(50) PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    technician_id INT REFERENCES users(id) ON DELETE SET NULL,
    technician VARCHAR(100) NOT NULL,
    date DATE NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('Scheduled', 'Calibration', 'Breakdown', 'Audit')),
    parts_replaced TEXT,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_maintenance_machine ON maintenance_logs (machine_id, date DESC);

CREATE TRIGGER update_maintenance_updated_at
    BEFORE UPDATE ON maintenance_logs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 5. DEFECT LOGS TABLE
CREATE TABLE defect_logs (
    id VARCHAR(50) PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    product_id VARCHAR(50) NOT NULL,
    type VARCHAR(100) NOT NULL,
    severity VARCHAR(50) NOT NULL CHECK (severity IN ('Minor', 'Major', 'Critical')),
    quantity INT NOT NULL CHECK (quantity > 0),
    inspector_id INT REFERENCES users(id) ON DELETE SET NULL,
    inspector VARCHAR(100) NOT NULL,
    date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_defect_machine ON defect_logs (machine_id, date DESC);

CREATE TRIGGER update_defect_updated_at
    BEFORE UPDATE ON defect_logs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 6. ALERTS TABLE
CREATE TABLE alerts (
    id VARCHAR(50) PRIMARY KEY,
    machine_id VARCHAR(50) NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    severity VARCHAR(50) NOT NULL CHECK (severity IN ('Minor', 'Warning', 'Critical')),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    title VARCHAR(255) NOT NULL,
    suggested_action TEXT,
    acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_alerts_machine_ack ON alerts (machine_id, acknowledged, timestamp DESC);

CREATE TRIGGER update_alerts_updated_at
    BEFORE UPDATE ON alerts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 7. SYSTEM SETTINGS TABLE
CREATE TABLE system_settings (
    id SERIAL PRIMARY KEY,
    temp_threshold NUMERIC(5, 2) NOT NULL DEFAULT 85.00,
    tool_wear_threshold NUMERIC(5, 2) NOT NULL DEFAULT 75.00,
    vibration_threshold NUMERIC(5, 2) NOT NULL DEFAULT 4.00,
    technicians JSONB NOT NULL DEFAULT '["Alex Rivera", "Sarah Jenkins", "Mark Zhang", "Dave Vance", "Emma Watson"]'::jsonb,
    defect_types JSONB NOT NULL DEFAULT '["Surface Roughness", "Dimensional Warping", "Flash Defect", "Surface Microcrack", "Sealing Tear", "Other"]'::jsonb,
    service_types JSONB NOT NULL DEFAULT '["Scheduled", "Calibration", "Breakdown", "Audit"]'::jsonb,
    severities JSONB NOT NULL DEFAULT '["Minor", "Major", "Critical"]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER update_system_settings_updated_at
    BEFORE UPDATE ON system_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Optimization Indexes for Large Datasets
CREATE INDEX IF NOT EXISTS idx_machines_status ON machines (status);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts (severity);
CREATE INDEX IF NOT EXISTS idx_alerts_acknowledged ON alerts (acknowledged);
CREATE INDEX IF NOT EXISTS idx_alerts_timestamp ON alerts (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_date ON maintenance_logs (date DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_technician ON maintenance_logs (technician);
CREATE INDEX IF NOT EXISTS idx_defect_severity ON defect_logs (severity);
CREATE INDEX IF NOT EXISTS idx_defect_inspector ON defect_logs (inspector);
CREATE INDEX IF NOT EXISTS idx_defect_date ON defect_logs (date DESC);

-- Custom Optimization Indexes for server-side filtering
CREATE INDEX IF NOT EXISTS idx_telemetry_recorded_at ON telemetry_logs (recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_machines_type ON machines (type);

