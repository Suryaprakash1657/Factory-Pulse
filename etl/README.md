# FactoryPulse ETL Pipeline Module

This module contains the standalone, production-style Python ETL (Extract, Transform, Load) pipeline for processing and analyzing the Microsoft Azure Predictive Maintenance dataset.

## 📂 Folder Structure

The module is structured as follows:

```
etl/
│
├── raw/                         # Raw telemetry and asset CSV datasets
│     ├── PdM_telemetry.csv
│     ├── PdM_errors.csv
│     ├── PdM_maint.csv
│     ├── PdM_failures.csv
│     └── PdM_machines.csv
│
├── cleaned/                     # Cleaned, structured, and validated CSV files
│     ├── telemetry_cleaned.csv
│     ├── errors_cleaned.csv
│     ├── maintenance_cleaned.csv
│     ├── failures_cleaned.csv
│     └── machines_cleaned.csv
│
├── reports/                     # Automatically generated summaries, scores, and insights
│     ├── data_quality_report.json
│     ├── data_quality_report.md
│     ├── summary_statistics.csv
│     ├── missing_value_report.csv
│     ├── outlier_summary.csv
│     ├── data_quality_score.json
│     ├── insights.md
│     ├── correlation_matrix.csv     # Telemetry Pearson correlation
│     ├── correlation_matrix_spearman.csv # Telemetry Spearman correlation
│     ├── machine_relationships.csv  # Telemetry averages vs machine age
│     ├── failure_analysis.csv       # Pre-failure telemetry vs fleet baselines
│     ├── maintenance_relationships.csv # Maintenance counts & metrics
│     ├── error_relationships.csv    # Error counts and pre-failure warning frequencies
│     ├── correlation_insights.md    # Correlation insights markdown
│     ├── correlation_summary.json   # Machine-readable correlation summaries
│     ├── rolling_health.csv         # 24h rolling sensor averages & health index logs
│     ├── sensor_drift.csv           # Telemetry regression drift coefficients
│     ├── machine_trends.csv         # Categorized machine mechanical stability statuses
│     ├── timeseries_insights.md     # Time-series insights report
│     ├── timeseries_summary.json    # Machine-readable timeseries summaries
│     ├── business_kpis.md           # Business Intelligence executive KPI report
│     ├── kpi_summary.csv            # Master machine-level KPI summary table
│     ├── kpi_dashboard.json         # Dashboard-ready JSON KPI metrics
│     └── executive_summary.pdf      # Formatted executive summary PDF
│
├── visualizations/              # Generated high-quality analytic charts
│     ├── telemetry/
│     ├── maintenance/
│     ├── failures/
│     ├── errors/
│     ├── machines/
│     ├── correlation/
│     ├── timeseries/
│     └── kpis/
│
├── notebooks/                   # Interactive Exploratory Data Analysis (EDA) Jupyter Notebooks
│     └── exploratory_analysis.ipynb
│
├── config/                      # Configuration constants and thresholds
│     └── anomaly_config.py      # Configurable parameters for Z-Score, IQR, safe ranges, and weights
│
├── logs/                        # Logs documenting start/end time, execution stats, and errors
│     └── etl.log
│
├── utils/                       # Python helper submodules
│     ├── helpers.py             # File copy/saving functions
│     ├── logger.py              # Logging setup
│     ├── validation.py          # Data format validation filters
│     ├── statistics.py          # Numeric stats, missingness, outliers, and quality scorer
│     ├── visualizations.py      # Plot generator using matplotlib
│     ├── insights.py            # Insights reporter generator
│     ├── correlation.py         # Correlation analysis module
│     ├── timeseries.py          # Time-series analytics module
│     ├── timeseries_insights.py # Time-series insights reporter
│     ├── kpis.py                # Business Intelligence KPI calculation engine
│     └── anomaly_detection.py   # Anomaly detection, risk grading, and diagnostic engine
│
├── main.py                      # Pipeline entrypoint orchestrator
└── requirements.txt             # ETL Python library dependencies
```

---

## ⚙️ ETL Workflow

1. **Bootstrap / Extraction**: Copies raw data files from the project-wide repository data directory to `etl/raw/`.
2. **Standardization & Cleaning**:
   - Parses dates into standard format `YYYY-MM-DD HH:MM:SS`.
   - Normalizes text columns to lowercase and removes leading/trailing white space.
   - Cleans numeric metrics, filtering out invalid values or formatting mismatches.
3. **Validation checks**:
   - Removes duplicate rows.
   - Filters out rows with invalid or missing identifiers (`machineID`, `datetime`).
   - Imputes missing sensor measurements inside telemetry using sequential forward/backward fill per machine.
   - Validates that all data matches canonical keys (cross-dataset check ensures all data maps to known `machineID`s).
4. **Export Cleaned Files**: Saves validated outputs to `etl/cleaned/`.
5. **Statistical Assessment**:
   - Computes standard summary statistics (Mean, Median, Standard Deviation, Min, Max, Quartiles, Missing Values, Unique Values).
   - Profiles missing values and identifies outliers using the IQR (Interquartile Range) method.
   - Calculates a Data Quality Score based on completeness, uniqueness, and validity metrics.
6. **Visualization Generation**: Draws baseline analytics charts utilizing matplotlib and saves them in subfolders.
7. **Insights Compilation**: Analyzes findings dynamically (like finding the oldest machine, machine with highest vibration, etc.) and compiles an insights report in markdown format.
8. **Correlation stage**: Calculates Pearson/Spearman coefficients, merges pre-failure windows, compiles correlation insights, and updates Section 12 in the notebook.
9. **Time-Series stage**: Computes 24h rolling stats, linear regression drift slope, rolling health index, daily/weekly/monthly aggregations, and updates Section 13 in the notebook.
10. **KPI stage**: Computes Machine/Fleet industrial KPIs (Reliability, Availability, Risk, Stability, Health), maps priority levels, compiles master KPI tables, renders scorecard dashboards, generates ReportLab PDF report, and updates Section 14 in the notebook.
11. **Anomaly & Risk stage**: Evaluates abnormal readings via statistical Z-score/IQR/rolling deviations and engineering safe-zones, detects spikes, scores severity, diagnostics root causes, estimates failure probability, generates recommendations, exports reports, plots 12 visualizations, and updates Section 15 in the notebook.
12. **Logging**: Writes full telemetry of execution details to `etl/logs/etl.log`.

---

## 🛡️ Validation and Cleaning Rules

* **Machines**: `machineID` must be positive integer and unique; `model` must be strictly `model1` to `model4`; `age` must be an integer $\ge 0$.
* **Telemetry**: `machineID` must map to valid machines; timestamps must be chronologically ordered. Numerical sensor values must reside within physical thresholds:
  - `volt`: [50.0, 300.0]
  - `rotate`: [100.0, 1000.0]
  - `pressure`: [30.0, 250.0]
  - `vibration`: [5.0, 120.0]
  Out-of-bounds metrics are converted to nulls and sequentially imputed (forward/backward fill per machine).
* **Errors**: `errorID` must follow regex pattern `error\d+`.
* **Failures**: `failure` type must correspond to component IDs (`comp1` to `comp4`).
* **Maintenance**: Component code `comp` must correspond to component IDs (`comp1` to `comp4`).

---

## 📊 Generated Reports

All files are located in `etl/reports/`:
* `data_quality_report.json` / `data_quality_report.md`: Row audit checks and formatting/type correction counts.
* `summary_statistics.csv`: Statistics (min, max, mean, std, quartiles, etc.) for all numeric attributes.
* `missing_value_report.csv`: Complete missing value profiling by column.
* `outlier_summary.csv`: Count and proportion of out-of-bounds values flagged using standard IQR thresholds.
* `data_quality_score.json`: Weighted dynamic overall health index (Completeness, Uniqueness, and Validity rates).
* `insights.md`: Auto-generated summary detailing asset counts, anomaly hotspots, maximum maintenance logs, and correlation summaries.
* `correlation_matrix.csv` / `correlation_matrix_spearman.csv`: Computed Pearson/Spearman telemetry correlation matrix coefficients.
* `machine_relationships.csv`: Telemetry descriptive statistics and correlations vs. machine age.
* `failure_analysis.csv`: Pre-failure 24h average telemetry compared against fleet-wide baselines with percentage differences.
* `maintenance_relationships.csv` / `error_relationships.csv`: Component services analysis, error frequencies, and errors occurring in pre-failure windows.
* `rolling_health.csv` / `sensor_drift.csv` / `machine_trends.csv`: 24h rolling telemetry statistics, regression slopes, health scores, and machine stability statuses.
* `business_kpis.md` / `kpi_summary.csv` / `kpi_dashboard.json`: Executive MD summary, master machine KPI summaries, and dashboard-ready JSON.
* `executive_summary.pdf`: Structured business executive summary report built using ReportLab.
* `anomaly_report.csv` / `anomaly_timeline.csv`: Detailed event logs of detected anomalies and daily timeline counts.
* `risk_assessment.md` / `top_10_high_risk_machines.csv`: Industrial risk categorization assessment and prioritized top 10 assets.
* `anomaly_summary.json` / `executive_anomaly_dashboard.json`: Structurally serialized counts and dashboard-ready executive status JSON metrics.

---

## 📈 Generated Visualizations

Saved inside subfolders of `etl/visualizations/`:
* **Telemetry**: Density distribution histograms, hourly trends, machine averages, and correlation heatmaps.
* **Maintenance**: Component replacement frequency, event counts per machine, and month-over-month trend.
* **Failures**: Component failure rate bar chart, failures count per machine, and month-over-month count line plot.
* **Errors**: Error category frequency, count per machine, and monthly trend line chart.
* **Machines**: Model type counts, age distribution histogram, and average model age comparisons.
* **Correlation**: Pearson and Spearman heatmaps, scatter plots of Volt vs Pressure, Rotation vs Vibration, Age vs Vibration, and Age vs Maintenance.
* **Timeseries**: Daily aggregated telemetry trends over time, 24h rolling means and standard deviations, weekly/monthly normalized trends, and sensor drift distributions.
* **KPIs**: Fleet health gauges, risk/reliability distributions, bubble correlation plot (Health vs Risk), priority pie chart, failures by model/machine, and consolidated scorecard summary dashboards.
* **Anomalies**: Risk level bar & pie charts, failure probability histogram & boxplots, anomaly timeline & heatmaps, root cause & sensor contributions, top risk assets, and a multi-panel grid dashboard.

---

## 🐍 Dependencies

Ensure you have Python installed. The required packages are:
- `pandas`
- `numpy`
- `matplotlib`
- `nbformat`
- `ipykernel`
- `reportlab`

Install them using:
```bash
pip install -r etl/requirements.txt
pip install reportlab
```

---

## 🚀 How to Run the Pipeline

Run the pipeline execution orchestrator script from the project root or the `etl` folder:

```bash
python etl/main.py
```

### Expected Outputs upon Success:
- Outputs indicating cleaning and analysis success will print directly to the terminal console.
- CSV databases are written to `etl/cleaned/`.
- Markdown and JSON files appear in `etl/reports/`.
- Chart visuals appear in `etl/visualizations/`.
- Execution records append to `etl/logs/etl.log`.
