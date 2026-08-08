# etl/config/anomaly_config.py

# 1. Statistical Anomaly Detection Thresholds
Z_SCORE_WARNING = 2.5
Z_SCORE_CRITICAL = 3.5

IQR_WARNING_MULT = 2.0
IQR_CRITICAL_MULT = 4.0

ROLLING_WARNING_DEV = 2.5
ROLLING_CRITICAL_DEV = 3.5

# Division safety noise floors (prevents zero/near-zero std dev or IQR inflation)
MIN_POPULATION_STD = {
    'volt': 2.0,
    'rotate': 5.0,
    'pressure': 1.5,
    'vibration': 0.5
}

MIN_IQR = {
    'volt': 2.0,
    'rotate': 5.0,
    'pressure': 1.5,
    'vibration': 0.5
}

MIN_ROLLING_STD = {
    'volt': 2.0,
    'rotate': 5.0,
    'pressure': 1.5,
    'vibration': 0.5
}

# 2. Engineering Operating Range Limits (Safe Zones)
# Values outside these limits will trigger engineering violation flags
# Adjusted to realistic ~3-sigma boundaries for the dataset to minimize false positives
VOLT_MIN = 120.0
VOLT_MAX = 220.0

ROTATE_MIN = 250.0
ROTATE_MAX = 650.0

PRESSURE_MIN = 65.0
PRESSURE_MAX = 135.0

VIBRATION_MIN = 20.0
VIBRATION_MAX = 60.0

# Excessive maintenance events threshold (population-based historical limit)
MAX_MAINTENANCE_EVENTS = 35

# 3. Sensor Spike Detection (Consecutive Percentage Change Thresholds)
# Adjusted to align with realistic consecutive jumps in telemetry
SPIKE_THRESHOLDS = {
    'volt': {
        'warning': 30.0,
        'critical': 50.0
    },
    'rotate': {
        'warning': 40.0,
        'critical': 60.0
    },
    'pressure': {
        'warning': 35.0,
        'critical': 55.0
    },
    'vibration': {
        'warning': 45.0,
        'critical': 65.0
    }
}

# 4. Machine Risk Classification Weights
# Sum of weights should ideally be 1.0 (though logic will normalize if needed)
RISK_WEIGHTS = {
    'health_index_penalty': 0.30,  # Penalty for low health index
    'kpi_risk_score': 0.25,        # Baseline risk score from KPI engine
    'stat_anomalies_count': 0.15,  # Statistical anomaly count penalty
    'eng_violations_count': 0.15,  # Engineering threshold violation penalty
    'recent_failures_count': 0.15  # Failure count penalty
}

# 5. Failure Probability Scoring Weights (Engineering Heuristic)
FAILURE_PROBABILITY_WEIGHTS = {
    'health_score': 0.30,        # 100 - Health Index
    'risk_score': 0.25,          # KPI Risk Score
    'failures': 0.20,            # Failure history penalty
    'errors': 0.10,              # Error history penalty
    'maintenance': 0.05,         # Maintenance history penalty
    'vibration_trend': 0.05,     # Sensor drift vibration slope penalty
    'pressure_trend': 0.05       # Sensor drift pressure slope penalty
}

# 6. Maintenance Prediction Windows
# Mapping of probability ranges to maintenance recommendation windows
PREDICTION_WINDOWS = [
    {'min_prob': 80.0, 'window': 'Immediate Inspection', 'recommendation': 'Shut down machine immediately for inspection'},
    {'min_prob': 60.0, 'window': 'Next 7 Days', 'recommendation': 'Schedule maintenance within next 7 days'},
    {'min_prob': 30.0, 'window': 'Next 14 Days', 'recommendation': 'Inspect asset during next scheduled downtime'},
    {'min_prob': 0.0, 'window': 'Next 30 Days', 'recommendation': 'Continue routine daily monitoring and inspection'}
]
