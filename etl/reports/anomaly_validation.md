# Anomaly Detection Validation and Tuning Report

This report presents the validation and tuning review of the FactoryPulse anomaly detection results, comparing the initial over-sensitive run with the tuned, scientifically defensible analytical pipeline on the Microsoft Azure Predictive Maintenance dataset.

## 1. Fleet-wide Anomaly Statistics

*   **Total Telemetry Observations (Cleaned):** 876,100
*   **Total Telemetry Observations (Raw Read):** 884,166
*   **Unique Anomalous Observations (Hours):** 124,324 (reduced from 549,725)
*   **Fleet Anomaly Rate:** 14.19% (reduced from 62.75%)
*   **Number of Affected Machines:** 100 / 100

### Anomaly Count by Detection Method
*   **Sensor Spike Detection:** 72,974 events
*   **Z-Score Outlier Detection:** 54,442 events
*   **IQR Outlier Detection:** 42,765 events
*   **Rolling Window Deviation:** 27,757 events
*   **Engineering Operating Violations (Safe Zones):** 8,887 events

### Anomaly Count by Sensor
*   **Pressure:** 36,056
*   **Vibration:** 33,829
*   **Rotation (Rotate):** 31,482
*   **Voltage (Volt):** 30,328

### Severity Distribution
*   **Warning Severity:** 114,938 events
*   **Critical Severity:** 16,757 events

---

## 2. Detection Method Overlaps

To ensure we distinguish unique telemetry observations from overlapping detection triggers, the count of methods triggered simultaneously per anomalous observation is detailed below:

| Number of Triggered Methods | Count of Events | Percentage Share |
| :--- | :--- | :--- |
| **1 Method** | 83,979 | 63.8% |
| **2 Methods** | 26,451 | 20.1% |
| **3 Methods** | 16,009 | 12.2% |
| **4 Methods** | 4,363 | 3.3% |
| **5 Methods** | 893 | 0.7% |

### Specific Inter-method Overlap Matrix
*   **Z-Score & IQR:** 42,369 (high overlap due to global statistical distribution modeling)
*   **Z-Score & Rolling Window:** 14,159
*   **Z-Score & Engineering Limits:** 8,887 (all engineering violations are statistical outliers)
*   **Z-Score & Sensor Spike:** 8,117
*   **IQR & Rolling Window:** 11,653
*   **IQR & Engineering Limits:** 8,887
*   **IQR & Sensor Spike:** 6,499
*   **Rolling Window & Sensor Spike:** 5,806
*   **Rolling Window & Engineering Limits:** 1,985
*   **Sensor Spike & Engineering Limits:** 1,224

---

## 3. Fleet Risk and Root Cause Diagnosis

### Fleet Risk Distribution
*   **Critical Risk Assets:** 0 (0.0% of fleet)
*   **High Risk Assets:** 80 (80.0% of fleet)
*   **Medium Risk Assets:** 18 (18.0% of fleet)
*   **Low Risk Assets:** 2 (2.0% of fleet)

### Risk Score Calibration against Actual Failures
The calculated machine risk score demonstrated a strong positive Pearson correlation (r = 0.752) with historical failure count. Machines assigned higher risk scores generally exhibited more historical failures, and failure counts showed a consistent progression across risk levels. These findings provide empirical evidence that the tuned heuristic risk scoring is meaningfully aligned with the observed machinery failure history:
- **Low Risk Assets:** Average failure count = 0 (min 0, max 0)
- **Medium Risk Assets:** Average failure count = 3.33 (min 2, max 4)
- **High Risk Assets:** Average failure count = 8.76 (min 4, max 19)

### Primary Root Cause Threat Breakdown
*   **Hydraulic Issue:** 64 machines (linked to pressure anomalies)
*   **Bearing Wear:** 25 machines (linked to vibration anomalies)
*   **Motor Misalignment:** 11 machines (linked to rotation + vibration anomalies)

---

## 4. Comparison Before / After Tuning

| Metric | Before Tuning | After Tuning |
| :--- | :--- | :--- |
| **Total Anomalies** | 765,733 | 131,695 |
| **Unique Anomalies (Hours)** | 549,725 | 124,324 |
| **Anomaly Rate** | 62.75% | 14.19% |
| **Critical Machines** | 98 | 0 |
| **High-Risk Machines** | 2 | 80 |
| **Medium-Risk Machines** | 0 | 18 |
| **Low-Risk Machines** | 0 | 2 |
| **Average Failure Probability** | 54.7% | 34.5% |
| **Most Common Anomaly** | Volt | Pressure |
| **Most Common Root Cause** | Bearing Wear | Hydraulic Issue |

---

## 5. False-Positive Analysis and Tuning Recommendations

### False-Positive Sources
1.  **Over-sensitive Spike Detection:** The initial warning spike threshold of 15% for voltage and 20-25% for other sensors sat too close to normal telemetry variation (voltage's median percentage change is 8.36%). This caused ordinary hour-to-hour fluctuation to be flagged as a critical spike, accounting for ~86% of all anomalies.
2.  **Unrealistic Engineering Limits:** The bounds defined initially (e.g. volt `[140.0, 200.0]`) cut off normal 3-sigma tails of the dataset, flagging over 5.5% of standard telemetry as engineering range violations.
3.  **Lack of Noise Floors / Division Safety:** In periods of extremely stable operation, rolling standard deviation was near-zero, magnifying tiny sensor changes into inflated rolling anomalies.
4.  **Critical Risk Bloat:** Setting a hard rule that any asset with a failure count > 0 over the entire year is "Critical" forced 98/100 machines into the Critical category, obscuring active priority differentiation.
5.  **Root Cause Sorting Bias:** Confidence scores for different root causes easily clipped to `100.0%` in sorting, defaulting to the first appended diagnosis (Bearing Wear) for all 100 machines.

### Applied Modifications
*   **Added Noise Floors:** Enforced `MIN_POPULATION_STD = 2.0`, `MIN_IQR = 2.0`, and `MIN_ROLLING_STD = 2.0` (with sensor-specific thresholds) to stabilize statistical checks.
*   **Broadened Safe Zones:** Shifted limits to fit dataset-specific 3-sigma thresholds (e.g., VOLT `[120.0, 220.0]`, ROTATE `[250.0, 650.0]`).
*   **Increased Spike Thresholds:** Warning spike levels were moved to ~99th percentile bounds (30% to 45%) and critical spike levels to ~99.9th percentile bounds (50% to 65%).
*   **Unified Risk Scoring:** Eliminated hard historical-failure overrides in risk level categories. Let the weighted `risk_score` drive risk priorities.
*   **Unclipped Cause Sorting:** Sorted root causes using raw, unclipped confidence scores before formatting to prevent tie-break biases.
