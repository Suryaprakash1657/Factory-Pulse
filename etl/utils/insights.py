import os
import pandas as pd
import numpy as np
import json
from etl.utils.logger import logger

def generate_insights_report(datasets, reports_dir):
    """
    Dynamically generates the insights report at reports/insights.md.
    """
    logger.info("Generating insights report...")
    
    # Ensure reports directory exists
    os.makedirs(reports_dir, exist_ok=True)
    
    # Load quality score data if exists, otherwise compute placeholder
    dq_path = os.path.join(reports_dir, "data_quality_score.json")
    dq_score = {}
    if os.path.exists(dq_path):
        try:
            with open(dq_path, "r", encoding="utf-8") as f:
                dq_score = json.load(f)
        except Exception as e:
            logger.error(f"Error reading data quality score for insights: {e}")
            
    # Resolve Datasets
    mach_df = datasets.get("Machines")
    tel_df = datasets.get("Telemetry")
    maint_df = datasets.get("Maintenance")
    fail_df = datasets.get("Failures")
    err_df = datasets.get("Errors")
    
    # --------------------------------------------------
    # Gather Metrics
    # --------------------------------------------------
    
    # Machines metrics
    num_machines = 0
    models_list = []
    oldest_mach_id = "N/A"
    oldest_mach_age = "N/A"
    oldest_mach_model = "N/A"
    
    if mach_df is not None and not mach_df.empty:
        num_machines = int(mach_df['machineID'].nunique())
        models_list = sorted(list(mach_df['model'].unique()))
        
        idx_max_age = mach_df['age'].idxmax()
        oldest_row = mach_df.loc[idx_max_age]
        oldest_mach_id = int(oldest_row['machineID'])
        oldest_mach_age = int(oldest_row['age'])
        oldest_mach_model = str(oldest_row['model'])
        
    # Telemetry metrics
    highest_vib_mach = "N/A"
    highest_vib_val = 0.0
    highest_pres_mach = "N/A"
    highest_pres_val = 0.0
    telemetry_corr_observations = "No telemetry correlation calculations available."
    
    if tel_df is not None and not tel_df.empty:
        # Machine with highest average vibration
        vib_avg = tel_df.groupby('machineID')['vibration'].mean()
        highest_vib_mach = int(vib_avg.idxmax())
        highest_vib_val = float(vib_avg.max())
        
        # Machine with highest average pressure
        pres_avg = tel_df.groupby('machineID')['pressure'].mean()
        highest_pres_mach = int(pres_avg.idxmax())
        highest_pres_val = float(pres_avg.max())
        
        # Correlations
        corr_matrix = tel_df[['volt', 'rotate', 'pressure', 'vibration']].corr()
        # Find strongest off-diagonal correlation
        corr_matrix_off = corr_matrix.copy()
        for col in ['volt', 'rotate', 'pressure', 'vibration']:
            corr_matrix_off.loc[col, col] = 0.0
        strongest_pair = corr_matrix_off.abs().unstack().idxmax()
        strongest_val = corr_matrix.loc[strongest_pair[0], strongest_pair[1]]
        
        telemetry_corr_observations = (
            f"The correlation analysis shows that telemetry variables are mostly independent. "
            f"The strongest relationship is between `{strongest_pair[0]}` and `{strongest_pair[1]}` "
            f"with a Pearson correlation coefficient of `{strongest_val:.4f}`."
        )

    # Maintenance metrics
    most_common_maint = "N/A"
    top_maint_machines = []
    if maint_df is not None and not maint_df.empty:
        most_common_maint = str(maint_df['comp'].value_counts().idxmax())
        
        maint_counts = maint_df['machineID'].value_counts()
        for mach_id, cnt in maint_counts.head(5).items():
            top_maint_machines.append((int(mach_id), int(cnt)))
            
    # Failures metrics
    most_common_fail = "N/A"
    top_fail_machines = []
    if fail_df is not None and not fail_df.empty:
        most_common_fail = str(fail_df['failure'].value_counts().idxmax())
        
        fail_counts = fail_df['machineID'].value_counts()
        for mach_id, cnt in fail_counts.head(5).items():
            top_fail_machines.append((int(mach_id), int(cnt)))
            
    # Failure-to-maintenance ratio
    fail_to_maint_ratio = 0.0
    if maint_df is not None and not maint_df.empty and fail_df is not None and not fail_df.empty:
        total_failures = len(fail_df)
        total_maint = len(maint_df)
        fail_to_maint_ratio = float(total_failures / total_maint) if total_maint > 0 else 0.0
        
    # Errors metrics
    most_common_err = "N/A"
    if err_df is not None and not err_df.empty:
        most_common_err = str(err_df['errorID'].value_counts().idxmax())
        
    # --------------------------------------------------
    # Write Markdown Insights Document
    # --------------------------------------------------
    insights_path = os.path.join(reports_dir, "insights.md")
    
    with open(insights_path, "w", encoding="utf-8") as f:
        f.write("# FactoryPulse ETL Predictive Maintenance Insights Report\n\n")
        
        f.write("## 1. Asset Profile Summary\n")
        f.write(f"- **Total Active Machines**: {num_machines}\n")
        f.write(f"- **Machine Models**: {', '.join(models_list)}\n")
        f.write(f"- **Oldest Machine in Fleet**:\n")
        f.write(f"  - **Machine ID**: {oldest_mach_id}\n")
        f.write(f"  - **Model**: {oldest_mach_model}\n")
        f.write(f"  - **Age**: {oldest_mach_age} years old\n\n")
        
        f.write("## 2. Maintenance and Failure Analysis\n")
        f.write(f"- **Most Common Maintenance Component**: `{most_common_maint}`\n")
        f.write(f"- **Most Common Error ID**: `{most_common_err}`\n")
        f.write(f"- **Most Common Failure Type**: `{most_common_fail}`\n")
        f.write(f"- **Failure-to-Maintenance Ratio**: `{fail_to_maint_ratio:.4f}` (Total Failures: {len(fail_df) if fail_df is not None else 0} / Total Maintenance Events: {len(maint_df) if maint_df is not None else 0})\n")
        f.write("  > A lower ratio suggests proactive component replacement. A high ratio indicates components are breaking before planned replacements occur.\n\n")
        
        f.write("### Top 5 Machines with Most Maintenance Events\n")
        if top_maint_machines:
            f.write("| Machine ID | Maintenance Count |\n")
            f.write("|---|---|\n")
            for mach_id, count in top_maint_machines:
                f.write(f"| {mach_id} | {count} |\n")
        else:
            f.write("*No maintenance events recorded.*\n")
        f.write("\n")
        
        f.write("### Top 5 Machines with Most Failures\n")
        if top_fail_machines:
            f.write("| Machine ID | Failure Count |\n")
            f.write("|---|---|\n")
            for mach_id, count in top_fail_machines:
                f.write(f"| {mach_id} | {count} |\n")
        else:
            f.write("*No failures recorded.*\n")
        f.write("\n")
        
        f.write("## 3. Telemetry and Operational Thresholds\n")
        f.write(f"- **Machine with Highest Average Vibration**: Machine **{highest_vib_mach}** with `{highest_vib_val:.4f}` mm/s\n")
        f.write(f"- **Machine with Highest Average Pressure**: Machine **{highest_pres_mach}** with `{highest_pres_val:.4f}` psi\n")
        f.write(f"- **Correlation Analysis Key Discoveries**:\n")
        f.write(f"  - {telemetry_corr_observations}\n\n")
        
        f.write("## 4. Overall Data Quality Metrics Summary\n")
        if dq_score:
            f.write(f"- **Overall Pipeline Data Quality Score**: **{dq_score.get('overall_quality_score', 'N/A')}%**\n")
            f.write(f"- **Completeness Rate**: {dq_score.get('completeness', 'N/A') * 100:.2f}%\n")
            f.write(f"- **Total Duplicate Records Removed**: {dq_score.get('duplicate_records', 0)}\n")
            f.write(f"- **Total Missing Values Fixed (Imputed/Dropped)**: {dq_score.get('missing_values', 0)}\n")
            f.write(f"- **Total Invalid Records Dropped**: {dq_score.get('invalid_values', 0)}\n")
        else:
            f.write("*No data quality summary scores generated.*\n")
            
    logger.info(f"Saved insights report to {insights_path}")
