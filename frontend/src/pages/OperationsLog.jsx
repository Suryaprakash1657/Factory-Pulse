import React, { useState, useEffect, useCallback } from 'react';
import { 
  Wrench, 
  ShieldAlert, 
  Send,
  Calendar,
  User,
  ClipboardList,
  History,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search
} from 'lucide-react';
import { 
  getMachines, 
  getMaintenanceHistory, 
  getDefects 
} from '../services/factoryService';

export default function OperationsLog({ 
  prefilledMachineId, 
  setPrefilledMachineId,
  onAddMaintenanceLog, 
  onAddDefectReport, 
  settings,
  currentUser
}) {
  const [activeTab, setActiveTab] = useState(() => {
    if (currentUser?.role === 'Quality Inspector') {
      return 'defect';
    }
    if (currentUser?.role === 'Operator') {
      return 'maintHistory';
    }
    return 'maintenance';
  });

  // Machine selector dropdown choices loaded from server (all machines)
  const [allMachines, setAllMachines] = useState([]);
  
  // History tab states
  const [maintLogs, setMaintLogs] = useState([]);
  const [maintLoading, setMaintLoading] = useState(false);
  const [maintPage, setMaintPage] = useState(1);
  const [maintTotal, setMaintTotal] = useState(0);
  const [maintTotalPages, setMaintTotalPages] = useState(0);
  
  const [maintMachineSearch, setMaintMachineSearch] = useState('');
  const [maintTechSearch, setMaintTechSearch] = useState('');
  const [maintStartDateFilter, setMaintStartDateFilter] = useState('');
  const [maintEndDateFilter, setMaintEndDateFilter] = useState('');
  const [maintTypeFilter, setMaintTypeFilter] = useState('All');

  const [defectLogs, setDefectLogs] = useState([]);
  const [defectLoading, setDefectLoading] = useState(false);
  const [defectPage, setDefectPage] = useState(1);
  const [defectTotal, setDefectTotal] = useState(0);
  const [defectTotalPages, setDefectTotalPages] = useState(0);

  const [defectMachineSearch, setDefectMachineSearch] = useState('');
  const [defectInspectorSearch, setDefectInspectorSearch] = useState('');
  const [defectSeverityFilter, setDefectSeverityFilter] = useState('All');
  const [defectStartDateFilter, setDefectStartDateFilter] = useState('');
  const [defectEndDateFilter, setDefectEndDateFilter] = useState('');

  // Load all machines for select fields on mount
  useEffect(() => {
    const fetchMachinesList = async () => {
      try {
        const res = await getMachines({ limit: 1000, sortBy: 'id', sortOrder: 'asc' });
        if (res && res.data) {
          setAllMachines(res.data);
          
          // Set initial form selection defaults once list loads
          if (!prefilledMachineId && res.data.length > 0) {
            setMaintMachine(res.data[0].id);
            setDefectMachine(res.data[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load machinery for log creation selectors:", err);
      }
    };
    fetchMachinesList();
  }, [prefilledMachineId]);

  // Tab 1: Maintenance Log Form State
  const [maintMachine, setMaintMachine] = useState(prefilledMachineId || '');
  const [maintDate, setMaintDate] = useState(new Date().toISOString().split('T')[0]);
  const [maintType, setMaintType] = useState('Scheduled');
  const [maintTechnician, setMaintTechnician] = useState(settings.technicians[0] || 'Alex Rivera');
  const [maintParts, setMaintParts] = useState('');
  const [maintRemarks, setMaintRemarks] = useState('');

  // Tab 2: Defect Report Form State
  const [defectMachine, setDefectMachine] = useState('');
  const [defectProductId, setDefectProductId] = useState('');
  const [defectType, setDefectType] = useState(settings.defectTypes[0] || 'Surface Roughness');
  const [defectSeverity, setDefectSeverity] = useState('Minor');
  const [defectQty, setDefectQty] = useState(1);
  const [defectNotes, setDefectNotes] = useState('');

  // Prefill check
  useEffect(() => {
    if (prefilledMachineId) {
      setActiveTab('maintenance');
      setMaintMachine(prefilledMachineId);
    }
  }, [prefilledMachineId]);

  // Sync Form dropdown default if settings technician / defect type load after mount
  useEffect(() => {
    if (settings.technicians?.length > 0) {
      setMaintTechnician(settings.technicians[0]);
    }
  }, [settings.technicians]);

  useEffect(() => {
    if (settings.defectTypes?.length > 0) {
      setDefectType(settings.defectTypes[0]);
    }
  }, [settings.defectTypes]);

  // Fetch Maintenance Logs History
  const fetchMaintenanceHistory = useCallback(async () => {
    setMaintLoading(true);
    try {
      const res = await getMaintenanceHistory({
        page: maintPage,
        limit: 15,
        machine: maintMachineSearch || undefined,
        technician: maintTechSearch || undefined,
        startDate: maintStartDateFilter || undefined,
        endDate: maintEndDateFilter || undefined,
        type: maintTypeFilter !== 'All' ? maintTypeFilter : undefined
      });
      if (res) {
        setMaintLogs(res.data || []);
        setMaintTotal(res.total || 0);
        setMaintTotalPages(res.totalPages || 0);
      }
    } catch (err) {
      console.error('Failed to load maintenance logs:', err);
    } finally {
      setMaintLoading(false);
    }
  }, [maintPage, maintMachineSearch, maintTechSearch, maintStartDateFilter, maintEndDateFilter, maintTypeFilter]);

  // Fetch Defect Logs History
  const fetchDefectsHistory = useCallback(async () => {
    setDefectLoading(true);
    try {
      const res = await getDefects({
        page: defectPage,
        limit: 15,
        machine: defectMachineSearch || undefined,
        inspector: defectInspectorSearch || undefined,
        severity: defectSeverityFilter !== 'All' ? defectSeverityFilter : undefined,
        startDate: defectStartDateFilter || undefined,
        endDate: defectEndDateFilter || undefined
      });
      if (res) {
        setDefectLogs(res.data || []);
        setDefectTotal(res.total || 0);
        setDefectTotalPages(res.totalPages || 0);
      }
    } catch (err) {
      console.error('Failed to load defect reports:', err);
    } finally {
      setDefectLoading(false);
    }
  }, [defectPage, defectMachineSearch, defectInspectorSearch, defectSeverityFilter, defectStartDateFilter, defectEndDateFilter]);

  // Load histories depending on active tab
  useEffect(() => {
    if (activeTab === 'maintHistory') {
      fetchMaintenanceHistory();
    } else if (activeTab === 'defectHistory') {
      fetchDefectsHistory();
    }
  }, [activeTab, fetchMaintenanceHistory, fetchDefectsHistory]);

  // Reset pagination on filter changes
  useEffect(() => {
    setMaintPage(1);
  }, [maintMachineSearch, maintTechSearch, maintStartDateFilter, maintEndDateFilter, maintTypeFilter]);

  useEffect(() => {
    setDefectPage(1);
  }, [defectMachineSearch, defectInspectorSearch, defectSeverityFilter, defectStartDateFilter, defectEndDateFilter]);

  const handleMaintSubmit = (e) => {
    e.preventDefault();
    const activeSelectedMachine = maintMachine || (allMachines[0]?.id || '');
    if (!activeSelectedMachine) return;

    const logEntry = {
      id: `m-${Date.now()}`,
      date: maintDate,
      type: maintType,
      technician: maintTechnician,
      partsReplaced: maintParts || 'None',
      remarks: maintRemarks || 'No issues reported.'
    };

    onAddMaintenanceLog(activeSelectedMachine, logEntry);

    // Reset remarks and parts, clear prefills
    setMaintParts('');
    setMaintRemarks('');
    if (prefilledMachineId) {
      setPrefilledMachineId(null);
    }
  };

  const handleDefectSubmit = (e) => {
    e.preventDefault();
    const activeSelectedMachine = defectMachine || (allMachines[0]?.id || '');
    if (!activeSelectedMachine || !defectProductId) return;

    const defectEntry = {
      id: `d-${Date.now()}`,
      productId: defectProductId.toUpperCase(),
      type: defectType,
      severity: defectSeverity,
      quantity: Number(defectQty),
      inspector: currentUser?.name || "Quality Controller",
      date: new Date().toISOString().split('T')[0],
      notes: defectNotes || 'No notes.'
    };

    onAddDefectReport(activeSelectedMachine, defectEntry);

    // Reset defect inputs
    setDefectProductId('');
    setDefectNotes('');
    setDefectQty(1);
  };

  return (
    <div style={{ maxWidth: activeTab.endsWith('History') ? '1100px' : '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Tabs Switcher */}
      <div className="card" style={{ marginBottom: 0, padding: '12px 24px' }}>
        <div className="tabs-header" style={{ marginBottom: 0, borderBottom: 'none', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {(currentUser?.role === 'Admin' || currentUser?.role === 'Maintenance Engineer') && (
            <button 
              className={`tab-btn ${activeTab === 'maintenance' ? 'active' : ''}`}
              onClick={() => setActiveTab('maintenance')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Wrench size={16} />
                Log Maintenance
              </div>
            </button>
          )}
          
          {(currentUser?.role === 'Admin' || currentUser?.role === 'Quality Inspector') && (
            <button 
              className={`tab-btn ${activeTab === 'defect' ? 'active' : ''}`}
              onClick={() => setActiveTab('defect')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldAlert size={16} />
                Log Quality Defect
              </div>
            </button>
          )}

          <button 
            className={`tab-btn ${activeTab === 'maintHistory' ? 'active' : ''}`}
            onClick={() => setActiveTab('maintHistory')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <History size={16} />
              Maintenance History
            </div>
          </button>

          <button 
            className={`tab-btn ${activeTab === 'defectHistory' ? 'active' : ''}`}
            onClick={() => setActiveTab('defectHistory')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <History size={16} />
              Quality Defect Logs
            </div>
          </button>
        </div>
      </div>

      {/* Tab 1: Log Maintenance Form */}
      {activeTab === 'maintenance' && (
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
                  disabled={currentUser?.role === 'Operator'}
                >
                  {allMachines.length === 0 ? (
                    <option value="">No assets registered</option>
                  ) : (
                    allMachines.map(m => (
                      <option key={m.id} value={m.id}>{m.id} - {m.name}</option>
                    ))
                  )}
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
                  disabled={currentUser?.role === 'Operator'}
                />
              </div>

              <div className="form-group">
                <label>Service Category *</label>
                <select 
                  className="form-control"
                  value={maintType}
                  onChange={(e) => setMaintType(e.target.value)}
                  disabled={currentUser?.role === 'Operator'}
                >
                  {(settings.serviceTypes || []).map(t => (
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
                  disabled={currentUser?.role === 'Operator'}
                >
                  {(settings.technicians || []).map(tech => (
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
                  disabled={currentUser?.role === 'Operator'}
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
                  disabled={currentUser?.role === 'Operator'}
                />
              </div>
            </div>

            {currentUser?.role !== 'Operator' && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <Send size={16} />
                  Submit Maintenance Record
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Tab 2: Log Defect Form */}
      {activeTab === 'defect' && (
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
                  disabled={currentUser?.role === 'Operator'}
                >
                  {allMachines.length === 0 ? (
                    <option value="">No assets registered</option>
                  ) : (
                    allMachines.map(m => (
                      <option key={m.id} value={m.id}>{m.id} - {m.name}</option>
                    ))
                  )}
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
                  disabled={currentUser?.role === 'Operator'}
                />
              </div>

              <div className="form-group">
                <label>Quality Defect Category *</label>
                <select 
                  className="form-control"
                  value={defectType}
                  onChange={(e) => setDefectType(e.target.value)}
                  disabled={currentUser?.role === 'Operator'}
                >
                  {(settings.defectTypes || []).map(t => (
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
                  disabled={currentUser?.role === 'Operator'}
                >
                  {(settings.severities || []).map(sev => (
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
                  disabled={currentUser?.role === 'Operator'}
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
                  disabled={currentUser?.role === 'Operator'}
                />
              </div>
            </div>

            {currentUser?.role !== 'Operator' && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="submit" className="btn btn-primary" style={{ width: '100%', background: 'var(--grad-warning)' }}>
                  <Send size={16} />
                  Submit Defect & Quarantine Batch
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Tab 3: Maintenance History logs */}
      {activeTab === 'maintHistory' && (
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: '16px' }}>
            <h2 className="card-title">
              <History size={18} style={{ color: 'var(--primary)' }} />
              Historical Servicing & Preventive Logs
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Total Logs: {maintTotal}
            </span>
          </div>

          {/* Filters Bar */}
          <div className="table-actions-bar" style={{ backgroundColor: 'var(--bg-app)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px' }}>
            <div className="filter-group" style={{ flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Filter size={14} className="text-secondary" />
                <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Filter:</span>
              </div>

              {/* Machine Search */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '8px', color: 'var(--text-secondary)' }} />
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="Machine ID..." 
                  style={{ padding: '6px 12px 6px 28px', fontSize: '0.8rem', width: '130px' }}
                  value={maintMachineSearch}
                  onChange={(e) => setMaintMachineSearch(e.target.value)}
                />
              </div>

              {/* Technician Search */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
                <User size={14} style={{ position: 'absolute', left: '8px', color: 'var(--text-secondary)' }} />
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="Technician..." 
                  style={{ padding: '6px 12px 6px 28px', fontSize: '0.8rem', width: '130px' }}
                  value={maintTechSearch}
                  onChange={(e) => setMaintTechSearch(e.target.value)}
                />
              </div>

              {/* Service Type Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Type:</span>
                <select 
                  className="form-control" 
                  style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                  value={maintTypeFilter}
                  onChange={(e) => setMaintTypeFilter(e.target.value)}
                >
                  <option value="All">All Types</option>
                  {(settings.serviceTypes || []).map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* Start Date */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>From:</span>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Calendar size={14} style={{ position: 'absolute', left: '8px', color: 'var(--text-secondary)' }} />
                  <input 
                    type="date" 
                    className="form-control"
                    style={{ padding: '4px 8px 4px 28px', fontSize: '0.8rem' }}
                    value={maintStartDateFilter}
                    onChange={(e) => setMaintStartDateFilter(e.target.value)}
                  />
                </div>
              </div>

              {/* End Date */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>To:</span>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Calendar size={14} style={{ position: 'absolute', left: '8px', color: 'var(--text-secondary)' }} />
                  <input 
                    type="date" 
                    className="form-control"
                    style={{ padding: '4px 8px 4px 28px', fontSize: '0.8rem' }}
                    value={maintEndDateFilter}
                    onChange={(e) => setMaintEndDateFilter(e.target.value)}
                  />
                </div>
              </div>
              
              {(maintMachineSearch || maintTechSearch || maintStartDateFilter || maintEndDateFilter || maintTypeFilter !== 'All') && (
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                  onClick={() => {
                    setMaintMachineSearch('');
                    setMaintTechSearch('');
                    setMaintStartDateFilter('');
                    setMaintEndDateFilter('');
                    setMaintTypeFilter('All');
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Machine ID</th>
                  <th>Service Date</th>
                  <th>Service Type</th>
                  <th>Assigned Technician</th>
                  <th>Parts Swapped</th>
                  <th>Detailed Remarks / Diagnostics</th>
                </tr>
              </thead>
              <tbody>
                {maintLoading ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                      Fetching historical maintenance files...
                    </td>
                  </tr>
                ) : maintLogs.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No maintenance records found matching query filter.
                    </td>
                  </tr>
                ) : (
                  maintLogs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{log.machineId}</td>
                      <td style={{ fontWeight: 500 }}>{log.date}</td>
                      <td>
                        <span className={`status-badge ${
                          log.type === 'Breakdown' ? 'critical' : log.type === 'Calibration' ? 'warning' : 'healthy'
                        }`} style={{ fontSize: '0.7rem' }}>
                          {log.type}
                        </span>
                      </td>
                      <td>{log.technician}</td>
                      <td>{log.partsReplaced || 'None'}</td>
                      <td style={{ whiteSpace: 'normal', minWidth: '220px', fontSize: '0.8rem' }}>{log.remarks}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {maintTotalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', padding: '0 8px' }}>
              <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                Page <strong>{maintPage}</strong> of <strong>{maintTotalPages}</strong> ({maintTotal} records)
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                  onClick={() => setMaintPage(prev => Math.max(1, prev - 1))}
                  disabled={maintPage === 1}
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                  onClick={() => setMaintPage(prev => Math.min(maintTotalPages, prev + 1))}
                  disabled={maintPage === maintTotalPages}
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Defect History logs */}
      {activeTab === 'defectHistory' && (
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: '16px' }}>
            <h2 className="card-title">
              <History size={18} style={{ color: 'var(--warning)' }} />
              Historical Product Defects & Quarantines
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Total Defects: {defectTotal}
            </span>
          </div>

          {/* Filters Bar */}
          <div className="table-actions-bar" style={{ backgroundColor: 'var(--bg-app)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px' }}>
            <div className="filter-group" style={{ flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Filter size={14} className="text-secondary" />
                <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Filter:</span>
              </div>

              {/* Machine Search */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '8px', color: 'var(--text-secondary)' }} />
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="Machine ID..." 
                  style={{ padding: '6px 12px 6px 28px', fontSize: '0.8rem', width: '130px' }}
                  value={defectMachineSearch}
                  onChange={(e) => setDefectMachineSearch(e.target.value)}
                />
              </div>

              {/* Inspector Search */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
                <User size={14} style={{ position: 'absolute', left: '8px', color: 'var(--text-secondary)' }} />
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="Inspector..." 
                  style={{ padding: '6px 12px 6px 28px', fontSize: '0.8rem', width: '130px' }}
                  value={defectInspectorSearch}
                  onChange={(e) => setDefectInspectorSearch(e.target.value)}
                />
              </div>

              {/* Severity Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Severity:</span>
                <select 
                  className="form-control" 
                  style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                  value={defectSeverityFilter}
                  onChange={(e) => setDefectSeverityFilter(e.target.value)}
                >
                  <option value="All">All Severities</option>
                  <option value="Minor">Minor</option>
                  <option value="Major">Major</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              {/* Start Date */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>From:</span>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Calendar size={14} style={{ position: 'absolute', left: '8px', color: 'var(--text-secondary)' }} />
                  <input 
                    type="date" 
                    className="form-control"
                    style={{ padding: '4px 8px 4px 28px', fontSize: '0.8rem' }}
                    value={defectStartDateFilter}
                    onChange={(e) => setDefectStartDateFilter(e.target.value)}
                  />
                </div>
              </div>

              {/* End Date */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>To:</span>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Calendar size={14} style={{ position: 'absolute', left: '8px', color: 'var(--text-secondary)' }} />
                  <input 
                    type="date" 
                    className="form-control"
                    style={{ padding: '4px 8px 4px 28px', fontSize: '0.8rem' }}
                    value={defectEndDateFilter}
                    onChange={(e) => setDefectEndDateFilter(e.target.value)}
                  />
                </div>
              </div>
              
              {(defectMachineSearch || defectInspectorSearch || defectSeverityFilter !== 'All' || defectStartDateFilter || defectEndDateFilter) && (
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                  onClick={() => {
                    setDefectMachineSearch('');
                    setDefectInspectorSearch('');
                    setDefectSeverityFilter('All');
                    setDefectStartDateFilter('');
                    setDefectEndDateFilter('');
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Machine ID</th>
                  <th>Report Date</th>
                  <th>Product Batch</th>
                  <th>Defect Category</th>
                  <th>Severity</th>
                  <th>Rejected Qty</th>
                  <th>Quality Inspector</th>
                  <th>Inspector Notes / Remarks</th>
                </tr>
              </thead>
              <tbody>
                {defectLoading ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                      Fetching historical defect sheets...
                    </td>
                  </tr>
                ) : defectLogs.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No defect logs found matching search.
                    </td>
                  </tr>
                ) : (
                  defectLogs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{log.machineId}</td>
                      <td>{log.date}</td>
                      <td><code>{log.productId}</code></td>
                      <td>{log.type}</td>
                      <td>
                        <span className={`status-badge ${log.severity.toLowerCase()}`} style={{ fontSize: '0.7rem' }}>
                          {log.severity}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: 'var(--danger)' }}>{log.quantity}</td>
                      <td>{log.inspector}</td>
                      <td style={{ whiteSpace: 'normal', minWidth: '180px', fontSize: '0.8rem' }}>{log.notes}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {defectTotalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', padding: '0 8px' }}>
              <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                Page <strong>{defectPage}</strong> of <strong>{defectTotalPages}</strong> ({defectTotal} reports)
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                  onClick={() => setDefectPage(prev => Math.max(1, prev - 1))}
                  disabled={defectPage === 1}
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                  onClick={() => setDefectPage(prev => Math.min(defectTotalPages, prev + 1))}
                  disabled={defectPage === defectTotalPages}
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
