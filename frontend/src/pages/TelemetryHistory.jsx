import React, { useState, useEffect, useCallback } from 'react';
import { 
  Activity, 
  Search, 
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Filter
} from 'lucide-react';
import { getTelemetryLogs } from '../services/factoryService';

export default function TelemetryHistory({ onViewDetails }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Query state
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [machineIdSearch, setMachineIdSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Fetch telemetry logs from API
  const fetchTelemetry = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTelemetryLogs({
        page,
        limit,
        machineId: machineIdSearch || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      });
      if (res) {
        setLogs(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 0);
      }
    } catch (err) {
      console.error('Failed to load raw telemetry history logs:', err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, machineIdSearch, startDate, endDate]);

  // Execute query on dependency updates
  useEffect(() => {
    fetchTelemetry();
  }, [fetchTelemetry]);

  // Reset pagination on filter changes
  useEffect(() => {
    setPage(1);
  }, [machineIdSearch, startDate, endDate]);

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
            
            {/* Search Machine ID */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search Machine ID..." 
                style={{ padding: '6px 12px 6px 30px', fontSize: '0.85rem', width: '180px' }}
                value={machineIdSearch}
                onChange={(e) => setMachineIdSearch(e.target.value)}
              />
            </div>

            {/* Start Date */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>From:</span>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Calendar size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
                <input 
                  type="date" 
                  className="form-control" 
                  style={{ padding: '6px 12px 6px 30px', fontSize: '0.85rem' }}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
            </div>

            {/* End Date */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>To:</span>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Calendar size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
                <input 
                  type="date" 
                  className="form-control" 
                  style={{ padding: '6px 12px 6px 30px', fontSize: '0.85rem' }}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            
            {(machineIdSearch || startDate || endDate) && (
              <button 
                className="btn btn-secondary" 
                style={{ padding: '6px 12px', fontSize: '0.825rem' }}
                onClick={() => {
                  setMachineIdSearch('');
                  setStartDate('');
                  setEndDate('');
                }}
              >
                Clear Filters
              </button>
            )}

            <button 
              className="btn btn-secondary" 
              style={{ padding: '8px 10px', display: 'flex', alignItems: 'center', gap: '4px' }} 
              onClick={fetchTelemetry}
              disabled={loading}
              title="Refresh Data"
            >
              <RefreshCw size={14} className={loading ? 'spin-animation' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Main logs listing */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Activity size={20} style={{ color: 'var(--primary)' }} />
            Raw Telemetry Sensor Logs Registry
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Showing {logs.length} of {total} raw telemetry readings
          </span>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Reading ID</th>
                <th>Machine ID</th>
                <th>Temperature (°C)</th>
                <th>Tool Wear (%)</th>
                <th>Vibration Index (mm/s)</th>
                <th>Timestamp (Recorded At)</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                    Loading raw sensor feeds from databases...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No telemetry log data found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>#{log.id}</td>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{log.machineId}</td>
                    <td>
                      <span style={{ 
                        color: log.temperature > 85 ? 'var(--danger)' : log.temperature > 70 ? 'var(--warning)' : 'inherit',
                        fontWeight: log.temperature > 70 ? 600 : 'normal'
                      }}>
                        {log.temperature.toFixed(1)}°C
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div className="progress-bar-container" style={{ width: '80px', margin: 0 }}>
                          <div 
                            className={`progress-bar-fill ${log.toolWear > 75 ? 'high' : log.toolWear > 50 ? 'medium' : 'safe'}`}
                            style={{ width: `${log.toolWear}%` }}
                          />
                        </div>
                        <span>{log.toolWear.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ 
                        color: log.vibration > 4.0 ? 'var(--danger)' : log.vibration > 2.0 ? 'var(--warning)' : 'inherit',
                        fontWeight: log.vibration > 2.0 ? 600 : 'normal'
                      }}>
                        {log.vibration.toFixed(2)} mm/s
                      </span>
                    </td>
                    <td>{new Date(log.recordedAt).toLocaleString()}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button 
                        className="btn btn-secondary"
                        style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', marginLeft: 'auto' }}
                        onClick={() => onViewDetails(log.machineId)}
                      >
                        <Eye size={12} />
                        View Machine
                      </button>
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
              Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total readings)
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
