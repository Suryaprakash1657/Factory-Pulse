import React from 'react';
import { 
  Sliders, 
  User, 
  Bell, 
  Info, 
  Moon, 
  Sun, 
  CheckCircle,
  AlertTriangle,
  Radio,
  LogOut
} from 'lucide-react';

export default function Settings({ 
  theme, 
  setTheme, 
  settings, 
  onChangeSettings,
  currentUser,
  onLogout
}) {

  const handleSliderChange = (field, value) => {
    onChangeSettings({
      ...settings,
      [field]: Number(value)
    });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
      
      {/* Left Column: Theme & Thresholds */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Theme Card */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              {theme === 'light' ? <Sun size={18} /> : <Moon size={18} />}
              Display Theme Selection
            </h3>
          </div>
          
          <div className="theme-options-grid">
            <div 
              className={`theme-card ${theme === 'light' ? 'active' : ''}`}
              onClick={() => setTheme('light')}
            >
              <div className="theme-preview-light" />
              <span>Enterprise Light</span>
            </div>
            
            <div 
              className={`theme-card ${theme === 'dark' ? 'active' : ''}`}
              onClick={() => setTheme('dark')}
            >
              <div className="theme-preview-dark" />
              <span>Industrial Dark</span>
            </div>
          </div>
        </div>

        {/* Alarm Thresholds */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <Sliders size={18} />
              IoT Alarm Limit Thresholds
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="settings-indicator">
              <span className="dot warning"></span>
              <span>Dynamic simulated telemetry updates trigger alerts based on these sliders.</span>
            </div>

            {currentUser?.role !== 'Admin' && (
              <div className="settings-indicator" style={{ backgroundColor: 'rgba(239, 68, 68, 0.08)', borderColor: 'rgba(239, 68, 68, 0.2)', color: 'var(--danger)', padding: '8px 12px', fontSize: '0.8rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="dot critical"></span>
                <span>You do not have administrative privileges to adjust these alarm thresholds.</span>
              </div>
            )}

            {/* Temp Threshold */}
            <div className="slider-container">
              <div className="slider-header">
                <span>Temperature Alarm Limit</span>
                <span className="slider-value">{settings.tempThreshold}°C</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="150" 
                step="5"
                className="range-slider"
                value={settings.tempThreshold}
                onChange={(e) => handleSliderChange('tempThreshold', e.target.value)}
                disabled={currentUser?.role !== 'Admin'}
              />
            </div>

            {/* Tool Wear Threshold */}
            <div className="slider-container">
              <div className="slider-header">
                <span>Critical Tool Wear Limit</span>
                <span className="slider-value">{settings.toolWearThreshold}%</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="100" 
                className="range-slider"
                value={settings.toolWearThreshold}
                onChange={(e) => handleSliderChange('toolWearThreshold', e.target.value)}
                disabled={currentUser?.role !== 'Admin'}
              />
            </div>

            {/* Vibration Threshold */}
            <div className="slider-container">
              <div className="slider-header">
                <span>Max Safe Vibration Index</span>
                <span className="slider-value">{settings.vibrationThreshold} mm/s</span>
              </div>
              <input 
                type="range" 
                min="1.0" 
                max="10.0" 
                step="0.5"
                className="range-slider"
                value={settings.vibrationThreshold}
                onChange={(e) => handleSliderChange('vibrationThreshold', e.target.value)}
                disabled={currentUser?.role !== 'Admin'}
              />
            </div>

            {/* Active Simulation Machines Limit */}
            <div className="slider-container">
              <div className="slider-header">
                <span>Simulation Active Machinery Subset</span>
                <span className="slider-value">{settings.simulationLimit || 15} assets</span>
              </div>
              <input 
                type="range" 
                min="5" 
                max="30" 
                step="1"
                className="range-slider"
                value={settings.simulationLimit || 15}
                onChange={(e) => handleSliderChange('simulationLimit', e.target.value)}
                disabled={currentUser?.role !== 'Admin'}
              />
            </div>
          </div>
        </div>

      </div>

      {/* Right Column: User Profile & Notification Prefs & System Info */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* User Profile Info */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <User size={18} />
              Operator Profile
            </h3>
          </div>

          <div style={{ display: 'flex', gap: '20px', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              fontSize: '1.5rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {currentUser ? currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : "SJ"}
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>{currentUser ? currentUser.name : "Sarah Jenkins"}</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {currentUser ? currentUser.role : "Lead Automation & Robotics Engineer"}
              </p>
            </div>
          </div>

          <div className="details-list-grid" style={{ gap: '12px' }}>
            <div className="details-list-item">
              <span className="details-label">Assigned Sector</span>
              <span className="details-value">{currentUser ? (currentUser.companyName || "Austin Gigafactory - Wing B") : "Austin Gigafactory - Wing B"}</span>
            </div>
            <div className="details-list-item">
              <span className="details-label">Shift Schedule</span>
              <span className="details-value">Shift A (06:00 - 14:00)</span>
            </div>
            <div className="details-list-item">
              <span className="details-label">Email Contact</span>
              <span className="details-value">{currentUser ? currentUser.email : "s.jenkins@factorypulse.com"}</span>
            </div>
            <div className="details-list-item">
              <span className="details-label">Authorization Rank</span>
              <span className="details-value">
                {currentUser 
                  ? (currentUser.role === 'Admin' ? 'Level 5 (Plant Director)' 
                     : currentUser.role === 'Maintenance Engineer' ? 'Level 3 (Senior Engineer)'
                     : currentUser.role === 'Quality Inspector' ? 'Level 2 (Inspector Analyst)'
                     : 'Level 1 (Operator)')
                  : "Level 1 (Operator)"}
              </span>
            </div>
          </div>

          {currentUser && (
            <button
              onClick={onLogout}
              style={{
                width: '100%',
                marginTop: '20px',
                padding: '10px 16px',
                backgroundColor: 'var(--danger-light)',
                color: 'var(--danger)',
                border: '1px solid var(--danger)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--danger)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--danger-light)';
                e.currentTarget.style.color = 'var(--danger)';
              }}
            >
              <LogOut size={16} />
              Log Out of Facility Node
            </button>
          )}
        </div>

        {/* Notification Preferences */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <Bell size={18} />
              Incident Dispatch Channels
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { id: 'sound', label: 'Sound Alarm on Factory Floor Speaker', desc: 'Siren sound triggered inside target machine cell' },
              { id: 'sms', label: 'SMS Dispatch to On-Call Technician', desc: 'Dispatches detailed incident message on critical status' },
              { id: 'browser', label: 'Browser Push Notifications', desc: 'Push telemetry popups while tab is running' },
              { id: 'email', label: 'Log Daily Quality Briefing PDF', desc: 'Email yield summaries to facility supervisor' }
            ].map(item => (
              <label 
                key={item.id} 
                style={{ 
                  display: 'flex', 
                  gap: '12px', 
                  alignItems: 'flex-start', 
                  cursor: 'pointer',
                  padding: '10px',
                  borderRadius: 'var(--radius-sm)',
                  transition: 'background-color 0.2s ease'
                }}
                className="table-row-clickable"
              >
                <input 
                  type="checkbox" 
                  defaultChecked={item.id !== 'sms'}
                  style={{ width: '16px', height: '16px', marginTop: '3px', accentColor: 'var(--primary)' }} 
                />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{item.label}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{item.desc}</span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* System Information */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <Info size={18} />
              System Diagnostics
            </h3>
          </div>

          <div className="details-list-grid" style={{ gap: '12px' }}>
            <div className="details-list-item">
              <span className="details-label">Software Version</span>
              <span className="details-value">v1.4.2-build.2026</span>
            </div>
            <div className="details-list-item">
              <span className="details-label">MQTT Connection Status</span>
              <span className="details-value" style={{ color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Radio size={12} className="dot healthy" /> Connected
              </span>
            </div>
            <div className="details-list-item">
              <span className="details-label">Broker Link</span>
              <span className="details-value"><code>mqtt://broker.pulse.internal:1883</code></span>
            </div>
            <div className="details-list-item">
              <span className="details-label">Roundtrip Latency</span>
              <span className="details-value">12ms (Austin Nodes)</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
