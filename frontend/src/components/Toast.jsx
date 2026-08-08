import React, { useEffect, useState } from 'react';
import { 
  Info, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  X 
} from 'lucide-react';

export default function ToastContainer({ toasts, removeToast, deleteToast }) {
  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <ToastItem 
          key={toast.id} 
          toast={toast} 
          onClose={() => removeToast(toast.id)} 
          onDelete={() => deleteToast(toast.id)}
        />
      ))}
    </div>
  );
}

function ToastItem({ toast, onClose, onDelete }) {
  const { title, desc, type = 'info', duration = 3000, isExiting } = toast;
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isPaused, setIsPaused] = useState(false);

  // 1. Auto-dismiss countdown
  useEffect(() => {
    if (isExiting) return;

    if (timeLeft <= 0) {
      onClose();
      return;
    }

    if (isPaused) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 100));
    }, 100);

    return () => clearInterval(timer);
  }, [timeLeft, isPaused, isExiting, onClose]);

  // 2. Handle exit animation delay before deletion from DOM
  useEffect(() => {
    if (isExiting) {
      const cleanupTimer = setTimeout(() => {
        onDelete();
      }, 300); // Matches the CSS exit animation transition duration
      return () => clearTimeout(cleanupTimer);
    }
  }, [isExiting, onDelete]);

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle size={18} style={{ color: 'var(--success)' }} />;
      case 'warning':
        return <AlertTriangle size={18} style={{ color: 'var(--warning)' }} />;
      case 'danger':
        return <XCircle size={18} style={{ color: 'var(--danger)' }} />;
      case 'info':
      default:
        return <Info size={18} style={{ color: 'var(--primary)' }} />;
    }
  };

  return (
    <div 
      className={`toast ${type} ${isExiting ? 'exiting' : ''}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flexGrow: 1 }}>
        {getIcon()}
        <div className="toast-content">
          <div className="toast-title">{title}</div>
          {desc && <div className="toast-desc">{desc}</div>}
        </div>
      </div>
      <button className="toast-close-btn" onClick={onClose}>
        <X size={14} />
      </button>
    </div>
  );
}
