import React, { useState, useEffect } from 'react';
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
  ChevronRight,
  Loader2
} from 'lucide-react';
import {
  getFleetKPIs,
  getAnomalySummary,
  getFleetRiskSummary,
  getTopHighRiskMachines,
  getFailureSummary,
  getDefects,
  getMachines,
  getMaintenanceHistory,
  getTelemetryLogs,
  getMaintenanceMonthlySummary
} from '../services/factoryService';

export default function Analytics({ onViewDetails }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analyticsData, setAnalyticsData] = useState({
    fleetKPIs: null,
    riskSummary: null,
    anomalySummary: null,
    topRiskMachines: [],
    failuresSummary: null,
    defectsList: [],
    machinesList: [],
    telemetryList: [],
    maintenanceList: [],
    monthlyMaintCounts: null
  });

  useEffect(() => {
    let active = true;
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);
        const [
          fleetKPIs,
          riskSummary,
          anomalySummary,
          topRiskMachines,
          failuresSummary,
          defectsRes,
          machinesRes,
          telemetryRes,
          maintenanceRes,
          monthlyMaintCountsData
        ] = await Promise.all([
          getFleetKPIs(),
          getFleetRiskSummary(),
          getAnomalySummary(),
          getTopHighRiskMachines(),
          getFailureSummary(),
          getDefects({ limit: 100 }),
          getMachines({ limit: 100 }),
          getTelemetryLogs({ limit: 20 }),
          getMaintenanceHistory({ limit: 100 }),
          getMaintenanceMonthlySummary()
        ]);

        if (active) {
          setAnalyticsData({
            fleetKPIs,
            riskSummary,
            anomalySummary,
            topRiskMachines,
            failuresSummary,
            defectsList: defectsRes.data || [],
            machinesList: machinesRes.data || [],
            telemetryList: telemetryRes.data || [],
            maintenanceList: maintenanceRes.data || [],
            monthlyMaintCounts: monthlyMaintCountsData
          });
        }
      } catch (err) {
        console.error('Error loading analytics page data:', err);
        if (active) {
          setError('Failed to fetch live PostgreSQL analytics metrics from plant backend.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchAnalytics();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="card" style={{ padding: '60px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
        <Loader2 size={36} className="animate-spin" style={{ color: 'var(--primary)' }} />
        <h3 style={{ fontWeight: 600 }}>Loading plant-wide IoT analytics...</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Reading sensor drift, KPIs, and anomalies from PostgreSQL</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ padding: '40px', borderLeft: '4px solid var(--danger)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h3 style={{ color: 'var(--danger)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={20} />
          Analytics Integration Error
        </h3>
        <p style={{ color: 'var(--text-primary)' }}>{error}</p>
        <button className="btn btn-secondary" style={{ alignSelf: 'flex-start', marginTop: '8px' }} onClick={() => window.location.reload()}>
          Retry Synchronization
        </button>
      </div>
    );
  }

  const {
    fleetKPIs,
    anomalySummary,
    topRiskMachines,
    failuresSummary,
    defectsList,
    machinesList,
    telemetryList,
    maintenanceList
  } = analyticsData;

  // Compile tool wear comparison data (Top 10 machines sorted by tool wear)
  const toolWearData = [...machinesList]
    .sort((a, b) => b.toolWear - a.toolWear)
    .slice(0, 10)
    .map(m => ({
      label: m.id,
      value: m.toolWear || 0
    }));

  // Compiling monthly maintenance counts dynamically from backend API data
  const totalMaintCount = failuresSummary?.total || 0;
  const monthlyMaintCounts = analyticsData.monthlyMaintCounts || { 
    Jan: 0, Feb: 0, Mar: 0, Apr: 0, May: 0, Jun: 0, 
    Jul: 0, Aug: 0, Sep: 0, Oct: 0, Nov: 0, Dec: 0 
  };

  // Mean health index from fleet KPIs
  const avgHealth = fleetKPIs?.averages?.avgHealth ? Math.round(parseFloat(fleetKPIs.averages.avgHealth)) : 0;

  // Temperature trend data
  const tempChartData = [...telemetryList]
    .slice(0, 10)
    .reverse()
    .map(t => ({
      label: t.recordedAt ? new Date(t.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
      value: t.temperature !== null && t.temperature !== undefined && t.temperature !== 0
             ? parseFloat(t.temperature)
             : parseFloat(t.volt || 160) / 4
    }));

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
              Real-time monitoring metrics compiled from {machinesList.length} sensor cells and quality control gates.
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
          <HealthDistributionChart machines={machinesList} />
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <ShieldAlert size={16} />
              Rejected Yield Failure Categories
            </h3>
          </div>
          <FailureCategoriesChart defects={defectsList} />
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
          <TemperatureTrendChart data={tempChartData} />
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
            {toolWearData.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center', padding: '20px' }}>
                No tool wear telemetry available.
              </div>
            ) : (
              toolWearData.map((item, idx) => {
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
              })
            )}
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
            {Object.keys(monthlyMaintCounts).map((month, idx) => {
              const val = monthlyMaintCounts[month];
              return (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flexGrow: 1 }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{val}</span>
                  <div style={{ 
                    width: '24px', 
                    height: `${Math.min(110, (val / 25) * 110)}px`, 
                    backgroundColor: 'var(--primary)', 
                    borderRadius: '4px 4px 0 0',
                    transition: 'height 0.4s ease'
                  }} />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{month}</span>
                </div>
              );
            })}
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
            {topRiskMachines.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center', padding: '24px' }}>
                All systems nominal. No high risk anomalies detected.
              </div>
            ) : (
              topRiskMachines.slice(0, 3).map((m) => (
                <div 
                  key={m.id}
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    padding: '12px', 
                    backgroundColor: 'var(--bg-app)', 
                    borderRadius: 'var(--radius-md)',
                    borderLeft: `4px solid ${m.riskScore > 70 ? 'var(--danger)' : 'var(--warning)'}`
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{m.name} ({m.id})</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Risk Level: <strong style={{ color: m.riskScore > 70 ? 'var(--danger)' : 'var(--warning)' }}>{m.riskLevel} ({Math.round(m.riskScore)}%)</strong> • Cause: {m.likelyCause}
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
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
