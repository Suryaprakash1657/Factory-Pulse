import React, { useState, useEffect, useCallback } from 'react';
import Modal from '../components/Modal';
import { 
  Users, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle,
  RefreshCw,
  UserCheck
} from 'lucide-react';
import { getAllUsers, updateUserRole } from '../services/factoryService';

export default function UserManagement({ currentUser, triggerToast }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newRole, setNewRole] = useState('Operator');
  const [adminChecked, setAdminChecked] = useState(false);
  const [saving, setSaving] = useState(false);

  // Fetch users from server
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllUsers();
      if (data) {
        setUsers(data);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
      if (triggerToast) {
        triggerToast("Fetch Failed", "Could not retrieve user registry from database.", "danger");
      }
    } finally {
      setLoading(false);
    }
  }, [triggerToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Open modal handler
  const handleOpenModal = (user) => {
    setSelectedUser(user);
    setNewRole(user.role);
    setAdminChecked(false);
    setIsModalOpen(true);
  };

  // Close modal handler
  const handleCloseModal = () => {
    setSelectedUser(null);
    setIsModalOpen(false);
  };

  // Handle role modification submit
  const handleRoleChangeSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    
    // Safety check: prevent Admin self-role updates in the UI
    if (String(selectedUser.id) === String(currentUser.id)) {
      if (triggerToast) {
        triggerToast("Action Denied", "Self-role modification is disabled to prevent lockout.", "danger");
      }
      return;
    }

    setSaving(true);
    try {
      await updateUserRole(selectedUser.id, newRole);
      if (triggerToast) {
        triggerToast("Role Updated", `Role for ${selectedUser.name} changed to ${newRole}.`, "success");
      }
      handleCloseModal();
      fetchUsers();
    } catch (err) {
      console.error('Failed to update role:', err);
      const errMsg = err.response?.data?.message || "Could not complete role assignment.";
      if (triggerToast) {
        triggerToast("Update Failed", errMsg, "danger");
      }
    } finally {
      setSaving(false);
    }
  };

  // Determine if Save button should be disabled
  const isSaveDisabled = 
    saving ||
    !selectedUser ||
    newRole === selectedUser.role ||
    (newRole === 'Admin' && !adminChecked);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Header Actions Bar */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={20} className="text-secondary" />
            <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Personnel Access Control Registry</span>
          </div>
          <button 
            className="btn btn-secondary" 
            style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }} 
            onClick={fetchUsers}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin-animation' : ''} />
            Sync Personnel List
          </button>
        </div>
      </div>

      {/* Users Registry List Card */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Users size={20} style={{ color: 'var(--primary)' }} />
            Active User Directory
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Showing {users.length} registered system logins
          </span>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Name</th>
                <th>Email Address</th>
                <th>Assigned Privilege Level</th>
                <th>Created Date</th>
                <th style={{ textAlign: 'right' }}>Authorization Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                    Retrieving facility personnel records...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No registered user accounts found in facility nodes.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = String(u.id) === String(currentUser?.id);
                  
                  // Role badges style map
                  let roleClass = 'operator';
                  if (u.role === 'Admin') roleClass = 'critical';
                  else if (u.role === 'Maintenance Engineer') roleClass = 'warning';
                  else if (u.role === 'Quality Inspector') roleClass = 'healthy';

                  return (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>#{u.id}</td>
                      <td style={{ fontWeight: 500 }}>{u.name}</td>
                      <td><code>{u.email}</code></td>
                      <td>
                        <span className={`status-badge ${roleClass}`}>
                          <span className={`dot ${roleClass}`}></span>
                          {u.role}
                        </span>
                      </td>
                      <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {isSelf ? (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, paddingRight: '12px' }}>
                            Current Session Admin
                          </span>
                        ) : (
                          <button 
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            onClick={() => handleOpenModal(u)}
                          >
                            <UserCheck size={14} />
                            Change Role
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Management Modal */}
      {selectedUser && (
        <Modal 
          isOpen={isModalOpen} 
          onClose={handleCloseModal}
          title="Modify Personnel Access Level"
        >
          <form onSubmit={handleRoleChangeSubmit}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Target User Details */}
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span className="text-secondary">Employee Name:</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{selectedUser.name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span className="text-secondary">Email:</span>
                  <strong>{selectedUser.email}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-secondary">Current Role:</span>
                  <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{selectedUser.role}</span>
                </div>
              </div>

              {/* Role Selection */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">New Access Level Role</label>
                <select 
                  className="form-control"
                  value={newRole}
                  onChange={(e) => {
                    setNewRole(e.target.value);
                    setAdminChecked(false);
                  }}
                  style={{ width: '100%' }}
                >
                  <option value="Operator">Operator</option>
                  <option value="Maintenance Engineer">Maintenance Engineer</option>
                  <option value="Quality Inspector">Quality Inspector</option>
                  <option value="Admin">Admin (Full Control)</option>
                </select>
              </div>

              {/* Privilege Escalation Alert and Checkbox */}
              {newRole === 'Admin' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger)', backgroundColor: 'rgba(239, 68, 68, 0.05)', color: 'var(--danger)', fontSize: '0.825rem', marginTop: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                    <ShieldAlert size={16} />
                    <span>CRITICAL: ADMINISTRATIVE PRIVILEGES</span>
                  </div>
                  <span>You are granting this account full administrative access. The user will be allowed to modify system settings, alarm thresholds, and update personnel authorization levels.</span>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', cursor: 'pointer' }} onClick={() => setAdminChecked(!adminChecked)}>
                    <input 
                      type="checkbox" 
                      id="adminCheck" 
                      checked={adminChecked}
                      onChange={(e) => setAdminChecked(e.target.checked)}
                      style={{ cursor: 'pointer', accentColor: 'var(--danger)' }}
                      onClick={(e) => e.stopPropagation()} // Prevent double trigger
                    />
                    <label htmlFor="adminCheck" style={{ cursor: 'pointer', fontWeight: 500, userSelect: 'none' }}>
                      I confirm granting Admin permissions to this account.
                    </label>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={handleCloseModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={isSaveDisabled}
                  style={{ backgroundColor: newRole === 'Admin' ? 'var(--danger)' : 'var(--primary)', borderColor: newRole === 'Admin' ? 'var(--danger)' : 'var(--primary)' }}
                >
                  {saving ? 'Saving...' : 'Confirm Role Update'}
                </button>
              </div>

            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
