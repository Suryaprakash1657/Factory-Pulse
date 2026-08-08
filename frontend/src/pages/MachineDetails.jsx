import React from 'react';
import HealthGauge from '../components/HealthGauge';
import { TemperatureTrendChart } from '../components/SVGLines';
import { 
  ArrowLeft, 
  MapPin, 
  Layers, 
  Calendar, 
  User, 
  Wrench, 
  AlertTriangle, 
  Activity,
  CheckCircle,
  Clock,
  ChevronRight
} from 'lucide-react';

export default function MachineDetails({ 
  machineId, 
  machine: machineProp,
  machines, 
  onBack, 
  onScheduleMaintenanceShortcut,
  currentUser
}) {
  const machine = machineProp || machines.find(m => m.id === machineId);

  // If no machine found or selected, display list selector
  if (!machine) {
    return (
      <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
        <Activity size={48} style={{ color: 'var(--primary)', marginBottom: '16px' }} />
        <h2>Select an Asset to View Diagnostics</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          Choose a machine from the Assets registry or click details in the main table.
        </p>
        <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={onBack}>
          Go to Assets List
        </button>
      </div>
    );
  }

  // Generate predictive risk analysis text dynamically
  const getRiskAnalysis = () => {
    if (machine.healthScore < 50) {
      return {
        title: "CRITICAL FAILURE PREDICTED (92% LIKELIHOOD)",
        desc: `High temperature (${machine.temperature.toFixed(1)}°C) and critical vibration (${machine.vibration.toFixed(1)} mm/s) indicate bearing degradation. Structural tool wear is at ${machine.toolWear.toFixed(1)}%. Immediate technician intervention is required.`,
        severity: "Critical",
        color: "var(--danger)"
      };
    } else if (machine.healthScore < 80) {
      return {
        title: "ELEVATED PREDICTIVE WEAR RISK (40% LIKELIHOOD)",
        desc: `Thermal indicators show mild friction build-up. Spindle tool wear is currently ${machine.toolWear.toFixed(1)}% which is approaching threshold. Suggest scheduling calibration and cutter exchange within the next 48 production hours.`,
        severity: "Warning",
        color: "var(--warning)"
      };
    } else {
      return {
        title: "NOMINAL AND DEGRADATION SAFE",
        desc: "All sensor nodes report normal operational metrics. Vibration patterns are damp, temperatures are steady. Predictive analytics indicate 98.4% uptime stability for the next 150 running hours.",
        severity: "Healthy",
        color: "var(--success)"
      };
    }
  };

  const risk = getRiskAnalysis();

  // Create simulated history points for the specific machine
  const historicalTempData = [
    { label: "18:00", value: Math.max(30, machine.temperature - 6) },
    { label: "19:00", value: Math.max(30, machine.temperature - 2) },
    { label: "20:00", value: Math.max(30, machine.temperature - 5) },
    { label: "21:00", value: Math.max(30, machine.temperature + 3) },
    { label: "22:00", value: machine.temperature }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Detail Header / Nav back */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} />
          Back to Asset Registry
        </button>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Last Telemetry Update: <strong>Just Now (Real-time)</strong>
        </span>
      </div>

      <div className="machine-details-grid">
        {/* Left Column: Health Score, Sensors, Machine Profile */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Health Gauge Card */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">Real-time Asset Health</h3>
            </div>
            <HealthGauge score={machine.healthScore} />
          </div>

          {/* Core Machine Info Profile */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">Asset Specification</h3>
            </div>
            <div className="details-list-grid">
              <div className="details-list-item">
                <span className="details-label">Machine ID</span>
                <span className="details-value">{machine.id}</span>
              </div>
              <div className="details-list-item">
                <span className="details-label">Model Name</span>
                <span className="details-value">{machine.name}</span>
              </div>
              <div className="details-list-item">
                <span className="details-label">Category Type</span>
                <span className="details-value">{machine.type}</span>
              </div>
              <div className="details-list-item">
                <span className="details-label">Serial Model</span>
                <span className="details-value"><code>{machine.model}</code></span>
              </div>
              <div className="details-list-item">
                <span className="details-label">Installed Location</span>
                <span className="details-value">
                  <MapPin size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                  {machine.location}
                </span>
              </div>
              <div className="details-list-item">
                <span className="details-label">OEM Maker</span>
                <span className="details-value">{machine.manufacturer}</span>
              </div>
              <div className="details-list-item">
                <span className="details-label">Commission Date</span>
                <span className="details-value">
                  <Calendar size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                  {machine.installationDate}
                </span>
              </div>
              <div className="details-list-item">
                <span className="details-label">Last Inspected</span>
                <span className="details-value">{machine.lastMaintenance}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Sensors, Temp Graph, Maintenance Logs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Live Sensor Telemetry */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">Live Sensor Feeds</h3>
              <span className={`status-badge ${machine.status.toLowerCase()}`}>
                <span className={`dot ${machine.status.toLowerCase()}`}></span>
                {machine.status}
              </span>
            </div>
            
            <div className="telemetry-grid">
              {/* Temperature */}
              <div className="telemetry-block" style={{ borderLeft: `3px solid ${
                machine.temperature > 85 ? 'var(--danger)' : machine.temperature > 70 ? 'var(--warning)' : 'var(--success)'
              }` }}>
                <div className="telemetry-block-label">Temperature</div>
                <div className="telemetry-block-value">
                  {machine.temperature.toFixed(1)}
                  <span className="telemetry-block-unit">°C</span>
                </div>
              </div>

              {/* Tool Wear */}
              <div className="telemetry-block" style={{ borderLeft: `3px solid ${
                machine.toolWear > 75 ? 'var(--danger)' : machine.toolWear > 50 ? 'var(--warning)' : 'var(--success)'
              }` }}>
                <div className="telemetry-block-label">Tool Cutter Wear</div>
                <div className="telemetry-block-value">
                  {machine.toolWear.toFixed(1)}
                  <span className="telemetry-block-unit">%</span>
                </div>
              </div>

              {/* Vibration */}
              <div className="telemetry-block" style={{ borderLeft: `3px solid ${
                machine.vibration > 4.0 ? 'var(--danger)' : machine.vibration > 2.0 ? 'var(--warning)' : 'var(--success)'
              }` }}>
                <div className="telemetry-block-label">Vibration G-Force</div>
                <div className="telemetry-block-value">
                  {machine.vibration.toFixed(1)}
                  <span className="telemetry-block-unit">mm/s</span>
                </div>
              </div>
            </div>
          </div>

          {/* Predictive Maintenance & Risk Alert */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">Predictive Maintenance Forecast</h3>
            </div>
            <div className="risk-alert-box" style={{ 
              borderColor: risk.severity === 'Critical' ? 'rgba(239, 68, 68, 0.2)' : risk.severity === 'Warning' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)',
              backgroundColor: risk.severity === 'Critical' ? 'rgba(239, 68, 68, 0.04)' : risk.severity === 'Warning' ? 'rgba(245, 158, 11, 0.04)' : 'rgba(16, 185, 129, 0.04)'
            }}>
              <div className="risk-alert-title" style={{ color: risk.color }}>
                <AlertTriangle size={18} />
                {risk.title}
              </div>
              <p className="risk-alert-desc">{risk.desc}</p>
              {(currentUser?.role === 'Admin' || currentUser?.role === 'Maintenance Engineer') && machine.healthScore < 80 && (
                <div style={{ marginTop: '8px' }}>
                  <button 
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    onClick={() => onScheduleMaintenanceShortcut(machine.id)}
                  >
                    <Wrench size={12} />
                    Schedule Servicing Now
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Temperature history spark chart */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">Temperature Telemetry Trend (5h Window)</h3>
            </div>
            <TemperatureTrendChart data={historicalTempData} title="Thermal Log" />
          </div>

          {/* Maintenance History table */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">Recent Service History</h3>
            </div>
            <div className="table-container">
              {(!machine.maintenanceHistory || machine.maintenanceHistory.length === 0) ? (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No maintenance records on file.
                </div>
              ) : (
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Service Date</th>
                      <th>Service Type</th>
                      <th>Technician</th>
                      <th>Parts Swapped</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(machine.maintenanceHistory || []).map((h, i) => (
                      <tr key={h.id || i}>
                        <td style={{ fontWeight: 600 }}>{h.date}</td>
                        <td>
                          <span className={`status-badge ${
                            h.type === 'Breakdown' ? 'critical' : h.type === 'Calibration' ? 'warning' : 'healthy'
                          }`} style={{ fontSize: '0.7rem' }}>
                            {h.type}
                          </span>
                        </td>
                        <td>{h.technician}</td>
                        <td>{h.partsReplaced}</td>
                        <td style={{ whiteSpace: 'normal', minWidth: '180px', fontSize: '0.8rem' }}>{h.remarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Defect Log */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">Reported Quality Defects</h3>
            </div>
            <div className="table-container">
              {(!machine.defectHistory || machine.defectHistory.length === 0) ? (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <CheckCircle size={16} style={{ color: 'var(--success)' }} />
                  No quality defects reported. 100% yield compliance.
                </div>
              ) : (
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Product Batch</th>
                      <th>Defect Type</th>
                      <th>Severity</th>
                      <th>Qty Rejected</th>
                      <th>Inspector Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(machine.defectHistory || []).map((d, i) => (
                      <tr key={d.id || i}>
                        <td>{d.date}</td>
                        <td><code>{d.productId}</code></td>
                        <td>{d.type}</td>
                        <td>
                          <span className={`status-badge ${d.severity.toLowerCase()}`} style={{ fontSize: '0.7rem' }}>
                            {d.severity}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--danger)' }}>{d.quantity}</td>
                        <td style={{ whiteSpace: 'normal', minWidth: '160px', fontSize: '0.8rem' }}>{d.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
