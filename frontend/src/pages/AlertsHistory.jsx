import React, { useState, useEffect, useCallback } from 'react';
import { 
  AlertTriangle, 
  Bell, 
  Check, 
  Filter, 
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Search
} from 'lucide-react';
import { getAlerts } from '../services/factoryService';

export default function AlertsHistory({ 
  onAcknowledgeAlert, 
  onViewDetails, 
  currentUser 
}) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Query filters
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  const [severityFilter, setSeverityFilter] = useState('All');
  const [ackFilter, setAckFilter] = useState('All'); // 'All', 'true', 'false'
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch alerts from API
  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const acknowledgedQuery = ackFilter === 'All' ? '' : ackFilter;
      const res = await getAlerts({
        page,
        limit,
        severity: severityFilter,
        acknowledged: acknowledgedQuery,
        startDate: startDateFilter || undefined,
        endDate: endDateFilter || undefined,
        search: searchQuery || undefined
      });
      if (res) {
        setAlerts(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 0);
      }
    } catch (err) {
      console.error('Failed to load system alerts history:', err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, severityFilter, ackFilter, startDateFilter, endDateFilter, searchQuery]);

  // Execute query on dependency updates
  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // Reset page to 1 on filter changes
  useEffect(() => {
    setPage(1);
  }, [severityFilter, ackFilter, startDateFilter, endDateFilter, searchQuery]);

  const handleLocalAcknowledge = async (id) => {
    await onAcknowledgeAlert(id);
    // Refresh current page to get updated state
    fetchAlerts();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Filters Bar */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div className="table-actions-bar">
          <div className="filter-group" style={{ flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Filter size={16} className="text-secondary" />
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Filter by:</span>
            </div>

            {/* Search Input */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search Title / Severity..." 
                style={{ padding: '6px 12px 6px 30px', fontSize: '0.85rem', width: '200px' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            {/* Severity Filter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Severity:</span>
              <select 
                className="form-control" 
                style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
              >
                <option value="All">All Severities</option>
                <option value="Minor">Minor</option>
                <option value="Warning">Warning</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            {/* Acknowledged Filter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Status:</span>
              <select 
                className="form-control" 
                style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                value={ackFilter}
                onChange={(e) => setAckFilter(e.target.value)}
              >
                <option value="All">All Incidents</option>
                <option value="false">Active / Unresolved</option>
                <option value="true">Acknowledged</option>
              </select>
            </div>

            {/* Date Range Start Filter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>From:</span>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Calendar size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
                <input 
                  type="date" 
                  className="form-control" 
                  style={{ padding: '6px 12px 6px 30px', fontSize: '0.85rem' }}
                  value={startDateFilter}
                  onChange={(e) => setStartDateFilter(e.target.value)}
                />
              </div>
            </div>

            {/* Date Range End Filter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>To:</span>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Calendar size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
                <input 
                  type="date" 
                  className="form-control" 
                  style={{ padding: '6px 12px 6px 30px', fontSize: '0.85rem' }}
                  value={endDateFilter}
                  onChange={(e) => setEndDateFilter(e.target.value)}
                />
              </div>
            </div>
            
            {(severityFilter !== 'All' || ackFilter !== 'All' || startDateFilter || endDateFilter || searchQuery) && (
              <button 
                className="btn btn-secondary" 
                style={{ padding: '6px 12px', fontSize: '0.825rem' }}
                onClick={() => {
                  setSeverityFilter('All');
                  setAckFilter('All');
                  setStartDateFilter('');
                  setEndDateFilter('');
                  setSearchQuery('');
                }}
              >
                Clear Filters
              </button>
            )}

            <button 
              className="btn btn-secondary" 
              style={{ padding: '8px 10px', display: 'flex', alignItems: 'center', gap: '4px' }} 
              onClick={fetchAlerts}
              disabled={loading}
              title="Refresh Data"
            >
              <RefreshCw size={14} className={loading ? 'spin-animation' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Alert logs listing */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Bell size={20} style={{ color: 'var(--danger)' }} />
            Active Incident Room Registry
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Showing {alerts.length} of {total} historical alerts
          </span>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Machine ID</th>
                <th>Incident Details</th>
                <th>Severity</th>
                <th>Timestamp</th>
                <th>Suggested Preventive Action</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                    Loading incident alerts...
                  </td>
                </tr>
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No alerts found. Safe operation mode active.
                  </td>
                </tr>
              ) : (
                alerts.map((a) => (
                  <tr 
                    key={a.id} 
                    className={a.acknowledged ? '' : 'table-row-warning-light'}
                  >
                    <td style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{a.id}</td>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{a.machineId}</td>
                    <td style={{ fontWeight: 500, minWidth: '180px', whiteSpace: 'normal', fontSize: '0.85rem' }}>{a.title}</td>
                    <td>
                      <span className={`status-badge ${a.severity.toLowerCase()}`}>
                        {a.severity}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      {new Date(a.timestamp).toLocaleString()}
                    </td>
                    <td style={{ minWidth: '220px', whiteSpace: 'normal', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {a.suggestedAction}
                    </td>
                    <td>
                      <span className={`status-badge ${a.acknowledged ? 'healthy' : 'critical'}`} style={{ fontSize: '0.7rem' }}>
                        <span className={`dot ${a.acknowledged ? 'healthy' : 'critical'}`}></span>
                        {a.acknowledged ? 'Acknowledged' : 'Active Alarm'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        {!a.acknowledged && (currentUser?.role === 'Admin' || currentUser?.role === 'Maintenance Engineer') && (
                          <button 
                            className="btn btn-primary"
                            style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--grad-success)' }}
                            onClick={() => handleLocalAcknowledge(a.id)}
                          >
                            <Check size={12} />
                            Resolve
                          </button>
                        )}
                        <button 
                          className="btn btn-secondary"
                          style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => onViewDetails(a.machineId)}
                        >
                          <Eye size={12} />
                          Diagnose
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Server-side Pagination controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', padding: '0 8px' }}>
            <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
              Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total alerts)
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
                disabled={page === 1}
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                disabled={page === totalPages}
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
