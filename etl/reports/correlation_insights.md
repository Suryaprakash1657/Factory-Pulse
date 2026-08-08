# FactoryPulse Predictive Maintenance: Correlation & Relationship Insights

This report provides an automated analysis of key relationships between telemetry, machines metadata, errors, maintenance, and failure events.

## 1. Correlation Analysis Summary
### Telemetry Sensor Correlation (Pearson vs Spearman)
Comparing linear (Pearson) and monotonic (Spearman) relationships between voltage, rotation, pressure, and vibration:

| Sensor Pair | Pearson r | Strength (Pearson) | Spearman ρ | Strength (Spearman) |
|---|---|---|---|---|
| Volt & Rotate | -0.0015 | Very Weak | -0.0013 | Very Weak |
| Volt & Pressure | 0.0017 | Very Weak | 0.0021 | Very Weak |
| Volt & Vibration | 0.0024 | Very Weak | 0.0024 | Very Weak |
| Rotate & Pressure | -0.0007 | Very Weak | 0.0001 | Very Weak |
| Rotate & Vibration | -0.0031 | Very Weak | -0.0028 | Very Weak |
| Pressure & Vibration | 0.0014 | Very Weak | 0.0013 | Very Weak |

- **Strongest Positive Correlation**: `Volt` and `Vibration` (Pearson `r = 0.0024` - **Very Weak**)
- **Strongest Negative Correlation**: `Rotate` and `Vibration` (Pearson `r = -0.0031` - **Very Weak**)
- **Highest Variance Sensor**: `Rotate` (Variance = `2774.54`)

## 2. Asset Profile & Telemetry Relationships
Analyzing telemetry statistics and their correlation with machine age:

| Telemetry Metric | Mean | Median | Std Dev | Pearson r (with Age) | Relationship Strength |
|---|---|---|---|---|---|
| Volt | 170.78 | 170.61 | 15.51 | -0.0007 | Very Weak |
| Rotate | 446.61 | 447.56 | 52.67 | -0.0010 | Very Weak |
| Pressure | 100.86 | 100.43 | 11.05 | 0.0038 | Very Weak |
| Vibration | 40.39 | 40.24 | 5.37 | 0.0173 | Very Weak |

- **Oldest Machine Model**: `MODEL3` (Age: `20` years)
- **Youngest Machine Model**: `MODEL4` (Age: `0` years)
- **Machine Model with Highest Avg Vibration**: `MODEL1` (`40.44` mm/s)

## 3. Failure Precursor Analysis
Comparing telemetry averages in the **24 hours leading up to failure events** against fleet-wide baselines and machine groups:

| Telemetry Sensor | Avg 24h Pre-Failure | Fleet Baseline | % Difference | Failed Machines Avg | Healthy Machines Avg |
|---|---|---|---|---|---|
| Volt | 176.13 | 170.78 | +3.13% | 170.78 | 170.48 |
| Rotate | 417.35 | 446.61 | -6.55% | 446.58 | 448.04 |
| Pressure | 105.57 | 100.86 | +4.67% | 100.86 | 100.60 |
| Vibration | 42.92 | 40.39 | +6.28% | 40.39 | 40.32 |

- **Machines with Failures**: `98` machines
- **Machines without Failures (Healthy)**: `2` machines

## 4. Maintenance History Analysis
Evaluating maintenance patterns and physical sensor readings for frequently maintained machines:

- **Average Maintenance Events per Machine**: `32.86` events
- **Median Maintenance Events per Machine**: `33.00` events
- **Average Machine Age at Maintenance**: `11.37` years old
- **Average Vibration of Frequently Maintained Machines**: `40.39` mm/s
- **Average Pressure of Frequently Maintained Machines**: `100.85` psi

## 5. Error Precursor Analysis
Analyzing error frequencies and errors occurring within 24 hours prior to failures:

### Error Distribution by Machine Model
- Model `MODEL1`: `672` total errors
- Model `MODEL2`: `702` total errors
- Model `MODEL3`: `1328` total errors
- Model `MODEL4`: `1217` total errors

### Errors Occurring within 24 Hours of Failures
| Error ID | Pre-Failure Count |
|---|---|
| `ERROR1` | 218 |
| `ERROR2` | 298 |
| `ERROR3` | 300 |
| `ERROR4` | 161 |
| `ERROR5` | 204 |

## 6. Business Recommendations
Based on the relationships and statistics discovered in this analysis, we recommend the following maintenance operations:

- **Establish Dynamic Vibration Baseline alerts**: Although overall vibration correlation is moderate, individual machines experience spikes prior to failure. Implement anomalous deviation alarms rather than fixed thresholds.
- **Prioritize Error `ERROR3` Responses**: Error `ERROR3` was the most frequent error occurring within the 24-hour window before failures. Treat this error as a critical predictive warning. Update maintenance protocols to flag this error for immediate diagnostic inspection.
- **Target Model `MODEL3` for Preventive Maintenance Overhauls**: Model `MODEL3` recorded the highest failure count (221 failures). Schedule focused maintenance reviews and component audits for Model `MODEL3` machines.
- **Perform Fleet-Wide Asset Calibrations**: Telemetry sensors demonstrate weak correlation with machine age, indicating that failures and sensor wear are distributed evenly. Maintain consistent calibration intervals across all machine ages.
