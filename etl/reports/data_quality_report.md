# FactoryPulse ETL Data Quality Report

## Execution Summary
- **Status**: Success
- **Orphan Machine IDs (Cross-Dataset Validation)**: 0

## Dataset Cleaning Statistics

| Dataset | Total Rows Read | Valid Rows Saved | Invalid Rows | Duplicates Removed | Missing Values | Data Type Corrections |
|---|---|---|---|---|---|---|
| Machines | 100 | 100 | 0 | 0 | 0 | 2 |
| Telemetry | 876100 | 876100 | 0 | 0 | 0 | 0 |
| Errors | 3919 | 3919 | 0 | 0 | 0 | 0 |
| Failures | 761 | 761 | 0 | 0 | 0 | 0 |
| Maintenance | 3286 | 3286 | 0 | 0 | 0 | 0 |

## Summary Statistics (Numerical Features)

### Machines Dataset
#### Column: `age`
| Metric | Value |
|---|---
| count | 100.0000 |
| mean | 11.3300 |
| std | 5.8570 |
| min | 0.0000 |
| 25% | 6.7500 |
| 50% | 12.0000 |
| 75% | 16.0000 |
| max | 20.0000 |

### Telemetry Dataset
#### Column: `volt`
| Metric | Value |
|---|---
| count | 876100.0000 |
| mean | 170.7777 |
| std | 15.5091 |
| min | 97.3336 |
| 25% | 160.3049 |
| 50% | 170.6073 |
| 75% | 181.0045 |
| max | 255.1247 |

#### Column: `rotate`
| Metric | Value |
|---|---
| count | 876100.0000 |
| mean | 446.6051 |
| std | 52.6739 |
| min | 138.4321 |
| 25% | 412.3057 |
| 50% | 447.5581 |
| 75% | 482.1766 |
| max | 695.0210 |

#### Column: `pressure`
| Metric | Value |
|---|---
| count | 876100.0000 |
| mean | 100.8587 |
| std | 11.0487 |
| min | 51.2371 |
| 25% | 93.4982 |
| 50% | 100.4256 |
| 75% | 107.5552 |
| max | 185.9520 |

#### Column: `vibration`
| Metric | Value |
|---|---
| count | 876100.0000 |
| mean | 40.3850 |
| std | 5.3704 |
| min | 14.8771 |
| 25% | 36.7773 |
| 50% | 40.2372 |
| 75% | 43.7849 |
| max | 76.7911 |

