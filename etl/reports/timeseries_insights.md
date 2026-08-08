# FactoryPulse Predictive Maintenance: Time-Series & Rolling Metrics Insights

This report details the temporal behavior, sensor drift rates, peak utilization windows, and rolling stability of active fleet machinery.

## 1. Fleet Operational Health Summary
- **Total Stable Machines**: `12`
- **Degrading Assets (Increasing Vibration)**: `45`
- **Improving Assets (Decreasing Vibration)**: `43`

## 2. Sensor Drift Detection
Drift rate represents the linear regression slope (units change per hour) computed over telemetry logs:

- **Fastest Increasing Sensor**: `Rotate` on **Machine ID 11** (Slope: `0.0012811` units/hour)
- **Most Stable Machine (Vibration)**: **Machine ID 79** (Slope: `0.0000002` units/hour)
- **Least Stable Machine (Vibration)**: **Machine ID 28** (Slope: `0.0001444` units/hour)

## 3. Rolling Analytics (24-Hour Windows)
Rolling metrics estimate the localized variance of operating parameters. The highest rolling averages recorded in this run are:

- **Highest 24h Rolling Vibration**: `61.93` mm/s (Machine ID `15` on `2015-12-30 21:00:00`)
- **Highest 24h Rolling Pressure**: `153.42` psi (Machine ID `16` on `2015-01-01 06:00:00`)

## 4. Peak Utilization & Operating Stress
Analysis of average hourly telemetry features reveals regular peak stress periods across the 24-hour cycle:

| Sensor | Busiest Hour (0-23) | Absolute Peak Value | Peak Machine | Peak Occurrence |
|---|---|---|---|---|
| Volt | 8:00 | 255.12 | 31 | 2015-11-16 07:00:00 |
| Rotate | 18:00 | 695.02 | 15 | 2015-10-27 22:00:00 |
| Pressure | 6:00 | 185.95 | 42 | 2015-04-04 21:00:00 |
| Vibration | 22:00 | 76.79 | 19 | 2015-04-06 04:00:00 |

## 5. Operational Recommendations
The following maintenance recommendations are derived from our time-series trend analysis:

- **Action Required on Degrading Assets**: There are `45` machines exhibiting increasing mechanical vibration drift (indicative of structural wear or misalignments). Prioritize inspection for the following top degrading assets: Machine IDs [1, 3, 4, 11, 12].
- **Calibrate Sensor on Machine 11**: The `rotate` sensor on Machine ID `11` exhibits a rapid increasing drift rate of `0.001281` units/hour. This is likely sensor drift rather than structural failure. Schedule calibration.
- **Mitigate Peak Stress Periods**: Hourly trends show that rotation and telemetry stress peaks around hour `18:00`. Avoid starting high-throughput operational runs or scheduling maintenance windows during this peak period to minimize mechanical load.
