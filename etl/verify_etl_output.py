import os
import sys
import pandas as pd

# Add project root to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from etl.utils.logger import logger

def verify_cleaned_data():
    logger.info("Starting verification checks on cleaned datasets...")
    
    cleaned_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "cleaned"))
    if not os.path.exists(cleaned_dir):
        logger.error(f"Cleaned directory does not exist at {cleaned_dir}!")
        return False
        
    all_passed = True
    
    # 1. Check all files exist
    expected_files = [
        "machines_cleaned.csv",
        "telemetry_cleaned.csv",
        "errors_cleaned.csv",
        "failures_cleaned.csv",
        "maintenance_cleaned.csv"
    ]
    for file in expected_files:
        path = os.path.join(cleaned_dir, file)
        if not os.path.exists(path):
            logger.error(f"Cleaned file missing: {file}")
            all_passed = False
            
    if not all_passed:
        return False
        
    # Load all datasets
    machines_df = pd.read_csv(os.path.join(cleaned_dir, "machines_cleaned.csv"))
    telemetry_df = pd.read_csv(os.path.join(cleaned_dir, "telemetry_cleaned.csv"))
    errors_df = pd.read_csv(os.path.join(cleaned_dir, "errors_cleaned.csv"))
    failures_df = pd.read_csv(os.path.join(cleaned_dir, "failures_cleaned.csv"))
    maint_df = pd.read_csv(os.path.join(cleaned_dir, "maintenance_cleaned.csv"))
    
    # 2. Check null values
    datasets = {
        "Machines": machines_df,
        "Telemetry": telemetry_df,
        "Errors": errors_df,
        "Failures": failures_df,
        "Maintenance": maint_df
    }
    
    for name, df in datasets.items():
        nulls = df.isnull().sum().sum()
        if nulls > 0:
            logger.error(f"{name}: Found {nulls} null value(s) in cleaned output!")
            all_passed = False
        else:
            logger.info(f"{name}: No null values found (Pass).")
            
    # 3. Check duplicate keys
    # Machines: machineID is unique
    mach_dup = machines_df.duplicated(subset=['machineID']).sum()
    if mach_dup > 0:
        logger.error(f"Machines: Found {mach_dup} duplicate machineID rows!")
        all_passed = False
    else:
        logger.info("Machines: machineID uniqueness check passed.")
        
    # Telemetry: (machineID, datetime) is unique
    tel_dup = telemetry_df.duplicated(subset=['machineID', 'datetime']).sum()
    if tel_dup > 0:
        logger.error(f"Telemetry: Found {tel_dup} duplicate (machineID, datetime) rows!")
        all_passed = False
    else:
        logger.info("Telemetry: (machineID, datetime) uniqueness check passed.")
        
    # 4. Check Datetime ordering
    for name, df in [("Telemetry", telemetry_df), ("Errors", errors_df), ("Failures", failures_df), ("Maintenance", maint_df)]:
        # Ensure it's sorted chronologically within machine
        df_copy = df.copy()
        df_copy['parsed_datetime'] = pd.to_datetime(df_copy['datetime'])
        
        is_sorted = True
        for m_id, group in df_copy.groupby('machineID'):
            if not group['parsed_datetime'].is_monotonic_increasing:
                is_sorted = False
                logger.error(f"{name}: Data is not chronologically sorted for machineID {m_id}!")
                break
        if is_sorted:
            logger.info(f"{name}: Chronological ordering check passed.")
        else:
            all_passed = False
            
    # 5. Cross-Dataset Validation
    machine_ids = set(machines_df['machineID'])
    for name, df in [("Telemetry", telemetry_df), ("Errors", errors_df), ("Failures", failures_df), ("Maintenance", maint_df)]:
        df_ids = set(df['machineID'])
        orphans = df_ids - machine_ids
        if orphans:
            logger.error(f"{name}: Found orphan machine IDs in cleaned dataset: {orphans}!")
            all_passed = False
        else:
            logger.info(f"{name}: Cross-dataset validation check passed.")
            
    # 6. Telemetry Sensor readings ranges
    # volt: 50.0 to 300.0, rotate: 100.0 to 1000.0, pressure: 30.0 to 250.0, vibration: 5.0 to 120.0
    sensor_ranges = {
        'volt': (50.0, 300.0),
        'rotate': (100.0, 1000.0),
        'pressure': (30.0, 250.0),
        'vibration': (5.0, 120.0)
    }
    
    for col, bounds in sensor_ranges.items():
        min_b, max_b = bounds
        out_of_bounds = ((telemetry_df[col] < min_b) | (telemetry_df[col] > max_b)).sum()
        if out_of_bounds > 0:
            logger.error(f"Telemetry: Found {out_of_bounds} values out of bounds for sensor '{col}'!")
            all_passed = False
        else:
            logger.info(f"Telemetry: Sensor '{col}' range check [{min_b}, {max_b}] passed.")
            
    # 7. Model check in machines
    allowed_models = {'model1', 'model2', 'model3', 'model4'}
    invalid_models = (~machines_df['model'].isin(allowed_models)).sum()
    if invalid_models > 0:
        logger.error(f"Machines: Found {invalid_models} invalid model names in cleaned output!")
        all_passed = False
    else:
        logger.info("Machines: Model names validation passed.")
        
    # 8. Business KPIs Verification (Phase 5.3)
    reports_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "reports"))
    kpi_files = ["business_kpis.md", "kpi_summary.csv", "kpi_dashboard.json", "executive_summary.pdf"]
    for f in kpi_files:
        f_path = os.path.join(reports_dir, f)
        if not os.path.exists(f_path):
            logger.error(f"KPI Verification: Missing file {f} in reports!")
            all_passed = False
        else:
            logger.info(f"KPI Verification: File {f} exists (Pass).")
            
    # Validate columns of kpi_summary.csv
    summary_csv_path = os.path.join(reports_dir, "kpi_summary.csv")
    if os.path.exists(summary_csv_path):
        summary_df = pd.read_csv(summary_csv_path)
        expected_cols = {
            "Machine ID", "Model", "Age", "Health Index", "Risk Score", 
            "Stability Score", "Reliability Score", "Availability Score", 
            "Maintenance Count", "Failure Count", "Error Count", "Maintenance Priority"
        }
        missing_cols = expected_cols - set(summary_df.columns)
        if missing_cols:
            logger.error(f"KPI Verification: kpi_summary.csv is missing columns {missing_cols}!")
            all_passed = False
        else:
            logger.info("KPI Verification: kpi_summary.csv columns check passed.")
            
    # 9. Anomaly Detection & Risk Assessment Verification (Phase 5.4)
    logger.info("Starting Anomaly Detection & Risk Assessment Verification...")
    anomaly_files = [
        "anomaly_report.csv",
        "risk_assessment.md",
        "anomaly_summary.json",
        "anomaly_timeline.csv",
        "top_10_high_risk_machines.csv",
        "executive_anomaly_dashboard.json"
    ]
    for f in anomaly_files:
        f_path = os.path.join(reports_dir, f)
        if not os.path.exists(f_path):
            logger.error(f"Anomaly Verification: Missing file {f} in reports!")
            all_passed = False
        else:
            logger.info(f"Anomaly Verification: File {f} exists (Pass).")
            
    # Validate Dashboard JSON structure
    dash_json_path = os.path.join(reports_dir, "executive_anomaly_dashboard.json")
    if os.path.exists(dash_json_path):
        try:
            import json
            with open(dash_json_path, "r", encoding="utf-8") as f:
                dash_data = json.load(f)
            expected_keys = {
                "criticalMachines", "highRiskMachines", "mediumRiskMachines", 
                "lowRiskMachines", "averageFailureProbability", "topFailureCause", "highestRiskMachine"
            }
            missing_keys = expected_keys - set(dash_data.keys())
            if missing_keys:
                logger.error(f"Anomaly Verification: Dashboard JSON is missing keys {missing_keys}!")
                all_passed = False
            else:
                logger.info("Anomaly Verification: Dashboard JSON keys check passed.")
        except Exception as e:
            logger.error(f"Anomaly Verification: Failed to parse dashboard JSON: {e}")
            all_passed = False
            
    # Validate top_10_high_risk_machines.csv columns
    top_10_path = os.path.join(reports_dir, "top_10_high_risk_machines.csv")
    if os.path.exists(top_10_path):
        top_df = pd.read_csv(top_10_path)
        expected_cols = {
            "Machine ID", "Model", "Calculated Risk Score", "Failure Probability", 
            "Risk Level", "Maintenance Window", "Likely Cause", "Primary Recommendation"
        }
        missing_cols = expected_cols - set(top_df.columns)
        if missing_cols:
            logger.error(f"Anomaly Verification: top_10_high_risk_machines.csv is missing columns {missing_cols}!")
            all_passed = False
        else:
            logger.info("Anomaly Verification: top_10_high_risk_machines.csv columns check passed.")
            
    # 10. Verify Visualizations (Phase 5.4)
    viz_anom_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "visualizations", "anomalies"))
    expected_viz = [
        "risk_distribution.png",
        "failure_probability_distribution.png",
        "anomaly_heatmap.png",
        "anomaly_timeline.png",
        "root_cause_distribution.png",
        "sensor_contribution.png",
        "risk_level_pie.png",
        "top_risk_machines.png",
        "anomaly_by_machine.png",
        "anomaly_by_sensor.png",
        "failure_probability_boxplot.png",
        "critical_machine_dashboard.png"
    ]
    for f in expected_viz:
        f_path = os.path.join(viz_anom_dir, f)
        if not os.path.exists(f_path):
            logger.error(f"Anomaly Verification: Missing visualization {f} in visualizations/anomalies/!")
            all_passed = False
        else:
            logger.info(f"Anomaly Verification: Visualization {f} exists (Pass).")
            
    # 11. Verify Jupyter Notebook Section
    notebook_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "notebooks", "exploratory_analysis.ipynb"))
    if os.path.exists(notebook_path):
        try:
            import json
            with open(notebook_path, "r", encoding="utf-8") as f:
                nb = json.load(f)
            has_section = False
            for cell in nb.get("cells", []):
                if cell.get("cell_type") == "markdown":
                    source_text = "".join(cell.get("source", []))
                    if "Anomaly Detection & Risk Identification" in source_text:
                        has_section = True
                        break
            if not has_section:
                logger.error("Anomaly Verification: Jupyter notebook missing section 'Anomaly Detection & Risk Identification'!")
                all_passed = False
            else:
                logger.info("Anomaly Verification: Jupyter notebook section check passed.")
        except Exception as e:
            logger.error(f"Anomaly Verification: Failed to read Jupyter notebook: {e}")
            all_passed = False
            
    if all_passed:
        logger.info("=== SUCCESS: All ETL verification checks passed successfully! ===")
        return True
    else:
        logger.error("=== FAILURE: One or more ETL verification checks failed! ===")
        return False

if __name__ == "__main__":
    success = verify_cleaned_data()
    sys.exit(0 if success else 1)
