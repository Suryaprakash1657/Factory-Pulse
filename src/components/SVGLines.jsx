import React, { useState } from 'react';

// --- Line Chart for Temperature Trend ---
export function TemperatureTrendChart({ data, title = "Temperature Trend (°C)" }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  
  const width = 500;
  const height = 200;
  const paddingLeft = 45;
  const paddingRight = 15;
  const paddingTop = 20;
  const paddingBottom = 30;

  // Render mock hours if no data provided
  const points = data && data.length > 0 ? data : [
    { label: "08:00", value: 68 },
    { label: "10:00", value: 72 },
    { label: "12:00", value: 85 },
    { label: "14:00", value: 74 },
    { label: "16:00", value: 89 },
    { label: "18:00", value: 92 },
    { label: "20:00", value: 112 },
    { label: "22:00", value: 105 }
  ];

  const values = points.map(p => p.value);
  const maxVal = Math.max(...values, 120);
  const minVal = Math.min(...values, 30);
  const valRange = maxVal - minVal || 1;

  const getCoordinates = (index, value) => {
    const x = paddingLeft + (index / (points.length - 1)) * (width - paddingLeft - paddingRight);
    const y = height - paddingBottom - ((value - minVal) / valRange) * (height - paddingBottom - paddingTop);
    return { x, y };
  };

  // Generate Path Data
  let pathD = "";
  let areaD = "";
  
  if (points.length > 0) {
    const start = getCoordinates(0, points[0].value);
    pathD = `M ${start.x} ${start.y}`;
    areaD = `M ${start.x} ${height - paddingBottom} L ${start.x} ${start.y}`;
    
    for (let i = 1; i < points.length; i++) {
      const coord = getCoordinates(i, points[i].value);
      pathD += ` L ${coord.x} ${coord.y}`;
      areaD += ` L ${coord.x} ${coord.y}`;
    }
    
    const endCoord = getCoordinates(points.length - 1, points[points.length - 1].value);
    areaD += ` L ${endCoord.x} ${height - paddingBottom} Z`;
  }

  // Y-axis grid ticks
  const yTicks = 4;
  const yTickVals = Array.from({ length: yTicks }, (_, i) => minVal + (valRange / (yTicks - 1)) * i);

  return (
    <div className="chart-container-svg">
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.00" />
          </linearGradient>
        </defs>

        {/* Gridlines */}
        {yTickVals.map((val, idx) => {
          const y = height - paddingBottom - (idx / (yTicks - 1)) * (height - paddingBottom - paddingTop);
          return (
            <g key={idx}>
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={width - paddingRight} 
                y2={y} 
                className="chart-grid-line" 
              />
              <text 
                x={paddingLeft - 10} 
                y={y + 4} 
                textAnchor="end" 
                className="chart-axis-text"
              >
                {Math.round(val)}
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        <path d={areaD} fill="url(#tempGrad)" />

        {/* Chart Line shadow & line */}
        <path d={pathD} className="chart-line-shadow" stroke="var(--primary)" />
        <path d={pathD} className="chart-line" stroke="var(--primary)" />

        {/* Dots and interactive zones */}
        {points.map((pt, idx) => {
          const { x, y } = getCoordinates(idx, pt.value);
          return (
            <g key={idx}>
              <circle 
                cx={x} 
                cy={y} 
                r={hoveredIndex === idx ? 6 : 4} 
                fill={hoveredIndex === idx ? "var(--primary)" : "var(--bg-card)"} 
                stroke="var(--primary)" 
                strokeWidth={2}
                style={{ cursor: 'pointer', transition: 'all 0.1s ease' }}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
              {/* Invisible interactive zone */}
              <circle
                cx={x}
                cy={y}
                r={15}
                fill="transparent"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                style={{ cursor: 'pointer' }}
              />
              {/* X axis labels */}
              <text
                x={x}
                y={height - 10}
                textAnchor="middle"
                className="chart-axis-text"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
      {/* Dynamic HTML Tooltip */}
      {hoveredIndex !== null && points[hoveredIndex] && (
        <div 
          className="chart-tooltip"
          style={{ 
            left: `${((getCoordinates(hoveredIndex, points[hoveredIndex].value).x) / width) * 100}%`,
            top: `${((getCoordinates(hoveredIndex, points[hoveredIndex].value).y) / height) * 100}%`
          }}
        >
          {points[hoveredIndex].label}: {points[hoveredIndex].value}°C
        </div>
      )}
    </div>
  );
}

// --- Bar Chart for Daily Defects ---
export function DefectsTrendChart({ data, title = "Defects Trend" }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const width = 500;
  const height = 200;
  const paddingLeft = 40;
  const paddingRight = 15;
  const paddingTop = 20;
  const paddingBottom = 30;

  const points = data && data.length > 0 ? data : [
    { label: "Mon", value: 3 },
    { label: "Tue", value: 5 },
    { label: "Wed", value: 2 },
    { label: "Thu", value: 8 },
    { label: "Fri", value: 4 },
    { label: "Sat", value: 1 },
    { label: "Sun", value: 0 }
  ];

  const values = points.map(p => p.value);
  const maxVal = Math.max(...values, 10);
  const minVal = 0;
  const valRange = maxVal - minVal;

  const barWidth = Math.max(12, ((width - paddingLeft - paddingRight) / points.length) * 0.4);
  const barSpacing = ((width - paddingLeft - paddingRight) / points.length);

  const getBarHeight = (value) => {
    return ((value - minVal) / valRange) * (height - paddingBottom - paddingTop);
  };

  const yTicks = 4;
  const yTickVals = Array.from({ length: yTicks }, (_, i) => minVal + (valRange / (yTicks - 1)) * i);

  return (
    <div className="chart-container-svg">
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        {/* Y Gridlines */}
        {yTickVals.map((val, idx) => {
          const y = height - paddingBottom - (idx / (yTicks - 1)) * (height - paddingBottom - paddingTop);
          return (
            <g key={idx}>
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={width - paddingRight} 
                y2={y} 
                className="chart-grid-line" 
              />
              <text 
                x={paddingLeft - 10} 
                y={y + 4} 
                textAnchor="end" 
                className="chart-axis-text"
              >
                {Math.round(val)}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {points.map((pt, idx) => {
          const barHeight = getBarHeight(pt.value);
          const x = paddingLeft + (idx * barSpacing) + (barSpacing - barWidth) / 2;
          const y = height - paddingBottom - barHeight;

          return (
            <g key={idx}>
              {/* Rounded rectangular bars */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(1, barHeight)}
                className="chart-bar"
                fill={hoveredIndex === idx ? "var(--primary)" : "var(--warning)"}
                style={{ cursor: 'pointer', transition: 'fill 0.2s ease' }}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
              {/* X axis labels */}
              <text
                x={x + barWidth / 2}
                y={height - 10}
                textAnchor="middle"
                className="chart-axis-text"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
      {hoveredIndex !== null && points[hoveredIndex] && (
        <div 
          className="chart-tooltip"
          style={{ 
            left: `${((paddingLeft + (hoveredIndex * barSpacing) + barSpacing/2) / width) * 100}%`,
            top: `${((height - paddingBottom - getBarHeight(points[hoveredIndex].value)) / height) * 100}%`
          }}
        >
          {points[hoveredIndex].label}: {points[hoveredIndex].value} Defects
        </div>
      )}
    </div>
  );
}

// --- Donut Chart for Machine Health Distribution ---
export function HealthDistributionChart({ machines }) {
  const healthyCount = machines.filter(m => m.status === 'Healthy').length;
  const warningCount = machines.filter(m => m.status === 'Warning').length;
  const criticalCount = machines.filter(m => m.status === 'Critical').length;
  const total = healthyCount + warningCount + criticalCount || 1;

  // Percentages
  const pHealthy = (healthyCount / total) * 100;
  const pWarning = (warningCount / total) * 100;
  const pCritical = (criticalCount / total) * 100;

  // Circumference for stroke dash
  const radius = 50;
  const circ = 2 * Math.PI * radius; // ~314.15

  // Dash offsets
  const healthyDash = (pHealthy / 100) * circ;
  const warningDash = (pWarning / 100) * circ;
  const criticalDash = (pCritical / 100) * circ;

  const strokeWidth = 14;
  const center = 75;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '24px', justifyContent: 'center', padding: '16px' }}>
      <div style={{ position: 'relative', width: 150, height: 150 }}>
        <svg width={150} height={150} viewBox="0 0 150 150" style={{ transform: 'rotate(-90deg)' }}>
          {/* Segment 1: Healthy */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--success)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${healthyDash} ${circ}`}
            strokeDashoffset={0}
          />
          {/* Segment 2: Warning */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--warning)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${warningDash} ${circ}`}
            strokeDashoffset={-healthyDash}
          />
          {/* Segment 3: Critical */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--danger)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${criticalDash} ${circ}`}
            strokeDashoffset={-(healthyDash + warningDash)}
          />
        </svg>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
            {Math.round((healthyCount / total) * 100)}%
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontWeight: 600 }}>HEALTHY</div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="dot healthy"></span>
          <strong>Healthy:</strong> {healthyCount} ({Math.round(pHealthy)}%)
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="dot warning"></span>
          <strong>Warning:</strong> {warningCount} ({Math.round(pWarning)}%)
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="dot critical"></span>
          <strong>Critical:</strong> {criticalCount} ({Math.round(pCritical)}%)
        </div>
      </div>
    </div>
  );
}

// --- Horizontal Bar Chart for Failure Categories ---
export function FailureCategoriesChart({ defects }) {
  // Count how many of each defect type
  const counts = {};
  defects.forEach(d => {
    counts[d.type] = (counts[d.type] || 0) + d.quantity;
  });

  const defaultTypes = [
    { label: "Surface Roughness", value: counts["Surface Roughness"] || 0, color: "var(--primary)" },
    { label: "Dimensional Warping", value: counts["Dimensional Warping"] || 12, color: "var(--danger)" },
    { label: "Flash Defect", value: counts["Flash Defect"] || 8, color: "var(--warning)" },
    { label: "Surface Microcrack", value: counts["Surface Microcrack"] || 3, color: "var(--warning)" },
    { label: "Other", value: counts["Other"] || 1, color: "var(--text-muted)" }
  ];

  const maxVal = Math.max(...defaultTypes.map(d => d.value), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '8px 0' }}>
      {defaultTypes.map((item, idx) => {
        const percentWidth = (item.value / maxVal) * 100;
        return (
          <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 500 }}>
              <span style={{ color: 'var(--text-primary)' }}>{item.label}</span>
              <span style={{ color: 'var(--text-secondary)' }}>{item.value} units rejected</span>
            </div>
            <div style={{ height: '8px', width: '100%', backgroundColor: 'var(--bg-app)', borderRadius: '4px', overflow: 'hidden' }}>
              <div 
                style={{ 
                  height: '100%', 
                  width: `${percentWidth}%`, 
                  backgroundColor: item.color, 
                  borderRadius: '4px',
                  transition: 'width 0.6s ease' 
                }} 
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
