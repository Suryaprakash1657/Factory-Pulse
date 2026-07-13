import React, { useState } from 'react';
import KPICards from '../components/KPICards';
import { TemperatureTrendChart, DefectsTrendChart } from '../components/SVGLines';
import { 
  ArrowUpDown, 
  ChevronRight, 
  AlertTriangle, 
  Check, 
  Calendar,
  User,
  Wrench,
  Thermometer
} from 'lucide-react';

export default function Dashboard({ 
  machines, 
  alerts, 
  defects, 
  onAcknowledgeAlert, 
  onViewDetails,
  searchQuery 
}) {
  const [sortField, setSortField] = useState('healthScore');
  const [sortAsc, setSortAsc] = useState(false); // Default: lowest health score first to highlight problems!

  // 1. Sort & Filter Machine Health Table
  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const filteredMachines = machines.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedMachines = [...filteredMachines].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    // Handle status sorting (Critical > Warning > Healthy)
    if (sortField === 'status') {
      const statusWeight = { 'Critical': 3, 'Warning': 2, 'Healthy': 1 };
      valA = statusWeight[a.status] || 0;
      valB = statusWeight[b.status] || 0;
    }

    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  // 2. Compile Recent Maintenance Logs for Timeline
  const allLogs = [];
  machines.forEach(m => {
    m.maintenanceHistory.forEach(log => {
      allLogs.push({
        machineId: m.id,
        machineName: m.name,
        ...log
      });
    });
  });
  // Sort logs by date desc
  const sortedLogs = allLogs.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);

  // 3. Filter Recent Alerts (Unacknowledged first)
  const activeAlerts = alerts.filter(a => !a.acknowledged).slice(0, 4);

  // Calculate live average temperature trend points
  // Let's pass some historical points that are slightly offset
  const tempChartData = [
    { label: "15:00", value: 54 },
    { label: "16:00", value: 58 },
    { label: "17:00", value: 65 },
    { label: "18:00", value: 62 },
    { label: "19:00", value: 71 },
    { label: "20:00", value: 75 },
    { label: "21:00", value: 80 },
    { label: "22:00", value: Math.round(machines.reduce((acc, m) => acc + m.temperature, 0) / machines.length) }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* KPI Overviews */}
      <KPICards machines={machines} defects={defects} />

      <div className="dashboard-grid">
        {/* Left Side: Table & Charts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Machine Health Table */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title">
                <Thermometer size={20} style={{ color: 'var(--primary)' }} />
                Live Machine Health Registry
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                Showing {sortedMachines.length} of {machines.length} assets
              </span>
            </div>
            
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th className="sortable" onClick={() => handleSort('id')}>
                      Machine ID <ArrowUpDown size={12} />
                    </th>
                    <th className="sortable" onClick={() => handleSort('name')}>
                      Machine Name <ArrowUpDown size={12} />
                    </th>
                    <th className="sortable" onClick={() => handleSort('temperature')}>
                      Temperature <ArrowUpDown size={12} />
                    </th>
                    <th className="sortable" onClick={() => handleSort('toolWear')}>
                      Tool Wear <ArrowUpDown size={12} />
                    </th>
                    <th className="sortable" onClick={() => handleSort('healthScore')}>
                      Health Score <ArrowUpDown size={12} />
                    </th>
                    <th className="sortable" onClick={() => handleSort('status')}>
                      Current Status <ArrowUpDown size={12} />
                    </th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedMachines.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                        No machines match your search.
                      </td>
                    </tr>
                  ) : (
                    sortedMachines.map((m) => (
                      <tr 
                        key={m.id} 
                        className="table-row-clickable" 
                        onDoubleClick={() => onViewDetails(m.id)}
                      >
                        <td style={{ fontWeight: 600 }}>{m.id}</td>
                        <td>{m.name}</td>
                        <td>
                          <span style={{ 
                            color: m.temperature > 85 ? 'var(--danger)' : m.temperature > 70 ? 'var(--warning)' : 'inherit',
                            fontWeight: m.temperature > 70 ? 600 : 'normal'
                          }}>
                            {m.temperature.toFixed(1)}°C
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <div className="progress-bar-container">
                              <div 
                                className={`progress-bar-fill ${m.toolWear > 75 ? 'high' : m.toolWear > 50 ? 'medium' : 'safe'}`}
                                style={{ width: `${m.toolWear}%` }}
                              />
                            </div>
                            <span>{m.toolWear.toFixed(1)}%</span>
                          </div>
                        </td>
                        <td>
                          <strong style={{ 
                            color: m.healthScore > 80 ? 'var(--success)' : m.healthScore > 50 ? 'var(--warning)' : 'var(--danger)' 
                          }}>
                            {m.healthScore}%
                          </strong>
                        </td>
                        <td>
                          <span className={`status-badge ${m.status.toLowerCase()}`}>
                            <span className={`dot ${m.status.toLowerCase()}`}></span>
                            {m.status}
                          </span>
                        </td>
                        <td>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                            onClick={() => onViewDetails(m.id)}
                          >
                            Details
                            <ChevronRight size={12} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Telemetry Charts side by side */}
          <div className="charts-split">
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-header">
                <h3 className="card-title">Live Mean Temp Trend</h3>
              </div>
              <TemperatureTrendChart data={tempChartData} />
            </div>
            
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-header">
                <h3 className="card-title">Daily Defects History</h3>
              </div>
              <DefectsTrendChart />
            </div>
          </div>

          {/* Maintenance Activity Timeline */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title">
                <Wrench size={18} style={{ color: 'var(--primary)' }} />
                Maintenance Activity Timeline
              </h2>
            </div>
            <div className="timeline">
              {sortedLogs.map((log) => (
                <div className="timeline-item" key={log.id}>
                  <div className={`timeline-dot ${
                    log.type === 'Breakdown' ? 'danger' : log.type === 'Calibration' ? 'primary' : 'success'
                  }`} />
                  <div className="timeline-content">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="timeline-time">
                        <Calendar size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                        {log.date}
                      </span>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
                        {log.machineName} ({log.machineId})
                      </span>
                    </div>
                    <h4 className="timeline-title">{log.type} Service Completed</h4>
                    <p className="timeline-desc">{log.remarks}</p>
                    <div style={{ display: 'flex', gap: '12px', marginTop: '6px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      <span><strong>Tech:</strong> {log.technician}</span>
                      <span><strong>Replaced:</strong> {log.partsReplaced}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Side: Alerts */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card" style={{ height: '100%', minHeight: '400px' }}>
            <div className="card-header">
              <h2 className="card-title">
                <AlertTriangle size={20} style={{ color: 'var(--warning)' }} />
                Live Incident Room
              </h2>
              <span className="badge-count" style={{ position: 'relative', top: 'unset', right: 'unset' }}>
                {alerts.filter(a => !a.acknowledged).length} Active
              </span>
            </div>

            <div className="alerts-list">
              {activeAlerts.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', color: 'var(--text-muted)', textAlign: 'center' }}>
                  <Check size={48} style={{ color: 'var(--success)', marginBottom: '12px' }} />
                  <h3>All Systems Clear</h3>
                  <p style={{ fontSize: '0.8rem', marginTop: '6px' }}>No warnings or overheating issues reported.</p>
                </div>
              ) : (
                activeAlerts.map((alert) => (
                  <div key={alert.id} className={`alert-item-card ${alert.severity.toLowerCase()}`}>
                    <div className="alert-item-header">
                      <span className="alert-item-title">{alert.title}</span>
                      <span className={`status-badge ${alert.severity.toLowerCase()}`} style={{ padding: '2px 6px', fontSize: '0.65rem' }}>
                        {alert.severity}
                      </span>
                    </div>
                    
                    <div className="alert-item-meta">
                      <span>Machine: <strong>{alert.machineId}</strong></span>
                      <span>•</span>
                      <span>{alert.timestamp}</span>
                    </div>

                    <div className="alert-item-action">
                      <strong>Recommended Action:</strong> {alert.suggestedAction}
                    </div>

                    <div className="alert-item-footer">
                      <button 
                        className="alert-action-btn"
                        onClick={() => onAcknowledgeAlert(alert.id)}
                      >
                        Acknowledge Alert
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
