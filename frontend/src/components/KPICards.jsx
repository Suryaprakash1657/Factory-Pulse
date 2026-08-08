import React, { memo } from 'react';
import { 
  Cpu, 
  AlertOctagon, 
  Wrench, 
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  Bell
} from 'lucide-react';

function KPICards({ kpis = {} }) {
  const totalMachines = kpis.totalMachines || 0;
  const healthyMachines = kpis.healthyMachines || 0;
  const warningMachines = kpis.warningMachines || 0;
  const criticalMachines = kpis.criticalMachines || 0;
  const openAlerts = kpis.openAlerts || 0;
  const defectsToday = kpis.defectsToday || 0;
  const pendingMaintenance = kpis.pendingMaintenance || 0;

  return (
    <div className="kpi-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
      {/* Total Machines */}
      <div className="kpi-card primary" style={{ padding: '16px' }}>
        <div className="kpi-info">
          <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Total Assets</span>
          <span className="kpi-value" style={{ fontSize: '1.75rem', marginTop: '2px' }}>{totalMachines}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Line machinery</span>
        </div>
        <div className="kpi-icon-wrapper" style={{ width: '40px', height: '40px' }}>
          <Cpu size={20} />
        </div>
      </div>

      {/* Healthy Machines */}
      <div className="kpi-card success" style={{ padding: '16px' }}>
        <div className="kpi-info">
          <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Healthy Assets</span>
          <span className="kpi-value" style={{ fontSize: '1.75rem', marginTop: '2px', color: 'var(--success)' }}>{healthyMachines}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Nominal status</span>
        </div>
        <div className="kpi-icon-wrapper" style={{ width: '40px', height: '40px', backgroundColor: 'var(--success-light)', color: 'var(--success)' }}>
          <CheckCircle size={20} />
        </div>
      </div>

      {/* Warning Machines */}
      <div className="kpi-card warning" style={{ padding: '16px' }}>
        <div className="kpi-info">
          <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Warning Assets</span>
          <span className="kpi-value" style={{ fontSize: '1.75rem', marginTop: '2px', color: 'var(--warning)' }}>{warningMachines}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Attention required</span>
        </div>
        <div className="kpi-icon-wrapper" style={{ width: '40px', height: '40px', backgroundColor: 'var(--warning-light)', color: 'var(--warning)' }}>
          <AlertTriangle size={20} />
        </div>
      </div>

      {/* Critical Machines */}
      <div className="kpi-card danger" style={{ padding: '16px' }}>
        <div className="kpi-info">
          <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Critical Assets</span>
          <span className="kpi-value" style={{ fontSize: '1.75rem', marginTop: '2px', color: 'var(--danger)' }}>{criticalMachines}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Immediate hazard</span>
        </div>
        <div className="kpi-icon-wrapper" style={{ width: '40px', height: '40px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)' }}>
          <AlertOctagon size={20} />
        </div>
      </div>

      {/* Active Alerts */}
      <div className="kpi-card danger" style={{ padding: '16px' }}>
        <div className="kpi-info">
          <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Active Alerts</span>
          <span className="kpi-value" style={{ fontSize: '1.75rem', marginTop: '2px', color: 'var(--danger)' }}>{openAlerts}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Unacknowledged</span>
        </div>
        <div className="kpi-icon-wrapper" style={{ width: '40px', height: '40px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)' }}>
          <Bell size={20} />
        </div>
      </div>

      {/* Today's Defects */}
      <div className="kpi-card warning" style={{ padding: '16px' }}>
        <div className="kpi-info">
          <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Today's Defects</span>
          <span className="kpi-value" style={{ fontSize: '1.75rem', marginTop: '2px' }}>{defectsToday}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Rejected yield qty</span>
        </div>
        <div className="kpi-icon-wrapper" style={{ width: '40px', height: '40px' }}>
          <ShieldAlert size={20} />
        </div>
      </div>

      {/* Pending Maintenance */}
      <div className="kpi-card primary" style={{ padding: '16px' }}>
        <div className="kpi-info">
          <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Pending Maint.</span>
          <span className="kpi-value" style={{ fontSize: '1.75rem', marginTop: '2px' }}>{pendingMaintenance}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Health score &lt; 80</span>
        </div>
        <div className="kpi-icon-wrapper" style={{ width: '40px', height: '40px' }}>
          <Wrench size={20} />
        </div>
      </div>
    </div>
  );
}

export default memo(KPICards);
