import React, { memo } from 'react';
import { 
  LayoutDashboard, 
  Cpu, 
  FileSpreadsheet, 
  BarChart3, 
  Settings as SettingsIcon,
  Activity,
  LogOut,
  AlertTriangle,
  Users
} from 'lucide-react';

function Sidebar({ currentPage, setCurrentPage, currentUser, onLogout }) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'assets', name: 'Assets & Machines', icon: Cpu },
    { id: 'alerts', name: 'Incident Room', icon: AlertTriangle },
    { id: 'telemetry', name: 'Telemetry Logs', icon: Activity },
    { id: 'logs', name: 'Operations Log', icon: FileSpreadsheet },
    { id: 'analytics', name: 'Analytics', icon: BarChart3 },
    { id: 'users', name: 'User Management', icon: Users },
    { id: 'settings', name: 'Settings', icon: SettingsIcon },
  ].filter(item => {
    if (item.id === 'settings' || item.id === 'users') {
      return currentUser?.role === 'Admin';
    }
    return true;
  });

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Activity size={20} strokeWidth={2.5} />
        </div>
        <span className="sidebar-logo-text">FactoryPulse</span>
      </div>

      <nav style={{ flexGrow: 1 }}>
        <ul className="sidebar-menu">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = currentPage === item.id;
            return (
              <li key={item.id}>
                <button
                  className={`sidebar-item-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setCurrentPage(item.id)}
                >
                  <IconComponent size={20} />
                  <span className="sidebar-item-text">{item.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {currentUser ? currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : "FP"}
          </div>
          <div className="sidebar-user-info" style={{ flexGrow: 1, minWidth: 0 }}>
            <span className="sidebar-user-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
              {currentUser ? currentUser.name : "Eng. Sarah J."}
            </span>
            <span className="sidebar-user-role" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
              {currentUser ? currentUser.role : "Lead Supervisor"}
            </span>
          </div>
          {currentUser && (
            <button 
              onClick={onLogout} 
              className="sidebar-logout-btn" 
              title="Log Out of Facility Node"
              style={{ 
                border: 'none', 
                backgroundColor: 'transparent', 
                color: 'rgba(255, 255, 255, 0.4)', 
                width: '32px', 
                height: '32px', 
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s ease',
                flexShrink: 0
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--danger)';
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'rgba(255, 255, 255, 0.4)';
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

export default memo(Sidebar);
