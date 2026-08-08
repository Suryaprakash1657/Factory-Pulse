# FactoryPulse Executive KPI & Business Metrics Report

## Executive Summary
This report presents the fleet performance, health, availability, stability, and risk characteristics calculated across active industrial assets. The analysis identifies maintenance priorities and flags critical assets requiring field-operator attention.

- **Overall Fleet Health Score**: `92.38/100`
- **Overall Fleet Risk Index**: `60.34/100`
- **Fleet Reliability Score**: `8.30/100`
- **Fleet Availability Estimate**: `90.08%`
  > *Disclaimer: The Microsoft Azure Predictive Maintenance dataset does not provide actual downtime durations. Therefore, the Availability Score is an estimated KPI derived from maintenance and failure events rather than true operational uptime.*
- **Critical Assets Flagged**: `0` machines
- **High-Priority Assets**: `87` machines

## Fleet Performance
The operational characteristics of the fleet show stable bounds with minor deviations. Average values:
- Fleet stability score: `3.40/100`
- Fleet average voltage: `170.78 V`
- Fleet average vibration: `40.39 mm/s`
- Fleet average pressure: `100.86 psi`

## Machine Performance
### Top 5 Highest Risk Assets
| Machine ID | Model | Risk Score | Health Index | Maintenance Priority |
|---|---|---|---|---|
| 99 | MODEL1 | 71.60 | 90.83 | High |
| 22 | MODEL1 | 71.26 | 91.05 | High |
| 81 | MODEL4 | 71.17 | 92.98 | High |
| 63 | MODEL4 | 71.00 | 92.33 | High |
| 79 | MODEL3 | 70.69 | 92.34 | High |

### Top 5 Lowest Health Assets
| Machine ID | Model | Health Index | Risk Score | Maintenance Priority |
|---|---|---|---|---|
| 98 | MODEL2 | 90.75 | 69.09 | High |
| 99 | MODEL1 | 90.83 | 71.60 | High |
| 37 | MODEL1 | 90.83 | 69.82 | High |
| 22 | MODEL1 | 91.05 | 71.26 | High |
| 17 | MODEL1 | 91.09 | 70.67 | High |

## Maintenance KPIs
- **Total Maintenance Replacements**: `3286` component replacements
- **Most Maintained Component**: `COMP2`
- **Component Maintenance Breakdown**:
  - `COMP1`: `24.47%` of total replacements
  - `COMP2`: `26.26%` of total replacements
  - `COMP3`: `24.59%` of total replacements
  - `COMP4`: `24.68%` of total replacements

## Failure KPIs
- **Total Failure Events**: `761` failures
- **Most Failure-Prone Model**: `MODEL3`
- **Failures per Machine Model**:
  - Model `MODEL1`: `189` failures
  - Model `MODEL2`: `168` failures
  - Model `MODEL3`: `221` failures
  - Model `MODEL4`: `183` failures

## Error KPIs
- **Total Error Warnings**: `3919` logs
- **Most Common Error ID**: `ERROR1`
- Error distribution by model:
  - Model `MODEL1`: `672` errors
  - Model `MODEL2`: `702` errors
  - Model `MODEL3`: `1328` errors
  - Model `MODEL4`: `1217` errors

## Operational KPIs
- **Busiest Operating Hour**: `18:00` (highest rotation throughput)
- **Peak Vibration Hour**: `22:00`
- **Peak Pressure Hour**: `6:00`

## Recommended Actions
- Preventive scheduling: Fleet health remains high. Keep standard preventive schedules for assets in High and Medium priority tiers.
- Address Fleet-Wide Fatigue: The overall Fleet Risk Score is high (60.3/100). Review sensor deviations and components wear characteristics of deteriorating assets to decrease fleet risk.
- Perform Reliability Audits for Model MODEL3: This model shows the highest failure count (221 failures). Schedule mechanical checks and audit component quality specifically for Model MODEL3 machines.
- Prioritize Replacement of Component COMP2: Component COMP2 accounts for 26.3% of all replacements. Standardize stock levels of this part in local storage.

## Conclusion
The FactoryPulse fleet shows solid availability and reliable performance averages, but targeted asset interventions are needed. Servicing critical machines promptly will reduce downtime risk and help maintain high fleet performance metrics.
