# FactoryPulse Industrial Risk Assessment Report

## 1. Executive Summary
This report presents the findings from the Phase 5.4 Advanced Anomaly Detection and Risk Identification run. Using multiple statistical boundaries, engineering safe-zones, and spike rates, we have evaluated the active operating fleet.

### Fleet Risk Summary Metrics
- **Critical Risk Assets**: `0`
- **High Risk Assets**: `80`
- **Medium Risk Assets**: `18`
- **Low Risk Assets**: `2`
- **Average Estimated Failure Probability**: `34.5%`
- **Primary Threat Vector**: `Hydraulic Issue`
- **Highest Operational Risk Asset**: `Machine 13`

## 2. Top 10 Highest Risk Machines

| Machine ID | Model | Risk Score | Failure Prob | Risk Level | Prediction Window | Likely Cause | Primary Recommendation |
|---|---|---|---|---|---|---|---|
| 13 | model1 | 60.9 | 36.0% | High | Next 14 Days | Hydraulic Issue | Inspect asset during next scheduled downtime |
| 22 | model1 | 60.6 | 48.2% | High | Next 14 Days | Hydraulic Issue | Inspect asset during next scheduled downtime |
| 21 | model2 | 60.4 | 45.6% | High | Next 14 Days | Hydraulic Issue | Inspect asset during next scheduled downtime |
| 98 | model2 | 60.2 | 47.4% | High | Next 14 Days | Hydraulic Issue | Inspect asset during next scheduled downtime |
| 49 | model1 | 60.0 | 43.6% | High | Next 14 Days | Hydraulic Issue | Inspect asset during next scheduled downtime |
| 99 | model1 | 60.0 | 51.8% | High | Next 14 Days | Hydraulic Issue | Inspect asset during next scheduled downtime |
| 71 | model2 | 59.8 | 43.9% | High | Next 14 Days | Hydraulic Issue | Inspect asset during next scheduled downtime |
| 37 | model1 | 59.5 | 45.3% | High | Next 14 Days | Hydraulic Issue | Inspect asset during next scheduled downtime |
| 16 | model1 | 59.2 | 45.2% | High | Next 14 Days | Motor Misalignment | Inspect asset during next scheduled downtime |
| 17 | model1 | 59.0 | 46.8% | High | Next 14 Days | Bearing Wear | Inspect asset during next scheduled downtime |

## 3. Threat Classification Breakdown

Detected primary threat vectors across the machinery:

| Root Cause / Failure Vector | Machine Count | Percentage Share |
|---|---|---|
| Hydraulic Issue | 64 | 64.0% |
| Bearing Wear | 25 | 25.0% |
| Motor Misalignment | 11 | 11.0% |

## 4. Actionable Maintenance Schedule
The engineering recommend scheduling is stratified by the failure prediction windows:

### Immediate Inspection Window (Count: 0)
- No assets categorized under this prediction window. 

### Next 7 Days Window (Count: 0)
- No assets categorized under this prediction window. 

### Next 14 Days Window (Count: 80)
- **Asset 1** (model3): Cause: `Hydraulic Issue` (Risk: `54.9`). Recommendation: *Inspect asset during next scheduled downtime* - Actions: *Verify hydraulic seal integrity and pressure relief valves; Schedule bearing lubrication and wear measurement inspection; Perform dynamic alignment checks on rotor shafting*
- **Asset 3** (model3): Cause: `Motor Misalignment` (Risk: `54.8`). Recommendation: *Inspect asset during next scheduled downtime* - Actions: *Perform dynamic alignment checks on rotor shafting; Verify hydraulic seal integrity and pressure relief valves; Schedule bearing lubrication and wear measurement inspection*
- **Asset 4** (model3): Cause: `Bearing Wear` (Risk: `54.8`). Recommendation: *Inspect asset during next scheduled downtime* - Actions: *Schedule bearing lubrication and wear measurement inspection; Perform dynamic alignment checks on rotor shafting; Verify hydraulic seal integrity and pressure relief valves*
- **Asset 5** (model3): Cause: `Hydraulic Issue` (Risk: `56.8`). Recommendation: *Inspect asset during next scheduled downtime* - Actions: *Verify hydraulic seal integrity and pressure relief valves; Schedule bearing lubrication and wear measurement inspection; Perform dynamic alignment checks on rotor shafting*
- **Asset 7** (model3): Cause: `Hydraulic Issue` (Risk: `52.8`). Recommendation: *Inspect asset during next scheduled downtime* - Actions: *Verify hydraulic seal integrity and pressure relief valves; Schedule bearing lubrication and wear measurement inspection; Perform dynamic alignment checks on rotor shafting*
- *...and 75 more machines.* 

### Next 30 Days Window (Count: 20)
- **Asset 2** (model4): Cause: `Hydraulic Issue` (Risk: `48.2`). Recommendation: *Continue routine daily monitoring and inspection* - Actions: *Verify hydraulic seal integrity and pressure relief valves; Perform dynamic alignment checks on rotor shafting; Schedule bearing lubrication and wear measurement inspection*
- **Asset 6** (model3): Cause: `Hydraulic Issue` (Risk: `25.4`). Recommendation: *Continue routine daily monitoring and inspection* - Actions: *Verify hydraulic seal integrity and pressure relief valves; Schedule bearing lubrication and wear measurement inspection; Perform dynamic alignment checks on rotor shafting*
- **Asset 19** (model3): Cause: `Bearing Wear` (Risk: `52.3`). Recommendation: *Continue routine daily monitoring and inspection* - Actions: *Schedule bearing lubrication and wear measurement inspection; Verify hydraulic seal integrity and pressure relief valves; Check power conditioning circuits and inspect voltage regulators*
- **Asset 26** (model3): Cause: `Hydraulic Issue` (Risk: `51.6`). Recommendation: *Continue routine daily monitoring and inspection* - Actions: *Verify hydraulic seal integrity and pressure relief valves; Check power conditioning circuits and inspect voltage regulators; Schedule bearing lubrication and wear measurement inspection*
- **Asset 27** (model3): Cause: `Hydraulic Issue` (Risk: `41.0`). Recommendation: *Continue routine daily monitoring and inspection* - Actions: *Verify hydraulic seal integrity and pressure relief valves; Schedule bearing lubrication and wear measurement inspection; Perform dynamic alignment checks on rotor shafting*
- *...and 15 more machines.* 

