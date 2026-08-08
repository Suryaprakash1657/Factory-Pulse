import React from 'react';
import { 
  HealthDistributionChart, 
  FailureCategoriesChart,
  TemperatureTrendChart 
} from '../components/SVGLines';
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  ShieldAlert, 
  Wrench, 
  ChevronRight 
} from 'lucide-react';

export default function Analytics({ machines, defects, onViewDetails }) {
  // 1. Sort machines by lowest health score to find "Top Risk Machines"
  const riskMachines = [...machines]
    .sort((a, b) => a.healthScore - b.healthScore)
    .slice(0, 3);

  // Compile tool wear comparison data
  const toolWearData = machines.map(m => ({
    label: m.id,
    value: m.toolWear
  }));

  // Compiling monthly maintenance counts
  const totalMaintCount = machines.reduce((sum, m) => sum + m.maintenanceHistory.length, 0);

  // Mean health index
  const avgHealth = machines.length > 0 ? Math.round(machines.reduce((sum, m) => sum + m.healthScore, 0) / machines.length) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Analytics Summary Banner */}
      <div className="card" style={{ marginBottom: 0, background: 'var(--primary-light)', borderColor: 'var(--primary)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>
              Plant-Wide IoT Intelligence Briefing
            </h2>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-primary)', marginTop: '4px' }}>
              Real-time monitoring metrics compiled from {machines.length} sensor cells and quality control gates.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '24px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>{avgHealth}%</div>
              <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>AVG PLANT HEALTH</div>
            </div>
            <div style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '24px' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>{totalMaintCount}</div>
              <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>LOGGED SERVICES</div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: Health Distribution and Failure Categories */}
      <div className="charts-split">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <TrendingUp size={16} />
              Machine Health Distribution
            </h3>
          </div>
          <HealthDistributionChart machines={machines} />
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <ShieldAlert size={16} />
              Rejected Yield Failure Categories
            </h3>
          </div>
          <FailureCategoriesChart defects={defects} />
        </div>
      </div>

      {/* Row 2: Live Temperature trends and Tool Wear Comparison */}
      <div className="charts-split">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <BarChart3 size={16} />
              Live Spindle Thermal Profile
            </h3>
          </div>
          <TemperatureTrendChart />
        </div>

        {/* Custom Tool Wear Comparison Bar Graph */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <Wrench size={16} />
              Cutter Tool Wear comparison (%)
            </h3>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '8px 0' }}>
            {toolWearData.map((item, idx) => {
              let fill = 'var(--success)';
              if (item.value > 75) fill = 'var(--danger)';
              else if (item.value > 50) fill = 'var(--warning)';

              return (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '0.775rem', fontWeight: 600, width: '60px', color: 'var(--text-secondary)' }}>
                    {item.label}
                  </span>
                  <div style={{ flexGrow: 1, height: '14px', backgroundColor: 'var(--bg-app)', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
                    <div 
                      style={{ 
                        height: '100%', 
                        width: `${item.value}%`, 
                        backgroundColor: fill, 
                        transition: 'width 0.4s ease' 
                      }} 
                    />
                  </div>
                  <span style={{ fontSize: '0.775rem', fontWeight: 600, width: '40px', textAlign: 'right' }}>
                    {Math.round(item.value)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3: Monthly Maintenance Count and Top Risk Machines */}
      <div className="charts-split">
        {/* Monthly Maintenance count bar charts */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">Monthly Maintenance Count</h3>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: '160px', padding: '16px 20px 0 20px' }}>
            {[
              { label: 'Jan', val: 5 },
              { label: 'Feb', val: 8 },
              { label: 'Mar', val: 12 },
              { label: 'Apr', val: 9 },
              { label: 'May', val: 15 },
              { label: 'Jun', val: 11 },
              { label: 'Jul', val: totalMaintCount }
            ].map((m, idx) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flexGrow: 1 }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{m.val}</span>
                <div style={{ 
                  width: '24px', 
                  height: `${(m.val / 18) * 110}px`, 
                  backgroundColor: 'var(--primary)', 
                  borderRadius: '4px 4px 0 0',
                  transition: 'height 0.4s ease'
                }} />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Risk Register */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <AlertTriangle size={16} style={{ color: 'var(--danger)' }} />
              High Risk Predictive Register
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {riskMachines.map((m) => (
              <div 
                key={m.id}
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '12px', 
                  backgroundColor: 'var(--bg-app)', 
                  borderRadius: 'var(--radius-md)',
                  borderLeft: `4px solid ${m.healthScore < 50 ? 'var(--danger)' : 'var(--warning)'}`
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{m.name} ({m.id})</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Health Index: <strong style={{ color: m.healthScore < 50 ? 'var(--danger)' : 'var(--warning)' }}>{m.healthScore}%</strong> • Wear: {m.toolWear.toFixed(1)}%
                  </div>
                </div>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                  onClick={() => onViewDetails(m.id)}
                >
                  Diagnose
                  <ChevronRight size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
