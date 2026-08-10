import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import AlertsHistory from './pages/AlertsHistory';
import TelemetryHistory from './pages/TelemetryHistory';
import UserManagement from './pages/UserManagement';
// API services
import { 
  getMachines, 
  getMachineById,
  createMachine, 
  getAlerts, 
  acknowledgeAlert, 
  clearAllAlerts, 
  getSettings, 
  updateSettings, 
  getDefects, 
  logDefect, 
  logMaintenance, 
  postTelemetry,
  getTelemetryLogs,
  getAnalyticsOverview,
  getMaintenanceHistory
} from './services/factoryService';

export default function App() {
  // Global App States
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedMachineId, setSelectedMachineId] = useState(null);
  const [machines, setMachines] = useState([]); // holds top 5 critical machines
  const [alerts, setAlerts] = useState([]); // holds latest 10 alerts
  const [defects, setDefects] = useState([]); // holds latest 5 defects
  const [settings, setSettings] = useState({
    tempThreshold: 85.0,
    toolWearThreshold: 75.0,
    vibrationThreshold: 4.0,
    technicians: [],
    defectTypes: [],
    serviceTypes: [],
    severities: [],
    simulationLimit: parseInt(localStorage.getItem('fp_simulation_limit') || '15')
  });
  const [theme, setTheme] = useState('light');
  const [toasts, setToasts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [prefilledMachineId, setPrefilledMachineId] = useState(null);
  
  // Optimized Dashboard and Detail States
  const [kpis, setKpis] = useState({
    totalMachines: 0,
    healthyMachines: 0,
    criticalMachines: 0,
    warningMachines: 0,
    pendingMaintenance: 0,
    openAlerts: 0,
    defectsToday: 0,
    averageTemperature: 50
  });
  const [recentTelemetry, setRecentTelemetry] = useState([]);
  const [recentMaintenance, setRecentMaintenance] = useState([]);
  const [selectedMachineDetail, setSelectedMachineDetail] = useState(null);

  const recentAlertsRef = useRef([]);

  // Auth state
  const [currentUser, setCurrentUser] = useState(() => {
    const cached = localStorage.getItem('fp_current_user');
    return cached ? JSON.parse(cached) : null;
  });
  const [authView, setAuthView] = useState('login');

  // Toast Helper (stable reference)
  const triggerToast = useCallback((title, desc, type = 'info') => {
    setToasts(prev => {
      // 1. Determine duration based on type
      let duration = 3000;
      if (type === 'danger') duration = 6000;
      else if (type === 'warning') duration = 4500;

      // 2. Check for duplicate active toasts (ignore already exiting duplicates)
      const duplicateIndex = prev.findIndex(t => t.title === title && t.desc === desc && !t.isExiting);

      let nextToasts = [...prev];

      if (duplicateIndex !== -1) {
        // Update the existing toast (reset timer by changing its id/key)
        const updatedToast = {
          ...prev[duplicateIndex],
          id: `toast-${Date.now()}-${Math.random()}`,
          duration
        };
        nextToasts.splice(duplicateIndex, 1);
        nextToasts.push(updatedToast);
      } else {
        // Create new toast
        const newToast = {
          id: `toast-${Date.now()}-${Math.random()}`,
          title,
          desc,
          type,
          duration,
          isExiting: false
        };
        nextToasts.push(newToast);
      }

      // 3. Limit active toasts to a maximum of 3 (FIFO queue)
      const activeToasts = nextToasts.filter(t => !t.isExiting);
      if (activeToasts.length > 3) {
        const countToMark = activeToasts.length - 3;
        let marked = 0;
        nextToasts = nextToasts.map(t => {
          if (!t.isExiting && marked < countToMark) {
            marked++;
            return { ...t, isExiting: true };
          }
          return t;
        });
      }

      return nextToasts;
    });
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.map(t => t.id === id ? { ...t, isExiting: true } : t));
  }, []);

  const deleteToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Synchronize data from backend (Optimized / Lightweight)
  const fetchData = useCallback(async () => {
    try {
      const [kpisData, recentAlertsData, recentTelemetryData, criticalMachinesData, recentDefectsData, recentMaintenanceData, settingsData] = await Promise.all([
        getAnalyticsOverview(),
        getAlerts({ page: 1, limit: 10 }),
        getTelemetryLogs({ page: 1, limit: 20 }),
        getMachines({ page: 1, limit: 5, sortBy: 'healthScore', sortOrder: 'asc' }),
        getDefects({ page: 1, limit: 5 }),
        getMaintenanceHistory({ page: 1, limit: 5 }),
        getSettings()
      ]);
      
      setKpis(kpisData);
      setAlerts(recentAlertsData.data || []);
      recentAlertsRef.current = recentAlertsData.data || [];
      setRecentTelemetry(recentTelemetryData.data || []);
      setMachines(criticalMachinesData.data || []);
      setDefects(recentDefectsData.data || []);
      setRecentMaintenance(recentMaintenanceData.data || []);
      setSettings({
        ...settingsData,
        simulationLimit: parseInt(localStorage.getItem('fp_simulation_limit') || '15')
      });
    } catch (error) {
      console.error('Error fetching backend data:', error);
      triggerToast('API Sync Error', 'Failed to synchronize with plant backend databases. Retrying...', 'danger');
    }
  }, [triggerToast]);

  // Trigger synchronization on user state changes
  useEffect(() => {
    if (currentUser) {
      fetchData();
    }
  }, [currentUser, fetchData]);

  // Auth failure listener (401 redirection)
  useEffect(() => {
    const handleAuthFailure = () => {
      handleLogout();
      triggerToast("Session Terminated", "Your session has expired. Please authenticate again.", "warning");
    };
    window.addEventListener('auth-failure', handleAuthFailure);
    return () => window.removeEventListener('auth-failure', handleAuthFailure);
  }, [triggerToast]);

  // Settings page protection
  useEffect(() => {
    if (currentUser && currentUser.role !== 'Admin' && currentPage === 'settings') {
      setCurrentPage('dashboard');
    }
  }, [currentPage, currentUser]);

  // Sync Theme attribute on document element for CSS variables
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // 1. Alert Acknowledgers
  const handleAcknowledgeAlert = useCallback(async (alertId) => {
    try {
      await acknowledgeAlert(alertId);
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, acknowledged: true } : a));
      triggerToast("Alert Acknowledged", "Incident flagged as active monitoring in progress.", "success");
    } catch (err) {
      console.error(err);
      triggerToast("Action Failed", "Could not acknowledge alert.", "danger");
    }
  }, [triggerToast]);

  const handleClearAlerts = useCallback(async () => {
    try {
      await clearAllAlerts();
      setAlerts(prev => prev.map(a => ({ ...a, acknowledged: true })));
      triggerToast("All Alerts Cleared", "Incident register marked as acknowledged.", "success");
    } catch (err) {
      console.error(err);
      triggerToast("Action Failed", "Could not clear incident register.", "danger");
    }
  }, [triggerToast]);

  // 2. Add Asset
  const handleAddMachine = useCallback(async (newMachine) => {
    try {
      await createMachine(newMachine);
      await fetchData();
      triggerToast("Asset Registered", `Machine ${newMachine.id} added to the line database.`, "success");
    } catch (err) {
      console.error(err);
      triggerToast("Registration Failed", "Failed to register machine in database.", "danger");
    }
  }, [fetchData, triggerToast]);

  // 3. Log Maintenance (Resets telemetry & health score back to perfect!)
  const handleAddMaintenanceLog = useCallback(async (machineId, log) => {
    try {
      await logMaintenance({
        machineId,
        date: log.date,
        type: log.type,
        technician: log.technician,
        partsReplaced: log.partsReplaced,
        remarks: log.remarks
      });
      
      await fetchData();

      triggerToast(
        "Asset Service Logged", 
        `Calibration complete. Telemetry reset to normal for machine.`, 
        "success"
      );

      // Auto navigate back to details to check updated state
      setSelectedMachineId(machineId);
      setCurrentPage('assets');
    } catch (err) {
      console.error(err);
      triggerToast("Action Failed", "Could not save maintenance record.", "danger");
    }
  }, [fetchData, triggerToast]);

  // 4. Log Defect Report
  const handleAddDefectReport = useCallback(async (machineId, defect) => {
    try {
      await logDefect({
        machineId,
        productId: defect.productId,
        type: defect.type,
        severity: defect.severity,
        quantity: defect.quantity,
        inspector: defect.inspector,
        date: defect.date,
        notes: defect.notes
      });
      
      await fetchData();

      triggerToast(
        "Quality Alert Logged", 
        `Rejected ${defect.quantity} defect units for batch ${defect.productId}.`, 
        "warning"
      );

      // Switch to Dashboard to see statistics
      setCurrentPage('dashboard');
    } catch (err) {
      console.error(err);
      triggerToast("Action Failed", "Could not submit defect report.", "danger");
    }
  }, [fetchData, triggerToast]);

  // Telemetry Shortcut from Details to Log Tab
  const handleScheduleMaintenanceShortcut = useCallback((machineId) => {
    setPrefilledMachineId(machineId);
    setCurrentPage('logs');
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('fp_token');
    localStorage.removeItem('fp_current_user');
    setCurrentUser(null);
    setCurrentPage('dashboard');
    triggerToast("Logged Out", "Session terminated. Safe operation mode active.", "info");
  }, [triggerToast]);

  const handleViewDetails = useCallback((id) => {
    setSelectedMachineId(id);
    setCurrentPage('assets');
  }, []);

  // Machine Detail Fetcher
  useEffect(() => {
    if (!selectedMachineId) {
      setSelectedMachineDetail(null);
      return;
    }
    const fetchDetail = async () => {
      try {
        const detail = await getMachineById(selectedMachineId);
        if (detail) {
          setSelectedMachineDetail(detail);
        }
      } catch (err) {
        console.error('Failed to fetch machine detail:', err);
      }
    };
    fetchDetail();
  }, [selectedMachineId]);

  // Background Live IoT Simulation (Configurable Subset Limit with Rotation)
  useEffect(() => {
    if (!currentUser) return;
    if (settings.telemetrySimulatorEnabled === false) {
      return;
    }

    let activeSims = [];
    let totalPages = 1;
    let currentPage = 1;
    let cycleCount = 0;
    const limit = settings.simulationLimit || 15;

    const fetchSims = async (p) => {
      try {
        const res = await getMachines({ page: p, limit });
        if (res) {
          activeSims = res.data || [];
          totalPages = res.totalPages || 1;
          currentPage = p;
        }
      } catch (err) {
        console.error('Failed to load simulation machines:', err);
      }
    };

    const initSim = async () => {
      await fetchSims(1);
    };

    initSim();

    const timer = setInterval(async () => {
      cycleCount++;
      if (cycleCount >= 6) { // Rotate active simulation set every 30 seconds (6 cycles)
        cycleCount = 0;
        const randomPage = Math.floor(Math.random() * totalPages) + 1;
        await fetchSims(randomPage);
      }

      if (activeSims.length === 0) return;
      try {
        // Generate simulated sensor fluctuations for only the configured subset of simulation machines
        const telemetryPromises = activeSims.map(m => {
          const tempShift = (Math.random() - 0.5) * 2.2;
          let newTemp = m.temperature + tempShift;

          if (m.type === 'Packaging Machine') {
            newTemp = Math.max(160, Math.min(175, newTemp));
          } else {
            newTemp = Math.max(30, Math.min(130, newTemp));
          }

          const newToolWear = Math.min(100, m.toolWear + 0.08);
          const vibShift = (Math.random() - 0.5) * 0.4;
          const newVibration = Math.max(0.1, Math.min(12, m.vibration + vibShift));

          // Generate small controlled variations for volt, rotate, pressure based on historical baselines
          const voltBaseline = m.volt > 0 ? m.volt : 200.0;
          const voltShift = (Math.random() - 0.5) * 5.0; // +/- 2.5 V
          const newVolt = Math.max(150, Math.min(260, voltBaseline + voltShift));

          const rotateBaseline = m.rotate > 0 ? m.rotate : 450.0;
          const rotateShift = (Math.random() - 0.5) * 15.0; // +/- 7.5 rpm
          const newRotate = Math.max(300, Math.min(600, rotateBaseline + rotateShift));

          const pressureBaseline = m.pressure > 0 ? m.pressure : 110.0;
          const pressureShift = (Math.random() - 0.5) * 3.0; // +/- 1.5 bar
          const newPressure = Math.max(80, Math.min(150, pressureBaseline + pressureShift));

          return postTelemetry({
            machineId: m.id,
            temperature: Number(newTemp.toFixed(1)),
            toolWear: Number(newToolWear.toFixed(2)),
            vibration: Number(newVibration.toFixed(2)),
            volt: Number(newVolt.toFixed(2)),
            rotate: Number(newRotate.toFixed(2)),
            pressure: Number(newPressure.toFixed(2))
          });
        });

        await Promise.all(telemetryPromises);

        // Fetch updated simulation machines to get fresh current state for next iteration
        const updatedSimRes = await getMachines({ page: currentPage, limit });
        activeSims = updatedSimRes.data || [];

        // Fetch updated dashboard view data from backend
        const [kpisData, recentAlertsData, recentTelemetryData, criticalMachinesData, recentDefectsData, recentMaintenanceData] = await Promise.all([
          getAnalyticsOverview(),
          getAlerts({ page: 1, limit: 10 }),
          getTelemetryLogs({ page: 1, limit: 20 }),
          getMachines({ page: 1, limit: 5, sortBy: 'healthScore', sortOrder: 'asc' }),
          getDefects({ page: 1, limit: 5 }),
          getMaintenanceHistory({ page: 1, limit: 5 })
        ]);

        // Show toasts for newly generated alerts
        const newUnacknowledgedAlerts = (recentAlertsData.data || []).filter(
          newA => !newA.acknowledged && !recentAlertsRef.current.some(oldA => oldA.id === newA.id)
        );

        newUnacknowledgedAlerts.forEach(alert => {
          triggerToast(
            alert.severity === 'Critical' ? "CRITICAL ALERT" : "TELEMETRY WARNING",
            alert.title,
            alert.severity === 'Critical' ? 'danger' : 'warning'
          );
        });

        // Update states
        setKpis(kpisData);
        setAlerts(recentAlertsData.data || []);
        recentAlertsRef.current = recentAlertsData.data || [];
        setRecentTelemetry(recentTelemetryData.data || []);
        setMachines(criticalMachinesData.data || []);
        setDefects(recentDefectsData.data || []);
        setRecentMaintenance(recentMaintenanceData.data || []);

        // Also refresh selected machine details in real time if visible
        if (selectedMachineId) {
          const matched = (updatedSimRes.data || []).find(x => x.id === selectedMachineId);
          if (matched) {
            setSelectedMachineDetail(matched);
          } else {
            const detail = await getMachineById(selectedMachineId);
            if (detail) {
              setSelectedMachineDetail(detail);
            }
          }
        }
      } catch (err) {
        console.error('Failed to update live telemetry loop:', err);
      }
    }, 5000); // Poll/update every 5 seconds

    return () => clearInterval(timer);
  }, [currentUser, selectedMachineId, settings.simulationLimit, settings.telemetrySimulatorEnabled, triggerToast]);

  const handleUpdateSettings = useCallback(async (newSettings) => {
    if (newSettings.simulationLimit !== undefined) {
      localStorage.setItem('fp_simulation_limit', newSettings.simulationLimit.toString());
    }
    setSettings(newSettings);
    try {
      const { simulationLimit, ...dbSettings } = newSettings;
      await updateSettings(dbSettings);
    } catch (err) {
      console.error('Failed to update settings:', err);
      triggerToast("Update Failed", "Could not synchronize thresholds to database.", "danger");
    }
  }, [triggerToast]);

  // Route page components depending on page state
  const renderPage = () => {
    // If selectedMachineId is active and we are in assets view, show diagnostics details
    if (currentPage === 'assets' && selectedMachineId) {
      return (
        <MachineDetails 
          machineId={selectedMachineId} 
          machine={selectedMachineDetail}
          machines={machines} 
          onBack={() => setSelectedMachineId(null)}
          onScheduleMaintenanceShortcut={handleScheduleMaintenanceShortcut}
          currentUser={currentUser}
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
            kpis={kpis}
            recentTelemetry={recentTelemetry}
            recentMaintenance={recentMaintenance}
            onAcknowledgeAlert={handleAcknowledgeAlert}
            onViewDetails={handleViewDetails}
            searchQuery={searchQuery}
            currentUser={currentUser}
          />
        );
      case 'assets':
        return (
          <Assets 
            onAddMachine={handleAddMachine}
            onViewDetails={(id) => { setSelectedMachineId(id); }}
            searchQuery={searchQuery}
            currentUser={currentUser}
          />
        );
      case 'alerts':
        return (
          <AlertsHistory 
            onAcknowledgeAlert={handleAcknowledgeAlert}
            onViewDetails={handleViewDetails}
            currentUser={currentUser}
          />
        );
      case 'telemetry':
        return (
          <TelemetryHistory 
            onViewDetails={handleViewDetails}
          />
        );
      case 'logs':
        return (
          <OperationsLog 
            prefilledMachineId={prefilledMachineId}
            setPrefilledMachineId={setPrefilledMachineId}
            onAddMaintenanceLog={handleAddMaintenanceLog}
            onAddDefectReport={handleAddDefectReport}
            settings={settings}
            currentUser={currentUser}
          />
        );
      case 'analytics':
        return (
          <Analytics 
            machines={machines} 
            defects={defects}
            onViewDetails={handleViewDetails}
          />
        );
      case 'users':
        if (currentUser?.role !== 'Admin') {
          // Prevent non-admin access and return to dashboard
          setTimeout(() => setCurrentPage('dashboard'), 0);
          return null;
        }
        return (
          <UserManagement 
            currentUser={currentUser}
          />
        );
      case 'settings':
        return (
          <Settings 
            theme={theme}
            setTheme={setTheme}
            settings={settings}
            onChangeSettings={handleUpdateSettings}
            currentUser={currentUser}
            onLogout={handleLogout}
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
      alerts: "Incident Room & Alerts",
      telemetry: "Real-time Telemetry Logs",
      logs: "Operations & Repair Log",
      analytics: "Yield & Health Intelligence",
      settings: "Control Node Configuration"
    };
    return titles[currentPage] || "FactoryPulse";
  };

  if (!currentUser) {
    if (authView === 'signup') {
      return (
        <div className="app-container">
          <SignUp 
            onNavigateToLogin={() => setAuthView('login')} 
            triggerToast={triggerToast} 
          />
        </div>
      );
    }
    return (
      <div className="app-container">
        <Login 
          onLoginSuccess={(user) => {
            setCurrentUser(user);
            localStorage.setItem('fp_current_user', JSON.stringify(user));
            triggerToast("Welcome Back", `Successfully logged in as ${user.name}.`, "success");
          }} 
          onNavigateToSignUp={() => setAuthView('signup')} 
          triggerToast={triggerToast} 
        />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Navigation sidebar (Fixed left) */}
      <Sidebar 
        currentPage={currentPage} 
        setCurrentPage={(page) => {
          // Clear details route when clicking other menu items
          setSelectedMachineId(null);
          setCurrentPage(page);
        }} 
        currentUser={currentUser}
        onLogout={handleLogout}
      />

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
          currentUser={currentUser}
        />

        <div className="content-body">
          {renderPage()}
        </div>
      </main>

      {/* Floating overlay popups */}
      <ToastContainer toasts={toasts} removeToast={removeToast} deleteToast={deleteToast} />
    </div>
  );
}
