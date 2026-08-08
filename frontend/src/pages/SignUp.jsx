import React, { useState, useEffect } from 'react';
import { Mail, Lock, User, Building, Briefcase, Activity, CheckCircle } from 'lucide-react';
import { 
  Card, 
  TextField, 
  PasswordField, 
  Dropdown, 
  Checkbox, 
  PrimaryButton 
} from '../components/AuthComponents';
import Modal from '../components/Modal';
import './Auth.css';
import { register } from '../services/factoryService';

// Basic Validation Regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_REGEX = /[A-Z]/;
const NUMBER_REGEX = /[0-9]/;

export default function SignUp({ 
  onNavigateToLogin, 
  triggerToast 
}) {
  // Form State
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('Operator');
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Modal State
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  // Status State
  const [errors, setErrors] = useState({
    fullName: '',
    companyName: '',
    email: '',
    password: '',
    confirmPassword: '',
    terms: ''
  });
  const [touched, setTouched] = useState({
    fullName: false,
    companyName: false,
    email: false,
    password: false,
    confirmPassword: false
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Status State

  // Validate fields on state change
  useEffect(() => {
    const newErrors = {
      fullName: '',
      companyName: '',
      email: '',
      password: '',
      confirmPassword: '',
      terms: ''
    };

    if (touched.fullName) {
      if (!fullName.trim()) {
        newErrors.fullName = 'Full Name is required';
      }
    }

    if (touched.companyName) {
      if (!companyName.trim()) {
        newErrors.companyName = 'Company Name is required';
      }
    }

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
      } else if (password.length < 6) {
        newErrors.password = 'Password must be at least 6 characters';
      } else if (!UPPERCASE_REGEX.test(password)) {
        newErrors.password = 'Password must contain at least 1 uppercase letter';
      } else if (!NUMBER_REGEX.test(password)) {
        newErrors.password = 'Password must contain at least 1 number';
      }
    }

    if (touched.confirmPassword) {
      if (!confirmPassword) {
        newErrors.confirmPassword = 'Please confirm your password';
      } else if (password !== confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }
    }

    setErrors(newErrors);
  }, [fullName, companyName, email, password, confirmPassword, touched]);

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleCheckboxChange = (e) => {
    setAgreeTerms(e.target.checked);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Touch all fields to trigger validation
    setTouched({
      fullName: true,
      companyName: true,
      email: true,
      password: true,
      confirmPassword: true
    });

    // Run field validations
    const isEmailValid = EMAIL_REGEX.test(email);
    const isPasswordStrong = password.length >= 6 && UPPERCASE_REGEX.test(password) && NUMBER_REGEX.test(password);
    const isPasswordMatch = password === confirmPassword;

    if (!fullName.trim() || !companyName.trim() || !email.trim() || !isEmailValid || !isPasswordStrong || !isPasswordMatch || !agreeTerms) {
      if (!agreeTerms) {
        setErrors(prev => ({ ...prev, terms: 'You must agree to the terms and conditions' }));
      }
      return;
    }

    setIsLoading(true);

    try {
      // Register via backend API (note: backend doesn't store companyName in DB, but we pass it anyway)
      const data = await register(fullName, email, password, role);
      // Cache JWT token in localStorage
      localStorage.setItem('fp_token', data.token);

      // Save companyName in localStorage so settings and profile displays it correctly
      const cachedUser = { ...data.user, companyName };
      localStorage.setItem('fp_current_user', JSON.stringify(cachedUser));

      setIsLoading(false);
      setShowSuccess(true);

      if (triggerToast) {
        triggerToast("Account Created", "Operator account registered successfully.", "success");
      }

      // Redirect after 1.5s success visual
      setTimeout(() => {
        onNavigateToLogin();
      }, 1500);
    } catch (err) {
      setIsLoading(false);
      const errMsg = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Registration failed. Please try again.';
      setErrors(prev => ({ ...prev, email: errMsg }));
      if (triggerToast) {
        triggerToast("Registration Failed", errMsg, "danger");
      }
    }
  };

  const isFormValid = 
    fullName.trim() !== '' &&
    companyName.trim() !== '' &&
    email.trim() !== '' &&
    EMAIL_REGEX.test(email) &&
    password.length >= 6 &&
    UPPERCASE_REGEX.test(password) &&
    NUMBER_REGEX.test(password) &&
    password === confirmPassword &&
    agreeTerms &&
    errors.fullName === '' &&
    errors.companyName === '' &&
    errors.email === '' &&
    errors.password === '' &&
    errors.confirmPassword === '';

  const roleOptions = [
    { value: 'Admin', label: 'Admin' },
    { value: 'Maintenance Engineer', label: 'Maintenance Engineer' },
    { value: 'Quality Inspector', label: 'Quality Inspector' },
    { value: 'Operator', label: 'Operator' }
  ];

  return (
    <div className="auth-container">
      {showSuccess && (
        <div className="auth-success-overlay">
          <div className="auth-success-circle">
            <CheckCircle size={44} strokeWidth={2.5} />
          </div>
          <h2 className="auth-success-title">Account Created</h2>
          <p className="auth-success-subtitle">Redirecting to node login console...</p>
        </div>
      )}

      {/* Left Section: Branding */}
      <div className="auth-left">
        <div className="auth-left-header">
          <div className="auth-logo-icon">
            <Activity size={24} strokeWidth={2.5} />
          </div>
          <span className="auth-logo-text">FactoryPulse</span>
        </div>

        <div className="auth-left-content">
          <h1 className="auth-welcome-title">Production Quality & Predictive Diagnostics</h1>
          <p className="auth-welcome-desc">
            Register your local plant controller operator profile to connect telemetry data streams.
          </p>
          
          <div className="auth-illustration-container">
            {/* Inline SVG representing factory monitoring status */}
            <svg 
              viewBox="0 0 500 350" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              className="auth-illustration-svg"
            >
              <defs>
                <pattern id="grid-signup" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(16, 98, 254, 0.04)" strokeWidth="1" />
                </pattern>
                <linearGradient id="grad-blue" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1062fe" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#0042b3" stopOpacity="0.8" />
                </linearGradient>
                <linearGradient id="glow-signup" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1062fe" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                </linearGradient>
              </defs>
              
              <rect width="500" height="350" fill="url(#grid-signup)" />
              <circle cx="250" cy="175" r="120" stroke="url(#glow-signup)" strokeWidth="6" fill="none" />
              
              {/* Server Rack Box */}
              <rect x="150" y="80" width="200" height="190" rx="8" fill="#1e293b" stroke="#334155" strokeWidth="2" />
              
              {/* Server Shelf 1 */}
              <rect x="165" y="100" width="170" height="36" rx="4" fill="#0f172a" stroke="#1e293b" />
              <circle cx="180" cy="118" r="4" fill="#10b981" />
              <line x1="195" y1="118" x2="260" y2="118" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
              <line x1="195" y1="118" x2="235" y2="118" stroke="#1062fe" strokeWidth="4" strokeLinecap="round" />
              <circle cx="285" cy="118" r="3" fill="#64748b" />
              <circle cx="295" cy="118" r="3" fill="#64748b" />
              <circle cx="305" cy="118" r="3" fill="#64748b" />
              <rect x="315" y="112" width="12" height="12" rx="2" fill="#10b981" fillOpacity="0.2" stroke="#10b981" />

              {/* Server Shelf 2 */}
              <rect x="165" y="150" width="170" height="36" rx="4" fill="#0f172a" stroke="#1e293b" />
              <circle cx="180" cy="168" r="4" fill="#10b981" />
              <line x1="195" y1="168" x2="260" y2="168" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
              <line x1="195" y1="168" x2="250" y2="168" stroke="#1062fe" strokeWidth="4" strokeLinecap="round" />
              <circle cx="285" cy="168" r="3" fill="#64748b" />
              <circle cx="295" cy="168" r="3" fill="#64748b" />
              <circle cx="305" cy="168" r="3" fill="#64748b" />
              <rect x="315" y="162" width="12" height="12" rx="2" fill="#10b981" fillOpacity="0.2" stroke="#10b981" />

              {/* Server Shelf 3 */}
              <rect x="165" y="200" width="170" height="36" rx="4" fill="#0f172a" stroke="#1e293b" />
              <circle cx="180" cy="218" r="4" fill="#f59e0b" />
              <line x1="195" y1="218" x2="260" y2="218" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
              <line x1="195" y1="218" x2="220" y2="218" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
              <circle cx="285" cy="218" r="3" fill="#64748b" />
              <circle cx="295" cy="218" r="3" fill="#64748b" />
              <circle cx="305" cy="218" r="3" fill="#64748b" />
              <rect x="315" y="212" width="12" height="12" rx="2" fill="#f59e0b" fillOpacity="0.2" stroke="#f59e0b" />

              {/* Connected Lines to outer nodes */}
              <path d="M 150 175 H 90" stroke="#1062fe" strokeWidth="2" strokeDasharray="3,3" />
              <circle cx="80" cy="175" r="8" fill="#1062fe" />
              <circle cx="80" cy="175" r="3" fill="white" />
              <text x="80" y="160" fill="#94a3b8" fontSize="8" textAnchor="middle">Sensor A</text>

              <path d="M 350 175 H 410" stroke="#10b981" strokeWidth="2" strokeDasharray="3,3" />
              <circle cx="420" cy="175" r="8" fill="#10b981" />
              <circle cx="420" cy="175" r="3" fill="white" />
              <text x="420" y="160" fill="#94a3b8" fontSize="8" textAnchor="middle">Sensor B</text>

            </svg>
          </div>
        </div>

        <div className="auth-left-footer">
          <span>FactoryPulse Node Controller • © {new Date().getFullYear()} Deepmind Robotics Co.</span>
        </div>
      </div>

      {/* Right Section: Form Card */}
      <div className="auth-right">
        <Card>
          <div className="auth-card-header">
            <h2 className="auth-card-title">Register Node</h2>
            <p className="auth-card-subtitle">Create operator user credentials</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <TextField 
              id="signup-name"
              label="Full Name"
              placeholder="e.g. John Doe"
              icon={User}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              onBlur={() => handleBlur('fullName')}
              error={errors.fullName}
              disabled={isLoading}
              required
            />

            <TextField 
              id="signup-company"
              label="Company Name"
              placeholder="e.g. Tesla Wing B"
              icon={Building}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              onBlur={() => handleBlur('companyName')}
              error={errors.companyName}
              disabled={isLoading}
              required
            />

            <TextField 
              id="signup-email"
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

            <Dropdown 
              id="signup-role"
              label="Operator Title / Role"
              icon={Briefcase}
              options={roleOptions}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={isLoading}
            />

            <PasswordField 
              id="signup-password"
              label="Password"
              placeholder="Min 6 chars, 1 uppercase, 1 number"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => handleBlur('password')}
              error={errors.password}
              disabled={isLoading}
              required
            />

            <PasswordField 
              id="signup-confirm-password"
              label="Confirm Password"
              placeholder="Re-enter security credentials"
              icon={Lock}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              onBlur={() => handleBlur('confirmPassword')}
              error={errors.confirmPassword}
              disabled={isLoading}
              required
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
              <Checkbox 
                id="signup-agree"
                label={
                  <>
                    I agree to the{' '}
                    <span 
                      className="auth-link" 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsTermsOpen(true);
                      }}
                    >
                      Terms and Conditions
                    </span>
                  </>
                }
                checked={agreeTerms}
                onChange={handleCheckboxChange}
                disabled={isLoading}
              />
              {errors.terms && <span className="auth-error-msg">{errors.terms}</span>}
            </div>

            <PrimaryButton 
              loading={isLoading}
              disabled={!isFormValid || isLoading}
            >
              Register Operator Card
            </PrimaryButton>
          </form>

          <div className="auth-card-footer">
            <span>Already have an account? </span>
            <span className="auth-link" onClick={onNavigateToLogin}>
              Sign In
            </span>
          </div>
        </Card>
      </div>

      {/* Terms and Conditions Modal Dialog */}
      <Modal 
        isOpen={isTermsOpen} 
        onClose={() => setIsTermsOpen(false)}
        title="FactoryPulse Terms & Conditions"
      >
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6', maxHeight: '350px', overflowY: 'auto', paddingRight: '8px' }}>
          <p style={{ marginBottom: '12px' }}>
            Welcome to FactoryPulse. By checking the terms checkbox, you agree to comply with and be bound by the following conditions regarding telemetry logs, node configurations, and security protocols.
          </p>
          <h4 style={{ color: 'var(--text-primary)', margin: '14px 0 6px 0', fontSize: '0.9rem', fontWeight: 600 }}>1. Data Storage & IoT Logging</h4>
          <p style={{ marginBottom: '12px' }}>
            FactoryPulse operates as an IoT dashboard visualizing simulated and actual physical telemetry streams. User accounts and changes to settings are stored in local browser state and session databases.
          </p>
          <h4 style={{ color: 'var(--text-primary)', margin: '14px 0 6px 0', fontSize: '0.9rem', fontWeight: 600 }}>2. Security Audits</h4>
          <p style={{ marginBottom: '12px' }}>
            All operations, assets registered, and maintenance activities logged through this panel are stored for verification and quality checking purposes. Operators are responsible for credentials security.
          </p>
          <h4 style={{ color: 'var(--text-primary)', margin: '14px 0 6px 0', fontSize: '0.9rem', fontWeight: 600 }}>3. Disclaimer</h4>
          <p>
            FactoryPulse is optimized for local telemetry auditing. Always verify physical machinery overrides before applying digital maintenance resets to operational hardware.
          </p>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
          <button 
            type="button"
            className="auth-btn-primary"
            style={{ width: 'auto', minHeight: 'unset', padding: '8px 24px', fontSize: '0.85rem' }}
            onClick={() => {
              setAgreeTerms(true);
              setIsTermsOpen(false);
              setErrors(prev => ({ ...prev, terms: '' }));
            }}
          >
            Agree & Accept
          </button>
        </div>
      </Modal>
    </div>
  );
}
