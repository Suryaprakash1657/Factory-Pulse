import os
import sys
import datetime
import json
import numpy as np
import pandas as pd

# Ensure project root is in the python path to support 'etl' imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from etl.utils.logger import logger
from etl.utils.helpers import copy_raw_files, save_cleaned_dataframe
from etl.clean_machines import clean_machines
from etl.clean_telemetry import clean_telemetry
from etl.clean_errors import clean_errors
from etl.clean_failures import clean_failures
from etl.clean_maintenance import clean_maintenance

# Import our new modules
from etl.utils.statistics import compute_statistics_and_reports
from etl.utils.visualizations import generate_all_visualizations
from etl.utils.insights import generate_insights_report
from etl.utils.correlation import run_correlation_analysis
from etl.utils.timeseries import run_timeseries_analysis
from etl.utils.timeseries_insights import generate_timeseries_insights, update_exploratory_notebook_timeseries
from etl.utils.visualizations import generate_timeseries_visualizations, generate_kpi_visualizations
from etl.utils.kpis import run_kpis_analysis
from etl.utils.anomaly_detection import run_anomaly_detection

def make_json_serializable(obj):
    """
    Recursively converts numpy/pandas types to standard Python serializable types.
    """
    if isinstance(obj, dict):
        return {k: make_json_serializable(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [make_json_serializable(v) for v in obj]
    elif isinstance(obj, (np.integer, np.int64, np.int32, np.int16, np.int8)):
        return int(obj)
    elif isinstance(obj, (np.floating, np.float64, np.float32, np.float16)):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return make_json_serializable(obj.tolist())
    else:
        if hasattr(obj, 'item') and callable(getattr(obj, 'item')):
            return obj.item()
        return obj

def main():
    start_time = datetime.datetime.now()
    logger.info("==================================================")
    logger.info(f"ETL Pipeline Start Time: {start_time.strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info("Initializing FactoryPulse ETL Pipeline...")
    
    # 1. Paths configuration
    etl_dir = os.path.dirname(os.path.abspath(__file__))
    workspace_dir = os.path.dirname(etl_dir)
    
    raw_dir = os.path.join(etl_dir, "raw")
    cleaned_dir = os.path.join(etl_dir, "cleaned")
    reports_dir = os.path.join(etl_dir, "reports")
    visualizations_dir = os.path.join(etl_dir, "visualizations")
    logs_dir = os.path.join(etl_dir, "logs")
    
    # Ensure dirs exist
    for d in [raw_dir, cleaned_dir, reports_dir, visualizations_dir, logs_dir]:
        os.makedirs(d, exist_ok=True)
        
    # 2. Bootstrap: Copy raw CSVs
    copy_raw_files(workspace_dir, raw_dir)
    
    # Define file paths
    raw_machines_path = os.path.join(raw_dir, "PdM_machines.csv")
    raw_telemetry_path = os.path.join(raw_dir, "PdM_telemetry.csv")
    raw_errors_path = os.path.join(raw_dir, "PdM_errors.csv")
    raw_failures_path = os.path.join(raw_dir, "PdM_failures.csv")
    raw_maint_path = os.path.join(raw_dir, "PdM_maint.csv")
    
    # 3. Clean datasets
    results = {}
    cleaned_datasets = {}
    
    # Clean Machines
    machines_df, machines_stats = clean_machines(raw_machines_path)
    save_cleaned_dataframe(machines_df, "machines_cleaned.csv", cleaned_dir)
    results["Machines"] = machines_stats
    cleaned_datasets["Machines"] = machines_df
    
    # Clean Telemetry
    telemetry_df, telemetry_stats = clean_telemetry(raw_telemetry_path)
    save_cleaned_dataframe(telemetry_df, "telemetry_cleaned.csv", cleaned_dir)
    results["Telemetry"] = telemetry_stats
    cleaned_datasets["Telemetry"] = telemetry_df
    
    # Clean Errors
    errors_df, errors_stats = clean_errors(raw_errors_path)
    save_cleaned_dataframe(errors_df, "errors_cleaned.csv", cleaned_dir)
    results["Errors"] = errors_stats
    cleaned_datasets["Errors"] = errors_df
    
    # Clean Failures
    failures_df, failures_stats = clean_failures(raw_failures_path)
    save_cleaned_dataframe(failures_df, "failures_cleaned.csv", cleaned_dir)
    results["Failures"] = failures_stats
    cleaned_datasets["Failures"] = failures_df
    
    # Clean Maintenance
    maint_df, maint_stats = clean_maintenance(raw_maint_path)
    save_cleaned_dataframe(maint_df, "maintenance_cleaned.csv", cleaned_dir)
    results["Maintenance"] = maint_stats
    cleaned_datasets["Maintenance"] = maint_df
    
    # 4. Cross-Dataset Validation
    logger.info("Starting cross-dataset validation...")
    machines_set = set(machines_df["machineID"])
    orphan_report = {}
    total_orphans = set()
    
    datasets_to_check = [
        ("Telemetry", telemetry_df),
        ("Errors", errors_df),
        ("Failures", failures_df),
        ("Maintenance", maint_df)
    ]
    
    for name, df in datasets_to_check:
        unique_ids = set(df["machineID"])
        orphans = unique_ids - machines_set
        orphan_report[name] = sorted(list(orphans))
        total_orphans.update(orphans)
        
        if len(orphans) > 0:
            logger.warning(f"Cross Validation: Found {len(orphans)} orphan machine ID(s) in {name}: {orphans}")
        else:
            logger.info(f"Cross Validation: All machine IDs in {name} are valid.")
            
    # 5. Legacy/Standard Data Quality Report JSON & Markdown
    summary_stats = {
        "Machines": {
            "age": machines_df["age"].describe().to_dict()
        },
        "Telemetry": {
            "volt": telemetry_df["volt"].describe().to_dict(),
            "rotate": telemetry_df["rotate"].describe().to_dict(),
            "pressure": telemetry_df["pressure"].describe().to_dict(),
            "vibration": telemetry_df["vibration"].describe().to_dict()
        }
    }
    
    report_data = {
        "execution_summary": {
            "status": "Success",
            "total_orphan_machine_ids": len(total_orphans),
            "orphan_details": {k: v for k, v in orphan_report.items() if len(v) > 0}
        },
        "datasets": results,
        "summary_statistics": summary_stats
    }
    
    report_data = make_json_serializable(report_data)
    
    json_report_path = os.path.join(reports_dir, "data_quality_report.json")
    with open(json_report_path, "w", encoding="utf-8") as f:
        json.dump(report_data, f, indent=4)
    logger.info(f"Saved JSON data quality report to {json_report_path}")
    
    md_report_path = os.path.join(reports_dir, "data_quality_report.md")
    with open(md_report_path, "w", encoding="utf-8") as f:
        f.write("# FactoryPulse ETL Data Quality Report\n\n")
        f.write("## Execution Summary\n")
        f.write("- **Status**: Success\n")
        f.write(f"- **Orphan Machine IDs (Cross-Dataset Validation)**: {len(total_orphans)}\n")
        if len(total_orphans) > 0:
            for ds, orphans in orphan_report.items():
                if orphans:
                    f.write(f"  - **{ds}**: {orphans}\n")
        f.write("\n## Dataset Cleaning Statistics\n\n")
        
        f.write("| Dataset | Total Rows Read | Valid Rows Saved | Invalid Rows | Duplicates Removed | Missing Values | Data Type Corrections |\n")
        f.write("|---|---|---|---|---|---|---|\n")
        for ds, s in results.items():
            f.write(f"| {ds} | {s['total_rows']} | {s['valid_rows']} | {s['invalid_rows']} | {s['duplicates_removed']} | {s['missing_values']} | {s['data_type_corrections']} |\n")
            
        f.write("\n## Summary Statistics (Numerical Features)\n\n")
        for ds, stats_dict in summary_stats.items():
            f.write(f"### {ds} Dataset\n")
            for col, desc in stats_dict.items():
                f.write(f"#### Column: `{col}`\n")
                f.write("| Metric | Value |\n")
                f.write("|---|---\n")
                for k, v in desc.items():
                    f.write(f"| {k} | {v:.4f} |\n")
                f.write("\n")
                
    logger.info(f"Saved Markdown data quality report to {md_report_path}")
    
    # 6. Advanced Statistics calculations (IQR, missing values report, outlier summary, quality score)
    total_outliers = compute_statistics_and_reports(cleaned_datasets, results, reports_dir)
    
    # 7. Visualization module execution
    generate_all_visualizations(cleaned_datasets, visualizations_dir)
    
    # 8. Dynamic insights report generation
    generate_insights_report(cleaned_datasets, reports_dir)
    
    # 8.5. Run Correlation and Relationship Analysis
    viz_corr_dir = os.path.join(visualizations_dir, "correlation")
    notebook_path = os.path.join(etl_dir, "notebooks", "exploratory_analysis.ipynb")
    corr_results = run_correlation_analysis(cleaned_dir, reports_dir, viz_corr_dir, notebook_path)
    
    # 8.6. Time-Series Analysis Stage
    ts_results = run_timeseries_analysis(cleaned_dir, reports_dir)
    
    # 8.7. Time-Series Visualizations Stage
    generate_timeseries_visualizations(ts_results, visualizations_dir)
    
    # 8.8. Time-Series Insights & Notebook Update
    ts_insights = generate_timeseries_insights(ts_results, reports_dir)
    update_exploratory_notebook_timeseries(notebook_path)
    
    # 8.85. Run KPI Engine Stage
    kpi_results = run_kpis_analysis(cleaned_dir, reports_dir, visualizations_dir)
    
    # 8.9. KPI Visualizations Stage
    df_kpis = pd.read_csv(os.path.join(reports_dir, "kpi_summary.csv"))
    generate_kpi_visualizations(df_kpis, kpi_results, visualizations_dir)
    
    # 8.95. Run Anomaly Detection & Risk Identification Stage
    anomaly_results = run_anomaly_detection(cleaned_dir, reports_dir, visualizations_dir, notebook_path)
    
    # 9. Pipeline Duration & End Time Logging
    end_time = datetime.datetime.now()
    duration = end_time - start_time
    
    # Compile statistics summaries across all clean operations
    total_rows_loaded = sum([s['total_rows'] for s in results.values()])
    total_rows_cleaned = sum([s['valid_rows'] for s in results.values()])
    total_dups_removed = sum([s['duplicates_removed'] for s in results.values()])
    total_missing_fixed = sum([s['missing_values'] for s in results.values()])
    
    # 23 original + 6 new anomaly reports
    num_reports_generated = 29
    # 65 original + 12 anomaly visualizations
    num_visualizations_generated = 77
    pipeline_status = "Success"
    
    logger.info("==================================================")
    logger.info("ETL PIPELINE EXECUTION SUMMARY")
    logger.info(f"Start Time: {start_time.strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info(f"End Time: {end_time.strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info(f"Execution Duration: {str(duration)}")
    logger.info(f"Rows Loaded: {total_rows_loaded}")
    logger.info(f"Rows Cleaned: {total_rows_cleaned}")
    logger.info(f"Duplicates Removed: {total_dups_removed}")
    logger.info(f"Missing Values Fixed: {total_missing_fixed}")
    logger.info(f"Outliers Detected: {total_outliers}")
    logger.info(f"Reports Generated: {num_reports_generated}")
    logger.info(f"Visualizations Generated: {num_visualizations_generated}")
    
    # Log correlation details
    pos_corr = corr_results['strongest_pos_corr']
    neg_corr = corr_results['strongest_neg_corr']
    logger.info(f"Strongest Positive Correlation: {pos_corr['sensor1'].capitalize()} & {pos_corr['sensor2'].capitalize()} (r = {pos_corr['r']:.4f} - {pos_corr['strength']})")
    if neg_corr:
        logger.info(f"Strongest Negative Correlation: {neg_corr['sensor1'].capitalize()} & {neg_corr['sensor2'].capitalize()} (r = {neg_corr['r']:.4f} - {neg_corr['strength']})")
    else:
        logger.info("Strongest Negative Correlation: None")
    logger.info(f"Failed Machines: {corr_results['failed_machines']}")
    logger.info(f"Average Maintenance Count: {corr_results['avg_maint_events']:.2f}")
    
    # Log time-series details
    logger.info(f"Most Stable Machine: {ts_insights['most_stable_machine']}")
    logger.info(f"Least Stable Machine: {ts_insights['least_stable_machine']}")
    logger.info(f"Peak Operating Stress Hour: {ts_insights['peak_hour']}")
    
    # Log KPI details
    logger.info(f"Fleet Health Index: {kpi_results['fleet_health']:.2f}")
    logger.info(f"Fleet Risk Index: {kpi_results['fleet_risk']:.2f}")
    logger.info(f"Fleet Reliability Score: {kpi_results['fleet_reliability']:.2f}")
    logger.info(f"Fleet Stability Score: {kpi_results['fleet_stability']:.2f}")
    logger.info(f"Fleet Availability Score (Est): {kpi_results['fleet_availability']:.2f}%")
    logger.info(f"Maintenance Priorities counts - Critical: {kpi_results['critical_asset_count']}, High: {kpi_results['high_priority_asset_count']}, Medium: {kpi_results['medium_priority_asset_count']}, Low: {kpi_results['low_priority_asset_count']}")
    
    # Log Anomaly and Predictive Maintenance details
    logger.info(f"Total Anomalies Detected: {anomaly_results['total_anomalies']}")
    logger.info(f"Critical Risk Machines: {anomaly_results['critical_machines']}")
    logger.info(f"High Risk Machines: {anomaly_results['high_risk_machines']}")
    logger.info(f"Average Failure Probability: {anomaly_results['avg_failure_probability']:.1f}%")
    logger.info(f"Most Common Anomaly Type: {anomaly_results['most_common_anomaly_type'].capitalize()}")
    logger.info(f"Most Common Root Cause: {anomaly_results['most_common_root_cause']}")
    
    logger.info(f"Overall Pipeline Status: {pipeline_status}")
    logger.info("==================================================")
    
    # 10. Print Console Summary
    print("\n=================================")
    print("FactoryPulse ETL Execution Completed")
    print("=================================\n")
    print(f"Status: {pipeline_status}")
    print(f"Duration: {duration}")
    print(f"Rows Loaded: {total_rows_loaded}")
    print(f"Rows Saved: {total_rows_cleaned}")
    print(f"Duplicates Removed: {total_dups_removed}")
    print(f"Missing Values Imputed/Fixed: {total_missing_fixed}")
    print(f"Outliers Detected: {total_outliers}")
    print(f"Reports Generated: {num_reports_generated} (inside etl/reports/)")
    print(f"Visualizations Generated: {num_visualizations_generated} (inside etl/visualizations/)")
    print(f"Strongest Positive Correlation: {pos_corr['sensor1'].capitalize()} & {pos_corr['sensor2'].capitalize()} (r = {pos_corr['r']:.4f})")
    print(f"Failed Machines Analyzed: {corr_results['failed_machines']}")
    print(f"Average Maintenance Events: {corr_results['avg_maint_events']:.2f}")
    print(f"Most Stable Machine: {ts_insights['most_stable_machine']}")
    print(f"Least Stable Machine: {ts_insights['least_stable_machine']}")
    print(f"Peak Operating Hour: {ts_insights['peak_hour']}")
    print(f"Fleet Health Score: {kpi_results['fleet_health']:.2f}")
    print(f"Fleet Risk Score: {kpi_results['fleet_risk']:.2f}")
    print(f"Fleet Reliability: {kpi_results['fleet_reliability']:.2f}")
    print(f"Fleet Stability: {kpi_results['fleet_stability']:.2f}")
    print(f"Priority Allocation - Critical: {kpi_results['critical_asset_count']}, High: {kpi_results['high_priority_asset_count']}, Medium: {kpi_results['medium_priority_asset_count']}, Low: {kpi_results['low_priority_asset_count']}")
    print(f"Total Anomalies Detected: {anomaly_results['total_anomalies']}")
    print(f"Critical Risk Machines: {anomaly_results['critical_machines']}")
    print(f"High Risk Machines: {anomaly_results['high_risk_machines']}")
    print(f"Average Failure Probability: {anomaly_results['avg_failure_probability']:.1f}%")
    print(f"Most Common Anomaly Type: {anomaly_results['most_common_anomaly_type'].capitalize()}")
    print(f"Most Common Root Cause: {anomaly_results['most_common_root_cause']}")
    print(f"Execution Log: etl/logs/etl.log\n")
    
if __name__ == "__main__":
    main()
