import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Card Component: Styled container card for auth forms
 */
export function Card({ children, className = '' }) {
  return (
    <div className={`auth-card ${className}`}>
      {children}
    </div>
  );
}

/**
 * TextField Component: Styled form input field
 */
export function TextField({ 
  label, 
  error, 
  icon: IconComponent, 
  type = 'text', 
  id, 
  ...props 
}) {
  return (
    <div className="auth-input-group">
      {label && <label htmlFor={id} className="auth-label">{label}</label>}
      <div className={`auth-input-wrapper ${error ? 'has-error' : ''}`}>
        {IconComponent && (
          <div className="auth-input-icon">
            <IconComponent size={18} />
          </div>
        )}
        <input 
          id={id}
          type={type} 
          className={`auth-input ${IconComponent ? 'with-icon' : ''}`}
          {...props} 
        />
      </div>
      {error && <span className="auth-error-msg">{error}</span>}
    </div>
  );
}

/**
 * PasswordField Component: Styled password input with toggleable visibility
 */
export function PasswordField({ 
  label, 
  error, 
  icon: IconComponent, 
  id, 
  ...props 
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="auth-input-group">
      {label && <label htmlFor={id} className="auth-label">{label}</label>}
      <div className={`auth-input-wrapper ${error ? 'has-error' : ''}`}>
        {IconComponent && (
          <div className="auth-input-icon">
            <IconComponent size={18} />
          </div>
        )}
        <input 
          id={id}
          type={showPassword ? 'text' : 'password'} 
          className={`auth-input ${IconComponent ? 'with-icon' : ''} with-toggle`}
          {...props} 
        />
        <button
          type="button"
          className="auth-password-toggle"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? "Hide password" : "Show password"}
          tabIndex="-1"
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && <span className="auth-error-msg">{error}</span>}
    </div>
  );
}

/**
 * Dropdown Component: Styled select element
 */
export function Dropdown({ 
  label, 
  error, 
  icon: IconComponent, 
  options = [], 
  id, 
  ...props 
}) {
  return (
    <div className="auth-input-group">
      {label && <label htmlFor={id} className="auth-label">{label}</label>}
      <div className={`auth-input-wrapper ${error ? 'has-error' : ''}`}>
        {IconComponent && (
          <div className="auth-input-icon">
            <IconComponent size={18} />
          </div>
        )}
        <select 
          id={id}
          className={`auth-select ${IconComponent ? 'with-icon' : ''}`}
          {...props}
        >
          {options.map((option) => {
            const isObject = typeof option === 'object' && option !== null;
            const val = isObject ? option.value : option;
            const lbl = isObject ? option.label : option;
            return (
              <option key={val} value={val}>
                {lbl}
              </option>
            );
          })}
        </select>
      </div>
      {error && <span className="auth-error-msg">{error}</span>}
    </div>
  );
}

/**
 * Checkbox Component: Custom styled checkbox input
 */
export function Checkbox({ 
  label, 
  id, 
  ...props 
}) {
  return (
    <label className="auth-checkbox-label" htmlFor={id}>
      <div className="auth-checkbox-wrapper">
        <input 
          id={id}
          type="checkbox" 
          className="auth-checkbox-input"
          {...props} 
        />
        <span className="auth-checkbox-custom" />
      </div>
      {label && <span className="auth-checkbox-text">{label}</span>}
    </label>
  );
}

/**
 * PrimaryButton Component: Main blue button with loading indicator
 */
export function PrimaryButton({ 
  children, 
  loading, 
  disabled, 
  ...props 
}) {
  return (
    <button
      type="submit"
      className="auth-btn-primary"
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="auth-spinner" />
      ) : children}
    </button>
  );
}

/**
 * SecondaryButton Component: Outlined or guest action button
 */
export function SecondaryButton({ 
  children, 
  disabled, 
  ...props 
}) {
  return (
    <button
      type="button"
      className="auth-btn-secondary"
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Divider Component: Splitter line with label (e.g. "or")
 */
export function Divider({ text }) {
  return (
    <div className="auth-divider">
      <span className="auth-divider-line" />
      {text && <span className="auth-divider-text">{text}</span>}
      <span className="auth-divider-line" />
    </div>
  );
}
