import React, { useState } from 'react';
import Modal from '../components/Modal';
import { 
  Plus, 
  Filter, 
  Cpu, 
  Eye, 
  Calendar,
  Layers,
  MapPin,
  Hammer
} from 'lucide-react';

export default function Assets({ 
  machines, 
  onAddMachine, 
  onViewDetails, 
  searchQuery 
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Add Machine form fields
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('Milling Machine');
  const [newModel, setNewModel] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newManufacturer, setNewManufacturer] = useState('');

  // Extract unique machine types for the dropdown filter
  const machineTypes = ['All', ...new Set(machines.map(m => m.type))];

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
  };

  // Filter machines based on search, status, and type
  const filteredMachines = machines.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || m.status === statusFilter;
    const matchesType = typeFilter === 'All' || m.type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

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
              {machineTypes.map((type, idx) => (
                <option key={idx} value={type}>{type === 'All' ? 'All Types' : type}</option>
              ))}
            </select>
          </div>

          <button 
            className="btn btn-primary"
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={16} />
            Register New Machine
          </button>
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
            Showing {filteredMachines.length} of {machines.length} active machine cells
          </span>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Machine ID</th>
                <th>Machine Name</th>
                <th>Type</th>
                <th>Model Number</th>
                <th>Installed Date</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMachines.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No machines match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredMachines.map((m) => (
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
