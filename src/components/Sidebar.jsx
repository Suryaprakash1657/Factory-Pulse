import React from 'react';
import { 
  LayoutDashboard, 
  Cpu, 
  FileSpreadsheet, 
  BarChart3, 
  Settings as SettingsIcon,
  Activity
} from 'lucide-react';

export default function Sidebar({ currentPage, setCurrentPage }) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'assets', name: 'Assets & Machines', icon: Cpu },
    { id: 'logs', name: 'Operations Log', icon: FileSpreadsheet },
    { id: 'analytics', name: 'Analytics', icon: BarChart3 },
    { id: 'settings', name: 'Settings', icon: SettingsIcon },
  ];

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
            FP
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Eng. Sarah J.</span>
            <span className="sidebar-user-role">Lead Supervisor</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
