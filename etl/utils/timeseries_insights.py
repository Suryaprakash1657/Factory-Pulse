import os
import json
import datetime
import pandas as pd
import numpy as np
from etl.utils.logger import logger

def generate_timeseries_insights(ts_results, reports_dir):
    """
    Generates:
    - reports/timeseries_insights.md
    - reports/timeseries_summary.json
    """
    logger.info("Generating time-series insights report and summary...")
    
    ts_df = ts_results["ts_df"]
    drift_df = ts_results["drift_df"]
    trends_df = ts_results["trends_df"]
    peak_metrics = ts_results["peak_metrics"]
    machines = ts_results["machines"]
    
    # 1. Identify key statistics
    # Fastest increasing sensor
    idx_max_slope = drift_df['slope'].idxmax()
    max_drift_row = drift_df.loc[idx_max_slope]
    fastest_increasing_sensor = max_drift_row['sensor']
    fastest_increasing_machine = int(max_drift_row['machineID'])
    fastest_increasing_slope = float(max_drift_row['slope'])
    
    # Most stable machine (minimum absolute vibration slope)
    vib_drift = drift_df[drift_df['sensor'] == 'vibration'].copy()
    vib_drift['abs_slope'] = vib_drift['slope'].abs()
    most_stable_row = vib_drift.loc[vib_drift['abs_slope'].idxmin()]
    most_stable_machine = int(most_stable_row['machineID'])
    most_stable_slope = float(most_stable_row['slope'])
    
    # Least stable machine (maximum absolute vibration slope)
    least_stable_row = vib_drift.loc[vib_drift['abs_slope'].idxmax()]
    least_stable_machine = int(least_stable_row['machineID'])
    least_stable_slope = float(least_stable_row['slope'])
    
    # Highest rolling vibration
    idx_max_roll_vib = ts_df['vibration_roll_mean'].idxmax()
    max_roll_vib_row = ts_df.loc[idx_max_roll_vib]
    highest_rolling_vibration_val = float(max_roll_vib_row['vibration_roll_mean'])
    highest_rolling_vibration_mach = int(max_roll_vib_row['machineID'])
    highest_rolling_vibration_time = str(max_roll_vib_row['datetime'])
    
    # Highest rolling pressure
    idx_max_roll_pres = ts_df['pressure_roll_mean'].idxmax()
    max_roll_pres_row = ts_df.loc[idx_max_roll_pres]
    highest_rolling_pressure_val = float(max_roll_pres_row['pressure_roll_mean'])
    highest_rolling_pressure_mach = int(max_roll_pres_row['machineID'])
    highest_rolling_pressure_time = str(max_roll_pres_row['datetime'])
    
    # Busiest operating period (hour with highest mean vibration/voltage/pressure)
    # Let's check rotation peak hour as it represents throughput
    peak_hour = int(peak_metrics["peak_hour_of_day"]["rotate"])
    
    # Stable vs Degrading breakdown
    stability_counts = trends_df['stability_status'].value_counts()
    degrading_count = int(stability_counts.get('degrading', 0))
    improving_count = int(stability_counts.get('improving', 0))
    stable_count = int(stability_counts.get('stable', 0))
    
    # Operational Recommendations
    recommendations = []
    if degrading_count > 0:
        degrading_mids = list(trends_df[trends_df['stability_status'] == 'degrading']['machineID'].head(5))
        recommendations.append(
            f"**Action Required on Degrading Assets**: There are `{degrading_count}` machines exhibiting increasing mechanical vibration drift (indicative of structural wear or misalignments). "
            f"Prioritize inspection for the following top degrading assets: Machine IDs {degrading_mids}."
        )
    else:
        recommendations.append(
            "**General Fleet Maintenance**: Telemetry sensor slopes indicate no structural mechanical drift across the fleet. Maintain standard inspections."
        )
        
    if fastest_increasing_slope > 1e-4:
        recommendations.append(
            f"**Calibrate Sensor on Machine {fastest_increasing_machine}**: The `{fastest_increasing_sensor}` sensor on Machine ID `{fastest_increasing_machine}` "
            f"exhibits a rapid increasing drift rate of `{fastest_increasing_slope:.6f}` units/hour. This is likely sensor drift rather than structural failure. Schedule calibration."
        )
        
    recommendations.append(
        f"**Mitigate Peak Stress Periods**: Hourly trends show that rotation and telemetry stress peaks around hour `{peak_hour}:00`. "
        f"Avoid starting high-throughput operational runs or scheduling maintenance windows during this peak period to minimize mechanical load."
    )
    
    # Create Markdown report
    md_path = os.path.join(reports_dir, "timeseries_insights.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("# FactoryPulse Predictive Maintenance: Time-Series & Rolling Metrics Insights\n\n")
        f.write("This report details the temporal behavior, sensor drift rates, peak utilization windows, and rolling stability of active fleet machinery.\n\n")
        
        f.write("## 1. Fleet Operational Health Summary\n")
        f.write(f"- **Total Stable Machines**: `{stable_count}`\n")
        f.write(f"- **Degrading Assets (Increasing Vibration)**: `{degrading_count}`\n")
        f.write(f"- **Improving Assets (Decreasing Vibration)**: `{improving_count}`\n\n")
        
        f.write("## 2. Sensor Drift Detection\n")
        f.write("Drift rate represents the linear regression slope (units change per hour) computed over telemetry logs:\n\n")
        f.write(f"- **Fastest Increasing Sensor**: `{fastest_increasing_sensor.capitalize()}` on **Machine ID {fastest_increasing_machine}** (Slope: `{fastest_increasing_slope:.7f}` units/hour)\n")
        f.write(f"- **Most Stable Machine (Vibration)**: **Machine ID {most_stable_machine}** (Slope: `{most_stable_slope:.7f}` units/hour)\n")
        f.write(f"- **Least Stable Machine (Vibration)**: **Machine ID {least_stable_machine}** (Slope: `{least_stable_slope:.7f}` units/hour)\n\n")
        
        f.write("## 3. Rolling Analytics (24-Hour Windows)\n")
        f.write("Rolling metrics estimate the localized variance of operating parameters. The highest rolling averages recorded in this run are:\n\n")
        f.write(f"- **Highest 24h Rolling Vibration**: `{highest_rolling_vibration_val:.2f}` mm/s (Machine ID `{highest_rolling_vibration_mach}` on `{highest_rolling_vibration_time}`)\n")
        f.write(f"- **Highest 24h Rolling Pressure**: `{highest_rolling_pressure_val:.2f}` psi (Machine ID `{highest_rolling_pressure_mach}` on `{highest_rolling_pressure_time}`)\n\n")
        
        f.write("## 4. Peak Utilization & Operating Stress\n")
        f.write("Analysis of average hourly telemetry features reveals regular peak stress periods across the 24-hour cycle:\n\n")
        f.write("| Sensor | Busiest Hour (0-23) | Absolute Peak Value | Peak Machine | Peak Occurrence |\n")
        f.write("|---|---|---|---|---|\n")
        for s in ['volt', 'rotate', 'pressure', 'vibration']:
            p_hour = peak_metrics["peak_hour_of_day"][s]
            abs_p = peak_metrics["absolute_peaks"][s]
            f.write(f"| {s.capitalize()} | {p_hour}:00 | {abs_p['value']:.2f} | {abs_p['machineID']} | {abs_p['datetime']} |\n")
        f.write("\n")
        
        f.write("## 5. Operational Recommendations\n")
        f.write("The following maintenance recommendations are derived from our time-series trend analysis:\n\n")
        for rec in recommendations:
            f.write(f"- {rec}\n")
            
    logger.info(f"Saved Markdown time-series insights report to {md_path}")
    
    # Create JSON summary
    json_path = os.path.join(reports_dir, "timeseries_summary.json")
    
    summary_report = {
        "highest_vibration_machine": str(highest_rolling_vibration_mach),
        "highest_pressure_machine": str(highest_rolling_pressure_mach),
        "most_stable_machine": str(most_stable_machine),
        "least_stable_machine": str(least_stable_machine),
        "peak_hour": f"{peak_hour}:00",
        "rolling_window": "24h",
        "drift_statistics": {
            "fastest_increasing_sensor": fastest_increasing_sensor,
            "fastest_increasing_machine": fastest_increasing_machine,
            "fastest_increasing_slope": fastest_increasing_slope,
            "degrading_count": degrading_count,
            "stable_count": stable_count,
            "improving_count": improving_count
        },
        "recommendations": [rec.replace("**", "") for rec in recommendations]
    }
    
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary_report, f, indent=4)
    logger.info(f"Saved JSON time-series summary report to {json_path}")
    
    return summary_report

def update_exploratory_notebook_timeseries(notebook_path):
    """
    Programmatically appends the "Time-Series Trend & Rolling Metrics" section
    and necessary code/visualizations to the exploratory Jupyter Notebook.
    """
    logger.info(f"Updating exploratory notebook for Time-Series at {notebook_path}...")
    
    if not os.path.exists(notebook_path):
        logger.warning(f"Jupyter Notebook not found at: {notebook_path}. Skipping update.")
        return
        
    try:
        with open(notebook_path, "r", encoding="utf-8") as f:
            nb = json.load(f)
    except Exception as e:
        logger.error(f"Failed to read Jupyter Notebook: {e}")
        return
        
    # Check if section already exists
    has_section = False
    for cell in nb.get("cells", []):
        if cell.get("cell_type") == "markdown":
            source_text = "".join(cell.get("source", []))
            if "# Time-Series Trend & Rolling Metrics" in source_text or "## 13. Time-Series Trend & Rolling Metrics" in source_text:
                has_section = True
                break
                
    if has_section:
        logger.info("Jupyter Notebook already contains the Time-Series Trend & Rolling Metrics section. Skipping append.")
        return
        
    # New cells to append
    new_cells = [
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "## 13. Time-Series Trend & Rolling Metrics\n",
                "\n",
                "This section is automatically appended by the ETL pipeline. It displays computed 24-hour rolling averages, rolling standard deviations, sensor drift slopes, aggregated hourly/daily trends, and operational health summaries."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "source": [
                "# Load time-series results\n",
                "import os\n",
                "import pandas as pd\n",
                "import json\n",
                "import matplotlib.pyplot as plt\n",
                "\n",
                "reports_dir = '../reports'\n",
                "rolling_health = pd.read_csv(os.path.join(reports_dir, 'rolling_health.csv'), nrows=1000) # Load subset for preview\n",
                "drift_df = pd.read_csv(os.path.join(reports_dir, 'sensor_drift.csv'))\n",
                "machine_trends = pd.read_csv(os.path.join(reports_dir, 'machine_trends.csv'))\n",
                "\n",
                "print(\"Time-series reports loaded successfully!\")"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Rolling Health Index & Telemetry Rolling Means\n",
                "Let's preview the first few rolling metrics and health indicators calculated per machine."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "source": [
                "display(rolling_health.head(10))"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Sensor Drift Coefficients and Machine Trends\n",
                "Summary of sensor drift regressions and categorized operational stability per asset."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "source": [
                "print(\"=== Sensor Drift Sample ===\")\n",
                "display(drift_df.head(10))\n",
                "\n",
                "print(\"\\n=== Machine Trends Summary ===\")\n",
                "display(machine_trends.head(10))\n",
                "print(\"Stability Status Breakdown:\")\n",
                "print(machine_trends['stability_status'].value_counts())"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Time-Series Automated Summary Insights\n",
                "Load rolling health findings and business recommendations."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "source": [
                "with open(os.path.join(reports_dir, 'timeseries_summary.json'), 'r') as f:\n",
                "    ts_summary = json.load(f)\n",
                "    \n",
                "print(\"=== Time-Series Fleet Insights ===\")\n",
                "for k, v in ts_summary.items():\n",
                "    if k != 'drift_statistics' and k != 'recommendations':\n",
                "        print(f\"- {k.replace('_', ' ').title()}: {v}\")\n",
                "        \n",
                "print(\"\\n=== Key Maintenance Action Items ===\")\n",
                "for idx, rec in enumerate(ts_summary['recommendations']):\n",
                "    print(f\"{idx + 1}. {rec}\")"
            ]
        }
    ]
    
    nb["cells"].extend(new_cells)
    
    try:
        with open(notebook_path, "w", encoding="utf-8") as f:
            json.dump(nb, f, indent=1)
        logger.info("Successfully updated Jupyter Notebook with Time-Series section.")
    except Exception as e:
        logger.error(f"Failed to write updated Jupyter Notebook: {e}")
