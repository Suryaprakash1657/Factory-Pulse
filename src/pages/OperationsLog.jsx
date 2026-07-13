import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  ShieldAlert, 
  Send,
  Calendar,
  User,
  Settings as ToolIcon,
  Tag,
  ClipboardList
} from 'lucide-react';

export default function OperationsLog({ 
  machines, 
  prefilledMachineId, 
  setPrefilledMachineId,
  onAddMaintenanceLog, 
  onAddDefectReport, 
  settings 
}) {
  const [activeTab, setActiveTab] = useState('maintenance');

  // If a machine ID was prefilled (e.g. from the Details "Schedule Servicing" shortcut),
  // make sure we default to the maintenance tab.
  useEffect(() => {
    if (prefilledMachineId) {
      setActiveTab('maintenance');
      setMaintMachine(prefilledMachineId);
    }
  }, [prefilledMachineId]);

  // Tab 1: Maintenance Log Form State
  const [maintMachine, setMaintMachine] = useState(prefilledMachineId || (machines[0]?.id || ''));
  const [maintDate, setMaintDate] = useState(new Date().toISOString().split('T')[0]);
  const [maintType, setMaintType] = useState('Scheduled');
  const [maintTechnician, setMaintTechnician] = useState(settings.technicians[0]);
  const [maintParts, setMaintParts] = useState('');
  const [maintRemarks, setMaintRemarks] = useState('');

  // Tab 2: Defect Report Form State
  const [defectMachine, setDefectMachine] = useState(machines[0]?.id || '');
  const [defectProductId, setDefectProductId] = useState('');
  const [defectType, setDefectType] = useState(settings.defectTypes[0]);
  const [defectSeverity, setDefectSeverity] = useState('Minor');
  const [defectQty, setDefectQty] = useState(1);
  const [defectNotes, setDefectNotes] = useState('');

  const handleMaintSubmit = (e) => {
    e.preventDefault();
    if (!maintMachine) return;

    const logEntry = {
      id: `m-${Date.now()}`,
      date: maintDate,
      type: maintType,
      technician: maintTechnician,
      partsReplaced: maintParts || 'None',
      remarks: maintRemarks || 'No issues reported.'
    };

    onAddMaintenanceLog(maintMachine, logEntry);

    // Reset remarks and parts, clear prefills
    setMaintParts('');
    setMaintRemarks('');
    if (prefilledMachineId) {
      setPrefilledMachineId(null);
    }
  };

  const handleDefectSubmit = (e) => {
    e.preventDefault();
    if (!defectMachine || !defectProductId) return;

    const defectEntry = {
      id: `d-${Date.now()}`,
      productId: defectProductId.toUpperCase(),
      type: defectType,
      severity: defectSeverity,
      quantity: Number(defectQty),
      inspector: "Sarah Jenkins", // default log-in technician
      date: new Date().toISOString().split('T')[0],
      notes: defectNotes || 'No notes.'
    };

    onAddDefectReport(defectMachine, defectEntry);

    // Reset defect inputs
    setDefectProductId('');
    setDefectNotes('');
    setDefectQty(1);
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Tabs Switcher */}
      <div className="card" style={{ marginBottom: 0, padding: '12px 24px' }}>
        <div className="tabs-header" style={{ marginBottom: 0, borderBottom: 'none' }}>
          <button 
            className={`tab-btn ${activeTab === 'maintenance' ? 'active' : ''}`}
            onClick={() => setActiveTab('maintenance')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wrench size={16} />
              Maintenance Log Form
            </div>
          </button>
          
          <button 
            className={`tab-btn ${activeTab === 'defect' ? 'active' : ''}`}
            onClick={() => setActiveTab('defect')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={16} />
              Quality Defect Report
            </div>
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === 'maintenance' ? (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <ClipboardList size={20} style={{ color: 'var(--primary)' }} />
              Log Preventive & Corrective Maintenance
            </h2>
          </div>

          <form onSubmit={handleMaintSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Select Target Asset *</label>
                <select 
                  className="form-control"
                  value={maintMachine}
                  onChange={(e) => setMaintMachine(e.target.value)}
                  required
                >
                  {machines.map(m => (
                    <option key={m.id} value={m.id}>{m.id} - {m.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Service Completion Date *</label>
                <input 
                  type="date" 
                  className="form-control"
                  value={maintDate}
                  onChange={(e) => setMaintDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Service Category *</label>
                <select 
                  className="form-control"
                  value={maintType}
                  onChange={(e) => setMaintType(e.target.value)}
                >
                  {settings.serviceTypes.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Assigned Technician *</label>
                <select 
                  className="form-control"
                  value={maintTechnician}
                  onChange={(e) => setMaintTechnician(e.target.value)}
                >
                  {settings.technicians.map(tech => (
                    <option key={tech} value={tech}>{tech}</option>
                  ))}
                </select>
              </div>

              <div className="form-group full-width">
                <label>Replacement Parts / Consumables</label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="e.g. Ball bearing, Spindle motor belt, Filter (Leave blank if none)" 
                  value={maintParts}
                  onChange={(e) => setMaintParts(e.target.value)}
                />
              </div>

              <div className="form-group full-width">
                <label>Detailed Remarks & Alignment Notes *</label>
                <textarea 
                  className="form-control"
                  style={{ minHeight: '120px', resize: 'vertical' }}
                  placeholder="Describe work completed, calibration levels, and follow-up warnings..."
                  value={maintRemarks}
                  onChange={(e) => setMaintRemarks(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                <Send size={16} />
                Submit Maintenance Record
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <ShieldAlert size={20} style={{ color: 'var(--warning)' }} />
              Submit Product Quality Defect Report
            </h2>
          </div>

          <form onSubmit={handleDefectSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Producing Asset *</label>
                <select 
                  className="form-control"
                  value={defectMachine}
                  onChange={(e) => setDefectMachine(e.target.value)}
                  required
                >
                  {machines.map(m => (
                    <option key={m.id} value={m.id}>{m.id} - {m.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Product Batch ID *</label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="e.g. PRD-PLA-994" 
                  value={defectProductId}
                  onChange={(e) => setDefectProductId(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Quality Defect Category *</label>
                <select 
                  className="form-control"
                  value={defectType}
                  onChange={(e) => setDefectType(e.target.value)}
                >
                  {settings.defectTypes.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Severity Level *</label>
                <select 
                  className="form-control"
                  value={defectSeverity}
                  onChange={(e) => setDefectSeverity(e.target.value)}
                >
                  {settings.severities.map(sev => (
                    <option key={sev} value={sev}>{sev}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Quantity Rejected *</label>
                <input 
                  type="number" 
                  className="form-control"
                  min="1"
                  value={defectQty}
                  onChange={(e) => setDefectQty(e.target.value)}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label>Inspector Findings & Quality Control Notes *</label>
                <textarea 
                  className="form-control"
                  style={{ minHeight: '120px', resize: 'vertical' }}
                  placeholder="Detail visible defects, physical parameters, measurement errors, and recommended machine adjustment..."
                  value={defectNotes}
                  onChange={(e) => setDefectNotes(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', background: 'var(--grad-warning)' }}>
                <Send size={16} />
                Submit Defect & Quarantine Batch
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
