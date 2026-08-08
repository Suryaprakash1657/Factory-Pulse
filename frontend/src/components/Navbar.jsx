import React, { useState, useRef, useEffect, memo } from 'react';
import { 
  Search, 
  Bell, 
  Settings, 
  User, 
  AlertTriangle, 
  Check,
  Moon,
  Sun
} from 'lucide-react';

function Navbar({ 
  title, 
  searchQuery, 
  setSearchQuery, 
  alerts, 
  onAcknowledgeAlert, 
  onClearAlerts,
  setCurrentPage,
  setSelectedMachineId,
  theme,
  setTheme,
  currentUser
}) {
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotificationDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadAlertsCount = alerts.filter(a => !a.acknowledged).length;

  const handleAlertClick = (alert) => {
    if (currentUser?.role === 'Admin' || currentUser?.role === 'Maintenance Engineer') {
      onAcknowledgeAlert(alert.id);
    }
    setSelectedMachineId(alert.machineId);
    setCurrentPage('assets'); // Machine Details can be viewed from assets page
    setShowNotificationDropdown(false);
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <h1 className="page-title">{title}</h1>
        <div className="navbar-search">
          <Search size={16} className="text-secondary" />
          <input 
            type="text" 
            placeholder="Search machines by name or ID..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="navbar-right">
        {/* Theme Toggle */}
        <button 
          className="nav-action-btn" 
          onClick={toggleTheme} 
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        {/* Alerts Notification Bell */}
        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <button 
            className="nav-action-btn" 
            onClick={() => setShowNotificationDropdown(!showNotificationDropdown)}
            title="Active System Alerts"
          >
            <Bell size={18} />
            {unreadAlertsCount > 0 && (
              <span className="badge-count">{unreadAlertsCount}</span>
            )}
          </button>

          {showNotificationDropdown && (
            <div className="alerts-dropdown">
              <div className="alerts-dropdown-header">
                <span>Active Telemetry Alerts ({unreadAlertsCount})</span>
                {(currentUser?.role === 'Admin' || currentUser?.role === 'Maintenance Engineer') && unreadAlertsCount > 0 && (
                  <button 
                    onClick={onClearAlerts}
                    style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Ack All
                  </button>
                )}
              </div>

              <div className="alerts-dropdown-body">
                {alerts.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    <Check size={28} style={{ color: 'var(--success)', marginBottom: '8px' }} />
                    <p>All machine readings normal</p>
                  </div>
                ) : (
                  alerts.map((alert) => (
                    <div 
                      key={alert.id} 
                      className={`alerts-dropdown-item ${alert.acknowledged ? '' : 'unread'}`}
                      onClick={() => handleAlertClick(alert)}
                    >
                      <AlertTriangle 
                        size={16} 
                        style={{ 
                          color: alert.severity === 'Critical' ? 'var(--danger)' : 'var(--warning)', 
                          marginTop: '2px',
                          flexShrink: 0
                        }} 
                      />
                      <div className="alerts-dropdown-item-content">
                        <div className="alerts-dropdown-item-title">{alert.title}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          Machine: {alert.machineId} • Severity: {alert.severity}
                        </div>
                        <div className="alerts-dropdown-item-time">{alert.timestamp}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="alerts-dropdown-footer">
                <button onClick={() => { setCurrentPage('alerts'); setShowNotificationDropdown(false); }}>
                  View All Alerts in Incident Room
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Settings Shortcut */}
        <button 
          className="nav-action-btn" 
          onClick={() => setCurrentPage('settings')}
          title="System Settings"
        >
          <Settings size={18} />
        </button>

        {/* User Profile */}
        <div className="navbar-profile" onClick={() => setCurrentPage('settings')}>
          <div className="profile-avatar">
            {currentUser ? currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : "SJ"}
          </div>
          <div className="profile-details">
            <span className="profile-name">{currentUser ? currentUser.name : "Sarah Jenkins"}</span>
            <span className="profile-role">{currentUser ? currentUser.role : "Site Engineer"}</span>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default memo(Navbar);
