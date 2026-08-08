-- FactoryPulse Seed Data Script
-- Populates initial sample data matching frontend mock data.

TRUNCATE users, machines, telemetry_logs, maintenance_logs, defect_logs, alerts, system_settings RESTART IDENTITY CASCADE;

-- 1. USERS
INSERT INTO users (id, name, email, password_hash, role) VALUES
(1, 'Admin User', 'admin@factorypulse.com', '$2b$10$jcH8u5DqJpCJp0oOYVWGSeCKP2vAeq2vv5PQhMm5wzRumXpcvfB9y', 'Admin'),
(2, 'Alex Rivera', 'maintenance@factorypulse.com', '$2b$10$jcH8u5DqJpCJp0oOYVWGSeCKP2vAeq2vv5PQhMm5wzRumXpcvfB9y', 'Maintenance Engineer'),
(3, 'Lisa Cooper', 'quality@factorypulse.com', '$2b$10$jcH8u5DqJpCJp0oOYVWGSeCKP2vAeq2vv5PQhMm5wzRumXpcvfB9y', 'Quality Inspector'),
(4, 'Operator User', 'operator@factorypulse.com', '$2b$10$jcH8u5DqJpCJp0oOYVWGSeCKP2vAeq2vv5PQhMm5wzRumXpcvfB9y', 'Operator');

-- Adjust sequence for users table
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- 2. MACHINES
INSERT INTO machines (id, name, type, model, installation_date, temperature, tool_wear, vibration, last_maintenance, health_score, status, location, manufacturer) VALUES
('CNC-01', 'CNC Spindle Miller', 'Milling Machine', 'VMC-850-II', '2023-03-12', 78.4, 64.2, 2.4, '2026-05-18', 72, 'Warning', 'Bay 1 - Machining Wing', 'Precision Corp'),
('ROB-02', '6-Axis Assembly Arm', 'Robot Arm', 'FANUC M-20iD', '2024-01-05', 42.1, 18.5, 0.8, '2026-06-22', 94, 'Healthy', 'Bay 2 - Final Assembly', 'Fanuc Robotics'),
('IMM-03', 'Hydraulic Injection Molder', 'Injection Molder', 'ENGEL Duo 500', '2022-08-20', 112.8, 82.1, 5.8, '2026-04-10', 38, 'Critical', 'Bay 3 - Molding Section', 'Engel Holding'),
('CONV-04', 'Sortation Conveyor System', 'Conveyor Belt', 'Intralox S400', '2021-11-15', 35.6, 22.4, 1.2, '2026-06-01', 89, 'Healthy', 'Warehouse - Sorting Dock', 'Intralox LLC'),
('AGV-05', 'Material Transport AGV', 'AGV (Robot)', 'OTTO 1500', '2025-05-10', 55.2, 51.0, 3.1, '2026-05-02', 78, 'Warning', 'All Zones - Transport', 'OTTO Motors'),
('HYD-06', 'Heavy Hydraulic Stamping Press', 'Stamping Press', 'Schuler Press-400', '2020-02-18', 49.3, 34.6, 1.9, '2026-03-30', 85, 'Healthy', 'Bay 4 - Heavy Metal Stamping', 'Schuler AG'),
('LSR-07', 'Fiber Laser Cutter', 'Laser Cutter', 'Trumpf TruLaser 5030', '2023-09-08', 38.4, 12.8, 0.4, '2026-05-10', 97, 'Healthy', 'Bay 1 - Machining Wing', 'Trumpf Group'),
('PKG-08', 'High Speed Packaging Sealer', 'Packaging Machine', 'Bosch Pack-301', '2024-06-15', 165.5, 29.2, 1.1, '2026-06-15', 92, 'Healthy', 'Bay 5 - Packaging & Shipping', 'Bosch Packaging');

-- 3. TELEMETRY LOGS
INSERT INTO telemetry_logs (machine_id, temperature, tool_wear, vibration, recorded_at) VALUES
('CNC-01', 78.4, 64.2, 2.4, NOW() - INTERVAL '5 minutes'),
('CNC-01', 77.1, 64.1, 2.3, NOW() - INTERVAL '15 minutes'),
('ROB-02', 42.1, 18.5, 0.8, NOW() - INTERVAL '5 minutes'),
('ROB-02', 41.8, 18.5, 0.7, NOW() - INTERVAL '20 minutes'),
('IMM-03', 112.8, 82.1, 5.8, NOW() - INTERVAL '2 minutes'),
('IMM-03', 110.5, 82.0, 5.5, NOW() - INTERVAL '10 minutes'),
('CONV-04', 35.6, 22.4, 1.2, NOW() - INTERVAL '5 minutes'),
('AGV-05', 55.2, 51.0, 3.1, NOW() - INTERVAL '5 minutes'),
('HYD-06', 49.3, 34.6, 1.9, NOW() - INTERVAL '5 minutes'),
('LSR-07', 38.4, 12.8, 0.4, NOW() - INTERVAL '5 minutes'),
('PKG-08', 165.5, 29.2, 1.1, NOW() - INTERVAL '5 minutes');

-- 4. MAINTENANCE LOGS
INSERT INTO maintenance_logs (id, machine_id, technician_id, technician, date, type, parts_replaced, remarks) VALUES
('m-101', 'CNC-01', 2, 'Alex Rivera', '2026-05-18', 'Calibration', 'None (Lubricated spindle)', 'Scheduled spindle lubrication and speed calibration. Tool wear is increasing steadily, monitor spindle bearings.'),
('m-102', 'CNC-01', 2, 'Alex Rivera', '2026-02-14', 'Scheduled', 'Cooling Fan, Filter', 'Replaced faulty intake fan. Temperature stabilized after service.'),
('m-103', 'ROB-02', 2, 'Alex Rivera', '2026-06-22', 'Scheduled', 'Joint 3 Gear Harness', 'Preventative replacement of wiring harness on joints. Joint movement is within spec.'),
('m-104', 'IMM-03', 2, 'Alex Rivera', '2026-04-10', 'Breakdown', 'Hydraulic Seal, Pressure Valve', 'Emergency service due to hydraulic line pressure drop. Replaced seal and calibrated pressure.'),
('m-105', 'IMM-03', 2, 'Alex Rivera', '2025-10-15', 'Scheduled', 'Heating Elements', 'Replaced band heaters in chamber 2 and 3.'),
('m-106', 'CONV-04', 2, 'Alex Rivera', '2026-06-01', 'Scheduled', 'Drive Belt, Roller Bearings', 'Regular belt replacement. Lubed all idle rollers.'),
('m-107', 'AGV-05', 2, 'Alex Rivera', '2026-05-02', 'Scheduled', 'Caster Wheels', 'Replaced worn polyurethane tires. Battery health at 81% capacity.'),
('m-108', 'HYD-06', 2, 'Alex Rivera', '2026-03-30', 'Scheduled', 'O-Ring Seal Kit', 'Annual press overhaul. Repacked main cylinder seals. System holding pressure within 0.5% tolerance.'),
('m-109', 'LSR-07', 2, 'Alex Rivera', '2026-05-10', 'Calibration', 'Laser Optics Protective Glass', 'Cleaned resonator mirrors, swapped out protective glass. Beam alignment calibration complete.'),
('m-110', 'PKG-08', 2, 'Alex Rivera', '2026-06-15', 'Scheduled', 'Heating Element Block, Cutting Knife', 'Annual refurbishment. Replaced heat sealing jaws and rotary cutting knife. Sealed alignment verified.');

-- 5. DEFECT LOGS
INSERT INTO defect_logs (id, machine_id, product_id, type, severity, quantity, inspector_id, inspector, date, notes) VALUES
('d-201', 'CNC-01', 'PRD-CNC-882', 'Surface Roughness', 'Minor', 2, 3, 'Lisa Cooper', '2026-07-10', 'Minor tool marks on the outer flange. Adjust feed rate.'),
('d-202', 'IMM-03', 'PRD-PLA-009', 'Dimensional Warping', 'Critical', 12, 3, 'Lisa Cooper', '2026-07-10', 'Major warping due to cooling rate mismatch. Corresponds with chamber overheating.'),
('d-203', 'IMM-03', 'PRD-PLA-015', 'Flash Defect', 'Major', 8, 3, 'Lisa Cooper', '2026-07-09', 'Excess plastic leaking past molds. Indicates pressure valve seal wearing off.'),
('d-204', 'HYD-06', 'PRD-MET-991', 'Surface Microcrack', 'Major', 3, 3, 'Lisa Cooper', '2026-07-08', 'Hairline cracks detected on corner folds. Suggest slowing press stroke rate.');

-- 6. ALERTS
INSERT INTO alerts (id, machine_id, severity, timestamp, title, suggested_action, acknowledged) VALUES
('alert-1', 'IMM-03', 'Critical', '2026-07-10 21:45:12+00', 'Chamber Overheating (112.8°C)', 'Shutdown injection heater immediately and verify hydraulic cooler line flow.', FALSE),
('alert-2', 'IMM-03', 'Critical', '2026-07-10 21:50:00+00', 'Excessive Vibration Detected (5.8 mm/s)', 'Inspect hydraulic cylinder clamping bolts. Check for pressure spikes.', FALSE),
('alert-3', 'CNC-01', 'Warning', '2026-07-10 20:30:15+00', 'High Spindle Temperature (78.4°C)', 'Check coolant flow rates and verify tool loading settings.', FALSE),
('alert-4', 'AGV-05', 'Warning', '2026-07-10 19:15:40+00', 'AGV Excessive Caster Vibration (3.1 mm/s)', 'Schedule drive wheel inspection. Clear debris from floor guidance track.', FALSE);

-- 7. SYSTEM SETTINGS
INSERT INTO system_settings (id, temp_threshold, tool_wear_threshold, vibration_threshold, technicians, defect_types, service_types, severities) VALUES
(1, 85.00, 75.00, 4.00,
'["Admin User", "Alex Rivera", "Lisa Cooper", "Operator User"]'::jsonb,
'["Surface Roughness", "Dimensional Warping", "Flash Defect", "Surface Microcrack", "Sealing Tear", "Other"]'::jsonb,
'["Scheduled", "Calibration", "Breakdown", "Audit"]'::jsonb,
'["Minor", "Major", "Critical"]'::jsonb);

SELECT setval('system_settings_id_seq', (SELECT MAX(id) FROM system_settings));
