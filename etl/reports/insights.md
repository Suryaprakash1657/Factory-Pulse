# FactoryPulse ETL Predictive Maintenance Insights Report

## 1. Asset Profile Summary
- **Total Active Machines**: 100
- **Machine Models**: model1, model2, model3, model4
- **Oldest Machine in Fleet**:
  - **Machine ID**: 7
  - **Model**: model3
  - **Age**: 20 years old

## 2. Maintenance and Failure Analysis
- **Most Common Maintenance Component**: `comp2`
- **Most Common Error ID**: `error1`
- **Most Common Failure Type**: `comp2`
- **Failure-to-Maintenance Ratio**: `0.2316` (Total Failures: 761 / Total Maintenance Events: 3286)
  > A lower ratio suggests proactive component replacement. A high ratio indicates components are breaking before planned replacements occur.

### Top 5 Machines with Most Maintenance Events
| Machine ID | Maintenance Count |
|---|---|
| 66 | 39 |
| 68 | 39 |
| 70 | 39 |
| 10 | 38 |
| 14 | 38 |

### Top 5 Machines with Most Failures
| Machine ID | Failure Count |
|---|---|
| 99 | 19 |
| 98 | 16 |
| 17 | 15 |
| 22 | 15 |
| 37 | 14 |

## 3. Telemetry and Operational Thresholds
- **Machine with Highest Average Vibration**: Machine **37** with `40.6948` mm/s
- **Machine with Highest Average Pressure**: Machine **98** with `101.7055` psi
- **Correlation Analysis Key Discoveries**:
  - The correlation analysis shows that telemetry variables are mostly independent. The strongest relationship is between `rotate` and `vibration` with a Pearson correlation coefficient of `-0.0031`.

## 4. Overall Data Quality Metrics Summary
- **Overall Pipeline Data Quality Score**: **100.0%**
- **Completeness Rate**: 100.00%
- **Total Duplicate Records Removed**: 0
- **Total Missing Values Fixed (Imputed/Dropped)**: 0
- **Total Invalid Records Dropped**: 0
