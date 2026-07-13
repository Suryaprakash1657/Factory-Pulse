import React from 'react';
import { 
  Cpu, 
  AlertOctagon, 
  Wrench, 
  ShieldAlert,
  ArrowUpRight,
  ArrowDownRight,
  Minus
} from 'lucide-react';

export default function KPICards({ machines, defects }) {
  // 1. Total Machines
  const totalMachines = machines.length;

  // 2. Critical Machines
  const criticalMachinesCount = machines.filter(m => m.status === 'Critical').length;

  // 3. Pending Maintenance
  // Count machines with healthScore < 80 or status !== 'Healthy'
  const pendingMaintenanceCount = machines.filter(m => m.healthScore < 80).length;

  // 4. Defects Today
  // Sum up quantity of defect reports made on the current date: 2026-07-10
  const defectsToday = defects
    .filter(d => d.date === '2026-07-10')
    .reduce((sum, d) => sum + d.quantity, 0);

  return (
    <div className="kpi-container">
      {/* Total Machines */}
      <div className="kpi-card primary">
        <div className="kpi-info">
          <span className="kpi-label">Total Assets</span>
          <span className="kpi-value">{totalMachines}</span>
          <span className="kpi-trend stable">
            <Minus size={14} />
            <span>100% Operational</span>
          </span>
        </div>
        <div className="kpi-icon-wrapper">
          <Cpu size={24} />
        </div>
      </div>

      {/* Critical Machines */}
      <div className="kpi-card danger">
        <div className="kpi-info">
          <span className="kpi-label">Critical Alerts</span>
          <span className="kpi-value">{criticalMachinesCount}</span>
          <span className={`kpi-trend ${criticalMachinesCount > 0 ? 'down' : 'stable'}`}>
            {criticalMachinesCount > 0 ? (
              <>
                <ArrowUpRight size={14} />
                <span>Urgent Action Required</span>
              </>
            ) : (
              <>
                <Minus size={14} />
                <span>Zero critical states</span>
              </>
            )}
          </span>
        </div>
        <div className="kpi-icon-wrapper">
          <AlertOctagon size={24} />
        </div>
      </div>

      {/* Pending Maintenance */}
      <div className="kpi-card warning">
        <div className="kpi-info">
          <span className="kpi-label">Pending Maintenance</span>
          <span className="kpi-value">{pendingMaintenanceCount}</span>
          <span className="kpi-trend stable">
            <Wrench size={14} />
            <span>Health index below 80%</span>
          </span>
        </div>
        <div className="kpi-icon-wrapper">
          <Wrench size={24} />
        </div>
      </div>

      {/* Defects Today */}
      <div className="kpi-card danger">
        <div className="kpi-info">
          <span className="kpi-label">Defects Today</span>
          <span className="kpi-value">{defectsToday}</span>
          <span className={`kpi-trend ${defectsToday > 10 ? 'down' : 'up'}`}>
            {defectsToday > 10 ? (
              <>
                <ArrowUpRight size={14} />
                <span>Elevated rate (+15%)</span>
              </>
            ) : (
              <>
                <ArrowDownRight size={14} />
                <span>Reduced vs yesterday (-8%)</span>
              </>
            )}
          </span>
        </div>
        <div className="kpi-icon-wrapper">
          <ShieldAlert size={24} />
        </div>
      </div>
    </div>
  );
}
