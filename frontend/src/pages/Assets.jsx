import React, { useState, useEffect, useCallback } from 'react';
import Modal from '../components/Modal';
import { 
  Plus, 
  Filter, 
  Cpu, 
  Eye, 
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { getMachines } from '../services/factoryService';

const MACHINE_TYPES = [
  'All',
  'Milling Machine',
  'Robot Arm',
  'Injection Molder',
  'Conveyor Belt',
  'AGV (Robot)',
  'Stamping Press',
  'Laser Cutter',
  'Packaging Machine'
];

export default function Assets({ 
  onAddMachine, 
  onViewDetails, 
  searchQuery,
  currentUser
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Server-side query states
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState('asc');

  // Add Machine form fields
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('Milling Machine');
  const [newModel, setNewModel] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newManufacturer, setNewManufacturer] = useState('');

  // Fetch paginated machines
  const fetchMachines = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMachines({
        page,
        limit,
        search: searchQuery,
        status: statusFilter,
        type: typeFilter,
        sortBy,
        sortOrder
      });
      if (res) {
        setMachines(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 0);
      }
    } catch (err) {
      console.error('Failed to fetch machines:', err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchQuery, statusFilter, typeFilter, sortBy, sortOrder]);

  // Fetch when dependency state changes
  useEffect(() => {
    fetchMachines();
  }, [fetchMachines]);

  // Reset page to 1 when filters or search query change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, typeFilter]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!newName || !newModel) return;

    // Create unique ID, e.g. CNC-09, ROB-10, etc.
    const prefix = newType.substring(0, 3).toUpperCase();
    const count = machines.filter(m => m.type === newType).length + 1;
    const newId = `${prefix}-${String(count).padStart(2, '0')}`;

    const newMachine = {
      id: newId,
      name: newName,
      type: newType,
      model: newModel,
      location: newLocation || 'General Workshop',
      manufacturer: newManufacturer || 'Generic OEM',
      installationDate: new Date().toISOString().split('T')[0],
      temperature: 35.0, // default healthy temperature
      toolWear: 0.0,      // brand new tool
      vibration: 0.5,    // smooth
      lastMaintenance: new Date().toISOString().split('T')[0],
      healthScore: 100,
      status: 'Healthy',
      maintenanceHistory: [],
      defectHistory: []
    };

    onAddMachine(newMachine);
    setIsModalOpen(false);

    // Reset fields
    setNewName('');
    setNewType('Milling Machine');
    setNewModel('');
    setNewLocation('');
    setNewManufacturer('');
    
    // Refresh list
    setTimeout(fetchMachines, 500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Search & Actions Bar */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div className="table-actions-bar">
          <div className="filter-group">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Filter size={16} className="text-secondary" />
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Filter by:</span>
            </div>
            
            {/* Status Filter */}
            <select 
              className="form-control" 
              style={{ padding: '6px 12px', fontSize: '0.85rem' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Healthy">Healthy</option>
              <option value="Warning">Warning</option>
              <option value="Critical">Critical</option>
            </select>

            {/* Type Filter */}
            <select 
              className="form-control" 
              style={{ padding: '6px 12px', fontSize: '0.85rem' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              {MACHINE_TYPES.map((type, idx) => (
                <option key={idx} value={type}>{type === 'All' ? 'All Types' : type}</option>
              ))}
            </select>
            
            <button 
              className="btn btn-secondary" 
              style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', gap: '4px' }} 
              onClick={fetchMachines}
              disabled={loading}
              title="Refresh Data"
            >
              <RefreshCw size={14} className={loading ? 'spin-animation' : ''} />
            </button>
          </div>

          {(currentUser?.role === 'Admin' || currentUser?.role === 'Maintenance Engineer') && (
            <button 
              className="btn btn-primary"
              onClick={() => setIsModalOpen(true)}
            >
              <Plus size={16} />
              Register New Machine
            </button>
          )}
        </div>
      </div>

      {/* Grid List of Machines */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Cpu size={20} style={{ color: 'var(--primary)' }} />
            Factory Line Asset Registry
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Showing {machines.length} of {total} active machine cells
          </span>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => handleSort('id')} style={{ cursor: 'pointer' }}>
                  Machine ID <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th className="sortable" onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>
                  Machine Name <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th className="sortable" onClick={() => handleSort('type')} style={{ cursor: 'pointer' }}>
                  Type <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th>Model Number</th>
                <th>Installed Date</th>
                <th className="sortable" onClick={() => handleSort('healthScore')} style={{ cursor: 'pointer' }}>
                  Health <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th className="sortable" onClick={() => handleSort('status')} style={{ cursor: 'pointer' }}>
                  Status <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                    Loading line machinery records...
                  </td>
                </tr>
              ) : machines.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No machines match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                machines.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{m.id}</td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 500 }}>{m.name}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{m.location}</span>
                      </div>
                    </td>
                    <td>{m.type}</td>
                    <td><code>{m.model}</code></td>
                    <td>{m.installationDate}</td>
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
                    <td style={{ textAlign: 'right' }}>
                      <button 
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={() => onViewDetails(m.id)}
                      >
                        <Eye size={14} style={{ marginRight: '4px' }} />
                        View Details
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
              Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total assets)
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

      {/* Register Machine Modal Form */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title="Register Industrial Asset Cell"
      >
        <form onSubmit={handleFormSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Machine Cell Name *</label>
              <input 
                type="text" 
                className="form-control"
                placeholder="e.g. Robot Welder Cell 4" 
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Asset Category *</label>
              <select 
                className="form-control"
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
              >
                <option value="Milling Machine">Milling Machine</option>
                <option value="Robot Arm">Robot Arm</option>
                <option value="Injection Molder">Injection Molder</option>
                <option value="Conveyor Belt">Conveyor Belt</option>
                <option value="AGV (Robot)">AGV (Robot)</option>
                <option value="Stamping Press">Stamping Press</option>
                <option value="Laser Cutter">Laser Cutter</option>
                <option value="Packaging Machine">Packaging Machine</option>
              </select>
            </div>

            <div className="form-group">
              <label>Model Number *</label>
              <input 
                type="text" 
                className="form-control"
                placeholder="e.g. FANUC M-20iD" 
                value={newModel}
                onChange={(e) => setNewModel(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Manufacturer OEM</label>
              <input 
                type="text" 
                className="form-control"
                placeholder="e.g. Fanuc Corp" 
                value={newManufacturer}
                onChange={(e) => setNewManufacturer(e.target.value)}
              />
            </div>

            <div className="form-group full-width">
              <label>Install Location (Factory Wing)</label>
              <input 
                type="text" 
                className="form-control"
                placeholder="e.g. Bay 2 - Assembly Wing" 
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button 
              type="button" 
              className="btn btn-secondary"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
            >
              Register Asset
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
