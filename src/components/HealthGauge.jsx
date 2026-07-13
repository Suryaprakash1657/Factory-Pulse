import React from 'react';

export default function HealthGauge({ score, size = 180 }) {
  const radius = 70;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  
  // Calculate dash offset based on score (0-100)
  const clampedScore = Math.max(0, Math.min(100, score));
  const dashOffset = circumference - (clampedScore / 100) * circumference;

  // Determine color theme based on score
  let strokeColor = 'var(--success)';
  if (clampedScore < 50) {
    strokeColor = 'var(--danger)';
  } else if (clampedScore < 80) {
    strokeColor = 'var(--warning)';
  }

  return (
    <div className="gauge-panel">
      <div className="gauge-container" style={{ width: size, height: size }}>
        <svg 
          width={size} 
          height={size} 
          viewBox={`0 0 ${size} ${size}`} 
          className="gauge-svg"
        >
          {/* Background circle track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className="gauge-bg"
            strokeWidth={strokeWidth}
          />
          {/* Colored progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className="gauge-fill"
            strokeWidth={strokeWidth}
            stroke={strokeColor}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="gauge-text-wrapper">
          <div className="gauge-value">{clampedScore}%</div>
          <div className="gauge-label">HEALTH INDEX</div>
        </div>
      </div>
    </div>
  );
}
