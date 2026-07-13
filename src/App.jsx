import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ToastContainer from './components/Toast';

// Pages
import Dashboard from './pages/Dashboard';
import Assets from './pages/Assets';
import MachineDetails from './pages/MachineDetails';
import OperationsLog from './pages/OperationsLog';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

// Static initial data
import { 
  INITIAL_MACHINES, 
  INITIAL_ALERTS, 
  SYSTEM_SETTINGS 
} from './data/mockData';

export default function App() {
  // Global App States
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedMachineId, setSelectedMachineId] = useState(null);
  const [machines, setMachines] = useState(INITIAL_MACHINES);
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [defects, setDefects] = useState([]);
  const [settings, setSettings] = useState(SYSTEM_SETTINGS);
  const [theme, setTheme] = useState('light');
  const [toasts, setToasts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [prefilledMachineId, setPrefilledMachineId] = useState(null);

  // Sync defects from initial machines defect histories on mount
  useEffect(() => {
    const list = [];
    INITIAL_MACHINES.forEach(m => {
      m.defectHistory.forEach(d => {
        list.push({ machineId: m.id, ...d });
      });
    });
    setDefects(list);
  }, []);

  // Sync Theme attribute on document element for CSS variables
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Toast Helper
  const triggerToast = (title, desc, type = 'info') => {
    const id = `toast-${Date.now()}`;
    setToasts(prev => [...prev, { id, title, desc, type }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // 1. Alert Acknowledgers
  const handleAcknowledgeAlert = (alertId) => {
    setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, acknowledged: true } : a));
    triggerToast("Alert Acknowledged", "Incident flagged as active monitoring in progress.", "success");
  };

  const handleClearAlerts = () => {
    setAlerts(prev => prev.map(a => ({ ...a, acknowledged: true })));
    triggerToast("All Alerts Cleared", "Incident register marked as acknowledged.", "success");
  };

  // 2. Add Asset
  const handleAddMachine = (newMachine) => {
    setMachines(prev => [newMachine, ...prev]);
    triggerToast("Asset Registered", `Machine ${newMachine.id} added to the line database.`, "success");
  };

  // 3. Log Maintenance (Resets telemetry & health score back to perfect!)
  const handleAddMaintenanceLog = (machineId, log) => {
    setMachines(prevMachines => prevMachines.map(m => {
      if (m.id === machineId) {
        // Boost health score and reset sensor readings
        const updatedMaint = [log, ...m.maintenanceHistory];
        
        // Simulating the fix:
        const resetTemp = m.type === 'Packaging Machine' ? 160.0 : 40.0;
        const resetToolWear = 5.0; // Restored cutter
        const resetVibration = 0.5; // Smooth run
        const resetHealth = 98; // Healthy index
        
        triggerToast(
          "Asset Service Logged", 
          `Calibration complete. Telemetry reset to normal for ${m.name}.`, 
          "success"
        );

        return {
          ...m,
          temperature: resetTemp,
          toolWear: resetToolWear,
          vibration: resetVibration,
          healthScore: resetHealth,
          status: 'Healthy',
          lastMaintenance: log.date,
          maintenanceHistory: updatedMaint
        };
      }
      return m;
    }));

    // Auto navigate back to details to check updated state
    setSelectedMachineId(machineId);
    setCurrentPage('assets');
  };

  // 4. Log Defect Report
  const handleAddDefectReport = (machineId, defect) => {
    setMachines(prev => prev.map(m => {
      if (m.id === machineId) {
        return {
          ...m,
          defectHistory: [defect, ...m.defectHistory]
        };
      }
      return m;
    }));

    setDefects(prev => [defect, ...prev]);
    triggerToast(
      "Quality Alert Logged", 
      `Rejected ${defect.quantity} defect units for batch ${defect.productId}.`, 
      "warning"
    );

    // Switch to Dashboard to see statistics
    setCurrentPage('dashboard');
  };

  // Telemetry Shortcut from Details to Log Tab
  const handleScheduleMaintenanceShortcut = (machineId) => {
    setPrefilledMachineId(machineId);
    setCurrentPage('logs');
  };

  // Background Live IoT Simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setMachines(prevMachines => {
        return prevMachines.map(m => {
          // Keep packaging sealer hot, fluctuate others around normal levels
          const tempShift = (Math.random() - 0.5) * 2.2;
          let newTemp = m.temperature + tempShift;

          // Enforce minimum temperatures
          if (m.type === 'Packaging Machine') {
            newTemp = Math.max(160, Math.min(175, newTemp));
          } else {
            newTemp = Math.max(30, Math.min(130, newTemp));
          }

          // Tool wear slowly degrades over time (+0.1% per cycle)
          const newToolWear = Math.min(100, m.toolWear + 0.08);

          // Vibration fluctuation
          const vibShift = (Math.random() - 0.5) * 0.4;
          const newVibration = Math.max(0.1, Math.min(12, m.vibration + vibShift));

          // Calculate a realistic Health Index dynamically
          let healthDeduction = 0;
          
          // Temperature impact
          if (m.type !== 'Packaging Machine' && newTemp > settings.tempThreshold) {
            healthDeduction += (newTemp - settings.tempThreshold) * 1.5;
          }
          // Tool wear impact
          if (newToolWear > settings.toolWearThreshold) {
            healthDeduction += (newToolWear - settings.toolWearThreshold) * 2;
          }
          // Vibration impact
          if (newVibration > settings.vibrationThreshold) {
            healthDeduction += (newVibration - settings.vibrationThreshold) * 12;
          }

          const newHealthScore = Math.max(10, Math.min(100, Math.round(100 - healthDeduction)));

          // Determine machine status
          let newStatus = 'Healthy';
          if (newHealthScore < 50 || newTemp > settings.tempThreshold + 20 || newToolWear > settings.toolWearThreshold + 10 || newVibration > settings.vibrationThreshold + 1.5) {
            newStatus = 'Critical';
          } else if (newHealthScore < 80 || newTemp > settings.tempThreshold - 5 || newToolWear > settings.toolWearThreshold - 10 || newVibration > settings.vibrationThreshold - 0.5) {
            newStatus = 'Warning';
          }

          // Check if machine entered a worse state, and trigger alert/toast
          if (newStatus !== m.status && newStatus !== 'Healthy') {
            const timeStr = new Date().toISOString().split('T')[0] + ' ' + new Date().toTimeString().split(' ')[0];
            
            // Build descriptions
            let alertTitle = `${m.id} Status Degraded to ${newStatus}`;
            let alertMsg = `Health dropped to ${newHealthScore}% (Temp: ${newTemp.toFixed(1)}°C, Wear: ${newToolWear.toFixed(1)}%)`;
            let suggestedAction = "Inspect spindle nodes and clear calibration.";

            if (newTemp > settings.tempThreshold) {
              alertTitle = `${m.id} Spindle Temp Exceeded Limit (${newTemp.toFixed(1)}°C)`;
              suggestedAction = "Verify cooling lines and reduce axis feed rate.";
            } else if (newToolWear > settings.toolWearThreshold) {
              alertTitle = `${m.id} Critical Tool Wear detected (${newToolWear.toFixed(1)}%)`;
              suggestedAction = "Replace spindle cutter jaws and recalibrate offsets.";
            }

            // Create alert entry
            const newAlert = {
              id: `alert-${Date.now()}-${m.id}`,
              severity: newStatus,
              machineId: m.id,
              timestamp: timeStr,
              title: alertTitle,
              suggestedAction,
              acknowledged: false
            };

            // Trigger alert updates and toast notifications in parent state
            setAlerts(prev => [newAlert, ...prev]);
            triggerToast(
              newStatus === 'Critical' ? "CRITICAL ALERT" : "TELEMETRY WARNING",
              alertTitle,
              newStatus === 'Critical' ? 'danger' : 'warning'
            );
          }

          return {
            ...m,
            temperature: newTemp,
            toolWear: newToolWear,
            vibration: newVibration,
            healthScore: newHealthScore,
            status: newStatus
          };
        });
      });
    }, 2800);

    return () => clearInterval(timer);
  }, [settings]);

  // Route page components depending on page state
  const renderPage = () => {
    // If selectedMachineId is active and we are in assets view, show diagnostics details
    if (currentPage === 'assets' && selectedMachineId) {
      return (
        <MachineDetails 
          machineId={selectedMachineId} 
          machines={machines} 
          onBack={() => setSelectedMachineId(null)}
          onScheduleMaintenanceShortcut={handleScheduleMaintenanceShortcut}
        />
      );
    }

    switch (currentPage) {
      case 'dashboard':
        return (
          <Dashboard 
            machines={machines} 
            alerts={alerts}
            defects={defects}
            onAcknowledgeAlert={handleAcknowledgeAlert}
            onViewDetails={(id) => { setSelectedMachineId(id); setCurrentPage('assets'); }}
            searchQuery={searchQuery}
          />
        );
      case 'assets':
        return (
          <Assets 
            machines={machines} 
            onAddMachine={handleAddMachine}
            onViewDetails={(id) => { setSelectedMachineId(id); }}
            searchQuery={searchQuery}
          />
        );
      case 'logs':
        return (
          <OperationsLog 
            machines={machines}
            prefilledMachineId={prefilledMachineId}
            setPrefilledMachineId={setPrefilledMachineId}
            onAddMaintenanceLog={handleAddMaintenanceLog}
            onAddDefectReport={handleAddDefectReport}
            settings={settings}
          />
        );
      case 'analytics':
        return (
          <Analytics 
            machines={machines} 
            defects={defects}
            onViewDetails={(id) => { setSelectedMachineId(id); setCurrentPage('assets'); }}
          />
        );
      case 'settings':
        return (
          <Settings 
            theme={theme}
            setTheme={setTheme}
            settings={settings}
            onChangeSettings={setSettings}
          />
        );
      default:
        return (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <h2>404 - Section Not Found</h2>
          </div>
        );
    }
  };

  const getPageTitle = () => {
    if (currentPage === 'assets' && selectedMachineId) {
      return `Diagnostics Cell: ${selectedMachineId}`;
    }
    const titles = {
      dashboard: "Command Center Overview",
      assets: "Line Machinery Registry",
      logs: "Operations & Repair Log",
      analytics: "Yield & Health Intelligence",
      settings: "Control Node Configuration"
    };
    return titles[currentPage] || "FactoryPulse";
  };

  return (
    <div className="app-container">
      {/* Navigation sidebar (Fixed left) */}
      <Sidebar currentPage={currentPage} setCurrentPage={(page) => {
        // Clear details route when clicking other menu items
        setSelectedMachineId(null);
        setCurrentPage(page);
      }} />

      {/* Main body content shell */}
      <main className="main-content">
        <Navbar 
          title={getPageTitle()} 
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          alerts={alerts}
          onAcknowledgeAlert={handleAcknowledgeAlert}
          onClearAlerts={handleClearAlerts}
          setCurrentPage={setCurrentPage}
          setSelectedMachineId={setSelectedMachineId}
          theme={theme}
          setTheme={setTheme}
        />

        <div className="content-body">
          {renderPage()}
        </div>
      </main>

      {/* Floating overlay popups */}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
