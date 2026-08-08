import React, { useState, useEffect } from 'react';
import { Mail, Lock, Activity, CheckCircle, AlertTriangle } from 'lucide-react';
import { 
  Card, 
  TextField, 
  PasswordField, 
  Checkbox, 
  PrimaryButton, 
  SecondaryButton, 
  Divider 
} from '../components/AuthComponents';
import './Auth.css';
import { login } from '../services/factoryService';

// Basic email pattern regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login({ 
  onLoginSuccess, 
  onNavigateToSignUp, 
  triggerToast 
}) {
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Status State
  const [errors, setErrors] = useState({ email: '', password: '', general: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });

  // Validate on change if fields are touched
  useEffect(() => {
    const newErrors = { email: '', password: '', general: '' };
    
    if (touched.email) {
      if (!email.trim()) {
        newErrors.email = 'Email address is required';
      } else if (!EMAIL_REGEX.test(email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }
    
    if (touched.password) {
      if (!password) {
        newErrors.password = 'Password is required';
      }
    }
    
    setErrors(newErrors);
  }, [email, password, touched]);

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Mark all as touched
    setTouched({ email: true, password: true });
    
    if (!email.trim() || !EMAIL_REGEX.test(email) || !password) {
      return;
    }

    setIsLoading(true);
    setErrors(prev => ({ ...prev, general: '' }));

    try {
      const data = await login(email, password);
      // Cache JWT token in localStorage
      localStorage.setItem('fp_token', data.token);

      setIsLoading(false);
      setShowSuccess(true);
      
      // Save remember state or session cached details
      if (rememberMe) {
        localStorage.setItem('fp_remember_email', email);
      } else {
        localStorage.removeItem('fp_remember_email');
      }

      // Wait for success screen, then navigate
      setTimeout(() => {
        onLoginSuccess(data.user);
      }, 1500);
    } catch (err) {
      setIsLoading(false);
      const errMsg = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Invalid email or password. Please try again.';
      setErrors(prev => ({
        ...prev,
        general: errMsg
      }));
      if (triggerToast) {
        triggerToast("Authentication Failed", errMsg, "danger");
      }
    }
  };

  // Guest login Handler (Authenticates with seeded Guest account on the database)
  const handleGuestLogin = async () => {
    setIsLoading(true);
    try {
      // Login with default seeded Quality Inspector user
      const data = await login('lisa.cooper@factorypulse.com', 'Pulse123!');
      localStorage.setItem('fp_token', data.token);

      setIsLoading(false);
      setShowSuccess(true);

      setTimeout(() => {
        onLoginSuccess(data.user);
      }, 1500);
    } catch (err) {
      setIsLoading(false);
      if (triggerToast) {
        triggerToast("Guest Access Failed", "Unable to connect to plant default credentials.", "danger");
      }
    }
  };

  // Pre-fill email if remember me was active previously
  useEffect(() => {
    const savedEmail = localStorage.getItem('fp_remember_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  // Check if button should be disabled
  const isButtonDisabled = 
    !email.trim() || 
    !password || 
    !EMAIL_REGEX.test(email) || 
    errors.email !== '' || 
    errors.password !== '';

  return (
    <div className="auth-container">
      {showSuccess && (
        <div className="auth-success-overlay">
          <div className="auth-success-circle">
            <CheckCircle size={44} strokeWidth={2.5} />
          </div>
          <h2 className="auth-success-title">Access Granted</h2>
          <p className="auth-success-subtitle">Calibrating system telemetry & command overview...</p>
        </div>
      )}

      {/* Left Section: Welcome and Smart Factory Illustration */}
      <div className="auth-left">
        <div className="auth-left-header">
          <div className="auth-logo-icon">
            <Activity size={24} strokeWidth={2.5} />
          </div>
          <span className="auth-logo-text">FactoryPulse</span>
        </div>

        <div className="auth-left-content">
          <h1 className="auth-welcome-title">Enterprise IoT Monitoring</h1>
          <p className="auth-welcome-desc">
            Monitor machine health, maintenance activities, and production quality from one intelligent platform.
          </p>
          
          <div className="auth-illustration-container">
            {/* Custom high-fidelity smart factory SVG illustration */}
            <svg 
              viewBox="0 0 500 350" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              className="auth-illustration-svg"
            >
              {/* Grid Background */}
              <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(16, 98, 254, 0.04)" strokeWidth="1" />
                </pattern>
                <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1062fe" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#0042b3" stopOpacity="0.8" />
                </linearGradient>
                <linearGradient id="grad2" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#047857" stopOpacity="0.8" />
                </linearGradient>
                <linearGradient id="glowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1062fe" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                </linearGradient>
              </defs>
              
              <rect width="500" height="350" fill="url(#grid)" />
              
              {/* Neon Glow Circle */}
              <circle cx="250" cy="175" r="110" stroke="url(#glowGrad)" strokeWidth="8" fill="none" />
              
              {/* Floor Base */}
              <rect x="80" y="270" width="340" height="12" rx="6" fill="#1e293b" />
              <line x1="80" y1="282" x2="420" y2="282" stroke="var(--primary)" strokeWidth="2" strokeOpacity="0.4" />

              {/* Machine Box Left */}
              <rect x="110" y="190" width="70" height="80" rx="6" fill="#1e293b" stroke="#334155" strokeWidth="2" />
              <rect x="120" y="200" width="50" height="30" rx="3" fill="#0f172a" />
              {/* Glowing Indicator LEDs */}
              <circle cx="130" cy="245" r="4" fill="#10b981" />
              <circle cx="145" cy="245" r="4" fill="#f59e0b" />
              <circle cx="160" cy="245" r="4" fill="#ef4444" />
              {/* Simulated Sine Wave Graph */}
              <path d="M 125 215 Q 135 205 145 215 T 165 215" stroke="#1062fe" strokeWidth="2" fill="none" />

              {/* Robotic Arm in Middle */}
              {/* Base */}
              <path d="M 220 270 L 230 220 L 270 220 L 280 270 Z" fill="#334155" />
              <circle cx="250" cy="220" r="12" fill="#475569" stroke="#1062fe" strokeWidth="2" />
              {/* Arm Joint 1 */}
              <line x1="250" y1="220" x2="280" y2="140" stroke="#475569" strokeWidth="8" strokeLinecap="round" />
              <line x1="250" y1="220" x2="280" y2="140" stroke="#1062fe" strokeWidth="2" strokeLinecap="round" />
              <circle cx="280" cy="140" r="8" fill="#334155" stroke="#1062fe" strokeWidth="2" />
              {/* Arm Joint 2 */}
              <line x1="280" y1="140" x2="230" y2="110" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
              <line x1="280" y1="140" x2="230" y2="110" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
              <circle cx="230" cy="110" r="6" fill="#1e293b" />
              
              {/* Claw Grabbing Object */}
              <path d="M 225 110 Q 220 120 225 125" stroke="#475569" strokeWidth="3" fill="none" />
              <path d="M 235 110 Q 240 120 235 125" stroke="#475569" strokeWidth="3" fill="none" />
              {/* Floating Quality Box */}
              <rect x="218" y="125" width="24" height="24" rx="4" fill="url(#grad2)" />
              <path d="M 225 137 L 229 141 L 236 133" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />

              {/* Conveyor Belt Right */}
              <rect x="310" y="210" width="80" height="60" rx="4" fill="#1e293b" stroke="#334155" strokeWidth="2" />
              {/* Gear Wheels */}
              <circle cx="330" cy="240" r="10" fill="#475569" stroke="#64748b" strokeWidth="2" />
              <circle cx="370" cy="240" r="10" fill="#475569" stroke="#64748b" strokeWidth="2" />
              <line x1="330" y1="240" x2="370" y2="240" stroke="#000" strokeWidth="2" strokeDasharray="3,3" />
              <path d="M 315 220 H 385" stroke="#64748b" strokeWidth="4" />

              {/* Floating Data Analytics Overlays */}
              {/* Gauge */}
              <rect x="310" y="60" width="70" height="55" rx="8" fill="rgba(15, 23, 42, 0.6)" stroke="rgba(16, 98, 254, 0.3)" strokeWidth="1" />
              <path d="M 325 100 A 20 20 0 0 1 365 100" stroke="#475569" strokeWidth="4" strokeLinecap="round" fill="none" />
              <path d="M 325 100 A 20 20 0 0 1 355 83" stroke="#10b981" strokeWidth="4" strokeLinecap="round" fill="none" />
              <text x="345" y="110" fill="white" fontSize="9" textAnchor="middle" fontWeight="bold">92%</text>

              {/* Server Data Sparkline */}
              <rect x="110" y="90" width="85" height="45" rx="8" fill="rgba(15, 23, 42, 0.6)" stroke="rgba(16, 98, 254, 0.3)" strokeWidth="1" />
              <path d="M 120 120 L 130 110 L 140 125 L 150 100 L 160 115 L 170 95 L 180 110" stroke="#1062fe" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <text x="120" y="102" fill="#94a3b8" fontSize="8">TEMPE 74°C</text>

              {/* Signal Waves */}
              <path d="M 230 75 A 15 15 0 0 1 270 75" stroke="#1062fe" strokeWidth="2" strokeLinecap="round" strokeDasharray="2,2" fill="none" />
              <path d="M 220 65 A 25 25 0 0 1 280 65" stroke="#1062fe" strokeWidth="2" strokeLinecap="round" fill="none" />

            </svg>
          </div>
        </div>

        <div className="auth-left-footer">
          <span>FactoryPulse Node Controller • © {new Date().getFullYear()} Deepmind Robotics Co.</span>
        </div>
      </div>

      {/* Right Section: Login Card */}
      <div className="auth-right">
        <Card>
          <div className="auth-card-header">
            <h2 className="auth-card-title">Sign In</h2>
            <p className="auth-card-subtitle">Connect to FactoryPulse console node</p>
          </div>

          {errors.general && (
            <div style={{
              backgroundColor: 'var(--danger-light)',
              border: '1px solid var(--danger)',
              color: 'var(--danger)',
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '20px'
            }}>
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{errors.general}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <TextField 
              id="login-email"
              label="Email Address"
              placeholder="e.g. operator@pulse.com"
              icon={Mail}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => handleBlur('email')}
              error={errors.email}
              disabled={isLoading}
              required
            />

            <PasswordField 
              id="login-password"
              label="Password"
              placeholder="Enter your security credentials"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => handleBlur('password')}
              error={errors.password}
              disabled={isLoading}
              required
            />

            <div className="auth-options-row">
              <Checkbox 
                id="login-remember"
                label="Remember Me"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isLoading}
              />
              <span className="auth-link" onClick={() => triggerToast && triggerToast("Password Reset", "Please request details from facility sysadmin.", "info")}>
                Forgot Password?
              </span>
            </div>

            <PrimaryButton 
              loading={isLoading}
              disabled={isButtonDisabled || isLoading}
            >
              Sign In to Node
            </PrimaryButton>

            <Divider text="or" />

            <SecondaryButton 
              disabled={isLoading}
              onClick={handleGuestLogin}
            >
              Continue as Guest
            </SecondaryButton>
          </form>

          <div className="auth-card-footer">
            <span>Don't have an account? </span>
            <span className="auth-link" onClick={onNavigateToSignUp}>
              Create Account
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
