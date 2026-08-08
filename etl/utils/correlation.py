import os
import json
import datetime
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use('Agg')  # Headless backend
import matplotlib.pyplot as plt
from etl.utils.logger import logger

# Professional Color Palette
PRIMARY_COLOR = '#1f77b4'  # Steel Blue
ACCENT_COLOR = '#ff7f0e'   # Safety Orange
SUCCESS_COLOR = '#2ca02c'  # Forest Green
DANGER_COLOR = '#d62728'   # Crimson
MUTED_COLOR = '#7f7f7f'    # Grey

def classify_correlation(r):
    """
    Classifies the strength of a correlation coefficient (r).
    """
    abs_r = abs(r)
    if abs_r >= 0.8:
        return "Very Strong"
    elif abs_r >= 0.6:
        return "Strong"
    elif abs_r >= 0.4:
        return "Moderate"
    elif abs_r >= 0.2:
        return "Weak"
    else:
        return "Very Weak"

def load_cleaned_datasets(cleaned_dir):
    """
    Loads all 5 cleaned datasets from the cleaned directory.
    """
    logger.info(f"Loading cleaned datasets from {cleaned_dir}...")
    
    machines = pd.read_csv(os.path.join(cleaned_dir, "machines_cleaned.csv"))
    telemetry = pd.read_csv(os.path.join(cleaned_dir, "telemetry_cleaned.csv"))
    maintenance = pd.read_csv(os.path.join(cleaned_dir, "maintenance_cleaned.csv"))
    failures = pd.read_csv(os.path.join(cleaned_dir, "failures_cleaned.csv"))
    errors = pd.read_csv(os.path.join(cleaned_dir, "errors_cleaned.csv"))
    
    # Parse datetimes
    telemetry['parsed_datetime'] = pd.to_datetime(telemetry['datetime'])
    maintenance['parsed_datetime'] = pd.to_datetime(maintenance['datetime'])
    failures['parsed_datetime'] = pd.to_datetime(failures['datetime'])
    errors['parsed_datetime'] = pd.to_datetime(errors['datetime'])
    
    logger.info(f"Loaded: Machines ({len(machines)}), Telemetry ({len(telemetry)}), Maintenance ({len(maintenance)}), Failures ({len(failures)}), Errors ({len(errors)})")
    
    return {
        "machines": machines,
        "telemetry": telemetry,
        "maintenance": maintenance,
        "failures": failures,
        "errors": errors
    }

def analyze_telemetry_correlation(telemetry, reports_dir):
    """
    Computes Pearson and Spearman correlation matrices between telemetry sensors.
    """
    logger.info("Performing telemetry correlation analysis...")
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    pearson_corr = telemetry[sensors].corr(method='pearson')
    spearman_corr = telemetry[sensors].corr(method='spearman')
    
    pearson_path = os.path.join(reports_dir, "correlation_matrix.csv")
    spearman_path = os.path.join(reports_dir, "correlation_matrix_spearman.csv")
    
    pearson_corr.to_csv(pearson_path)
    spearman_corr.to_csv(spearman_path)
    
    logger.info(f"Saved Pearson correlation matrix to {pearson_path}")
    logger.info(f"Saved Spearman correlation matrix to {spearman_path}")
    
    # Identify strong relationships
    findings = {
        "pearson": pearson_corr.to_dict(),
        "spearman": spearman_corr.to_dict(),
        "strongest_positive": None,
        "strongest_negative": None,
        "relationships": []
    }
    
    # Analyze pairs
    max_pos = -1.0
    max_neg = 1.0
    strongest_pos_pair = None
    strongest_neg_pair = None
    
    for i in range(len(sensors)):
        for j in range(i+1, len(sensors)):
            s1, s2 = sensors[i], sensors[j]
            r_pearson = pearson_corr.loc[s1, s2]
            r_spearman = spearman_corr.loc[s1, s2]
            
            strength = classify_correlation(r_pearson)
            
            findings["relationships"].append({
                "sensor1": s1,
                "sensor2": s2,
                "pearson": float(r_pearson),
                "spearman": float(r_spearman),
                "strength": strength
            })
            
            if r_pearson > 0 and r_pearson > max_pos:
                max_pos = r_pearson
                strongest_pos_pair = (s1, s2, r_pearson)
            if r_pearson < 0 and r_pearson < max_neg:
                max_neg = r_pearson
                strongest_neg_pair = (s1, s2, r_pearson)
                
    if strongest_pos_pair:
        findings["strongest_positive"] = {
            "sensor1": strongest_pos_pair[0],
            "sensor2": strongest_pos_pair[1],
            "r": float(strongest_pos_pair[2]),
            "strength": classify_correlation(strongest_pos_pair[2])
        }
    if strongest_neg_pair:
        findings["strongest_negative"] = {
            "sensor1": strongest_neg_pair[0],
            "sensor2": strongest_neg_pair[1],
            "r": float(strongest_neg_pair[2]),
            "strength": classify_correlation(strongest_neg_pair[2])
        }
        
    return findings

def analyze_machine_relationships(telemetry, machines, reports_dir):
    """
    Analyzes relationships between machine age and telemetry.
    """
    logger.info("Performing machine relationship analysis...")
    # Join telemetry with machines
    merged = pd.merge(telemetry, machines, on='machineID')
    
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    results = []
    
    for s in sensors:
        mean_val = float(merged[s].mean())
        median_val = float(merged[s].median())
        std_val = float(merged[s].std())
        r_val = float(merged[['age', s]].corr().iloc[0, 1])
        
        results.append({
            "sensor": s,
            "mean": mean_val,
            "median": median_val,
            "std": std_val,
            "pearson_correlation": r_val,
            "strength": classify_correlation(r_val)
        })
        
    df_results = pd.DataFrame(results)
    output_path = os.path.join(reports_dir, "machine_relationships.csv")
    df_results.to_csv(output_path, index=False)
    logger.info(f"Saved machine relationships to {output_path}")
    
    # Calculate age-grouped stats for insights
    age_groups = merged.groupby('age')[sensors].mean()
    
    # Find model-level stats
    model_stats = merged.groupby('model')[sensors].mean().to_dict()
    
    # Variance of variables
    variances = merged[sensors].var().to_dict()
    highest_var_sensor = max(variances, key=variances.get)
    
    return {
        "summary": results,
        "model_stats": model_stats,
        "highest_variance_sensor": highest_var_sensor,
        "variances": variances
    }

def analyze_failure_relationships(telemetry, failures, reports_dir):
    """
    Analyzes telemetry behavior before failure events and compares machines.
    """
    logger.info("Performing failure relationship analysis...")
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    # 1. Telemetry averages before failure events (24 hours)
    pre_failure_rows = []
    for _, fail_row in failures.iterrows():
        m_id = fail_row['machineID']
        f_time = fail_row['parsed_datetime']
        window_start = f_time - pd.Timedelta(hours=24)
        
        # Filter telemetry for this machine in the window
        window_tel = telemetry[
            (telemetry['machineID'] == m_id) & 
            (telemetry['parsed_datetime'] >= window_start) & 
            (telemetry['parsed_datetime'] <= f_time)
        ]
        if not window_tel.empty:
            pre_failure_rows.append(window_tel)
            
    if pre_failure_rows:
        pre_failure_df = pd.concat(pre_failure_rows)
        pre_failure_avg = pre_failure_df[sensors].mean().to_dict()
    else:
        pre_failure_avg = {s: 0.0 for s in sensors}
        
    # 2. Fleet-wide averages
    fleet_avg = telemetry[sensors].mean().to_dict()
    
    # 3. Compare Machines with failures vs Machines without failures
    failed_machine_ids = set(failures['machineID'].unique())
    all_machine_ids = set(telemetry['machineID'].unique())
    healthy_machine_ids = all_machine_ids - failed_machine_ids
    
    failed_machines_tel = telemetry[telemetry['machineID'].isin(failed_machine_ids)]
    healthy_machines_tel = telemetry[telemetry['machineID'].isin(healthy_machine_ids)]
    
    failed_avg = failed_machines_tel[sensors].mean().to_dict()
    healthy_avg = healthy_machines_tel[sensors].mean().to_dict()
    
    # Calculate percentage differences (Pre-failure vs Fleet-wide)
    pct_diff = {}
    for s in sensors:
        if fleet_avg[s] != 0:
            pct_diff[s] = float(((pre_failure_avg[s] - fleet_avg[s]) / fleet_avg[s]) * 100)
        else:
            pct_diff[s] = 0.0
            
    # Compile failure_analysis.csv
    comparison_data = []
    for s in sensors:
        comparison_data.append({
            "metric": s,
            "avg_24h_pre_failure": float(pre_failure_avg[s]),
            "fleet_wide_avg": float(fleet_avg[s]),
            "percentage_difference_pct": float(pct_diff[s]),
            "avg_failed_machines": float(failed_avg[s]),
            "avg_healthy_machines": float(healthy_avg[s])
        })
        
    df_comparison = pd.DataFrame(comparison_data)
    output_path = os.path.join(reports_dir, "failure_analysis.csv")
    df_comparison.to_csv(output_path, index=False)
    logger.info(f"Saved failure analysis comparison to {output_path}")
    
    return {
        "summary": comparison_data,
        "failed_machine_count": len(failed_machine_ids),
        "healthy_machine_count": len(healthy_machine_ids)
    }

def analyze_maintenance_relationships(maintenance, machines, telemetry, reports_dir):
    """
    Analyzes maintenance history and its relation to age and telemetry.
    """
    logger.info("Performing maintenance relationship analysis...")
    
    # Merge maintenance with machines metadata
    merged_maint = pd.merge(maintenance, machines, on='machineID')
    
    # Maintenance count per machine
    maint_counts = merged_maint.groupby('machineID').size()
    avg_maint_count = float(maint_counts.mean())
    median_maint_count = float(maint_counts.median())
    
    # Average machine age at maintenance
    avg_age_at_maint = float(merged_maint['age'].mean())
    
    # Frequently maintained machines (count >= median)
    frequent_mids = maint_counts[maint_counts >= median_maint_count].index
    
    # Average vibration and pressure of frequently maintained machines
    freq_tel = telemetry[telemetry['machineID'].isin(frequent_mids)]
    avg_vib_freq = float(freq_tel['vibration'].mean())
    avg_pres_freq = float(freq_tel['pressure'].mean())
    
    # Save to maintenance_relationships.csv
    summary_data = {
        "metric": [
            "average_maintenance_count_per_machine",
            "median_maintenance_count_per_machine",
            "average_machine_age_at_maintenance",
            "average_vibration_frequently_maintained",
            "average_pressure_frequently_maintained"
        ],
        "value": [
            avg_maint_count,
            median_maint_count,
            avg_age_at_maint,
            avg_vib_freq,
            avg_pres_freq
        ]
    }
    df_summary = pd.DataFrame(summary_data)
    output_path = os.path.join(reports_dir, "maintenance_relationships.csv")
    df_summary.to_csv(output_path, index=False)
    logger.info(f"Saved maintenance relationships to {output_path}")
    
    return {
        "summary": summary_data,
        "maint_counts_per_machine": maint_counts.to_dict()
    }

def analyze_error_relationships(errors, failures, machines, reports_dir):
    """
    Analyzes error distributions, frequencies, and relationship to failures.
    """
    logger.info("Performing error relationship analysis...")
    
    # 1. Error frequency
    err_freq = errors['errorID'].value_counts()
    
    # 2. Error distribution by machine (stats)
    err_per_mach = errors.groupby('machineID').size()
    mean_err_mach = float(err_per_mach.mean())
    median_err_mach = float(err_per_mach.median())
    std_err_mach = float(err_per_mach.std())
    
    # 3. Error distribution by model
    merged_err = pd.merge(errors, machines, on='machineID')
    err_by_model = merged_err.groupby('model').size().to_dict()
    
    # 4. Errors occurring before failures (within 24 hours)
    pre_fail_errors = []
    for _, fail_row in failures.iterrows():
        m_id = fail_row['machineID']
        f_time = fail_row['parsed_datetime']
        window_start = f_time - pd.Timedelta(hours=24)
        
        window_err = errors[
            (errors['machineID'] == m_id) &
            (errors['parsed_datetime'] >= window_start) &
            (errors['parsed_datetime'] <= f_time)
        ]
        if not window_err.empty:
            pre_fail_errors.append(window_err)
            
    if pre_fail_errors:
        pre_fail_err_df = pd.concat(pre_fail_errors)
        errors_before_failures = pre_fail_err_df['errorID'].value_counts().to_dict()
    else:
        errors_before_failures = {}
        
    # Standardize output error types (e.g. error1 to error5)
    all_errors = ['error1', 'error2', 'error3', 'error4', 'error5']
    
    # Save error relationships to error_relationships.csv
    csv_rows = []
    
    # Frequency
    for err in all_errors:
        csv_rows.append({
            "category": "error_frequency",
            "metric_name": err,
            "value": float(err_freq.get(err, 0))
        })
        
    # By Model
    for model in sorted(list(machines['model'].unique())):
        csv_rows.append({
            "category": "errors_by_model",
            "metric_name": model,
            "value": float(err_by_model.get(model, 0))
        })
        
    # Before Failures
    for err in all_errors:
        csv_rows.append({
            "category": "errors_before_failures_24h",
            "metric_name": f"{err}_before_failure",
            "value": float(errors_before_failures.get(err, 0))
        })
        
    # Machine Stats
    csv_rows.append({"category": "machine_stats", "metric_name": "mean_errors_per_machine", "value": mean_err_mach})
    csv_rows.append({"category": "machine_stats", "metric_name": "median_errors_per_machine", "value": median_err_mach})
    csv_rows.append({"category": "machine_stats", "metric_name": "std_errors_per_machine", "value": std_err_mach})
    
    df_err = pd.DataFrame(csv_rows)
    output_path = os.path.join(reports_dir, "error_relationships.csv")
    df_err.to_csv(output_path, index=False)
    logger.info(f"Saved error relationships to {output_path}")
    
    return {
        "frequency": err_freq.to_dict(),
        "by_model": err_by_model,
        "before_failures": errors_before_failures,
        "machine_stats": {
            "mean": mean_err_mach,
            "median": median_err_mach,
            "std": std_err_mach
        }
    }

def generate_visualizations(data, viz_dir):
    """
    Generates the 10 required high-quality plots for correlation and relationship analysis.
    """
    logger.info("Generating correlation and relationship visualizations...")
    os.makedirs(viz_dir, exist_ok=True)
    
    telemetry = data["telemetry"]
    machines = data["machines"]
    failures = data["failures"]
    errors = data["errors"]
    maintenance = data["maintenance"]
    
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    # Downsample telemetry for scatter plots to keep them fast and lightweight (5000 random rows)
    np.random.seed(42)
    sample_size = min(len(telemetry), 5000)
    tel_sample = telemetry.sample(n=sample_size, random_state=42).copy()
    
    # 1. Pearson Correlation Heatmap
    corr_p = telemetry[sensors].corr(method='pearson')
    fig, ax = plt.subplots(figsize=(7, 6))
    im = ax.imshow(corr_p.values, cmap='coolwarm', vmin=-1, vmax=1)
    ax.set_xticks(np.arange(len(sensors)))
    ax.set_yticks(np.arange(len(sensors)))
    ax.set_xticklabels([s.capitalize() for s in sensors], fontsize=11)
    ax.set_yticklabels([s.capitalize() for s in sensors], fontsize=11)
    plt.setp(ax.get_xticklabels(), rotation=45, ha="right", rotation_mode="anchor")
    for i in range(len(sensors)):
        for j in range(len(sensors)):
            val = corr_p.iloc[i, j]
            ax.text(j, i, f"{val:.3f}\n({classify_correlation(val)})",
                    ha="center", va="center", color="black" if abs(val) < 0.5 else "white",
                    fontsize=9, fontweight='bold')
    ax.set_title("Telemetry Pearson Correlation Matrix", fontsize=13, fontweight='bold', pad=15)
    fig.colorbar(im, ax=ax, label='Pearson Coefficient')
    fig.tight_layout()
    plt.grid(False)
    plt.savefig(os.path.join(viz_dir, 'correlation_matrix_heatmap.png'), dpi=150)
    plt.close()
    
    # 2. Spearman Correlation Heatmap
    corr_s = telemetry[sensors].corr(method='spearman')
    fig, ax = plt.subplots(figsize=(7, 6))
    im = ax.imshow(corr_s.values, cmap='coolwarm', vmin=-1, vmax=1)
    ax.set_xticks(np.arange(len(sensors)))
    ax.set_yticks(np.arange(len(sensors)))
    ax.set_xticklabels([s.capitalize() for s in sensors], fontsize=11)
    ax.set_yticklabels([s.capitalize() for s in sensors], fontsize=11)
    plt.setp(ax.get_xticklabels(), rotation=45, ha="right", rotation_mode="anchor")
    for i in range(len(sensors)):
        for j in range(len(sensors)):
            val = corr_s.iloc[i, j]
            ax.text(j, i, f"{val:.3f}\n({classify_correlation(val)})",
                    ha="center", va="center", color="black" if abs(val) < 0.5 else "white",
                    fontsize=9, fontweight='bold')
    ax.set_title("Telemetry Spearman Correlation Matrix", fontsize=13, fontweight='bold', pad=15)
    fig.colorbar(im, ax=ax, label='Spearman Coefficient')
    fig.tight_layout()
    plt.grid(False)
    plt.savefig(os.path.join(viz_dir, 'correlation_matrix_spearman_heatmap.png'), dpi=150)
    plt.close()
    
    # 3. Scatter Plot: Voltage vs Pressure
    plt.figure(figsize=(8, 6))
    plt.scatter(tel_sample['volt'], tel_sample['pressure'], color=PRIMARY_COLOR, alpha=0.5, edgecolor='none', s=10)
    r_val = corr_p.loc['volt', 'pressure']
    plt.title(f"Telemetry: Voltage vs Pressure (r = {r_val:.3f} - {classify_correlation(r_val)})", fontsize=12, fontweight='bold')
    plt.xlabel("Voltage (V)", fontsize=11)
    plt.ylabel("Pressure (psi)", fontsize=11)
    plt.grid(True, linestyle='--', alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join(viz_dir, 'scatter_volt_vs_pressure.png'), dpi=150)
    plt.close()
    
    # 4. Scatter Plot: Rotation vs Vibration
    plt.figure(figsize=(8, 6))
    plt.scatter(tel_sample['rotate'], tel_sample['vibration'], color=ACCENT_COLOR, alpha=0.5, edgecolor='none', s=10)
    r_val = corr_p.loc['rotate', 'vibration']
    plt.title(f"Telemetry: Rotation vs Vibration (r = {r_val:.3f} - {classify_correlation(r_val)})", fontsize=12, fontweight='bold')
    plt.xlabel("Rotation (RPM)", fontsize=11)
    plt.ylabel("Vibration (mm/s)", fontsize=11)
    plt.grid(True, linestyle='--', alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join(viz_dir, 'scatter_rotate_vs_vibration.png'), dpi=150)
    plt.close()
    
    # 5. Scatter Plot: Machine Age vs Average Vibration
    merged_full = pd.merge(telemetry, machines, on='machineID')
    mach_stats = merged_full.groupby(['machineID', 'age'])['vibration'].mean().reset_index()
    plt.figure(figsize=(8, 6))
    plt.scatter(mach_stats['age'], mach_stats['vibration'], color=SUCCESS_COLOR, s=40, edgecolor='black', alpha=0.8)
    r_age_vib = np.corrcoef(mach_stats['age'], mach_stats['vibration'])[0, 1]
    plt.title(f"Machine Age vs. Average Vibration (r = {r_age_vib:.3f} - {classify_correlation(r_age_vib)})", fontsize=12, fontweight='bold')
    plt.xlabel("Machine Age (years)", fontsize=11)
    plt.ylabel("Average Vibration (mm/s)", fontsize=11)
    plt.grid(True, linestyle='--', alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join(viz_dir, 'scatter_age_vs_avg_vibration.png'), dpi=150)
    plt.close()
    
    # 6. Scatter Plot: Machine Age vs Maintenance Count
    maint_counts = maintenance.groupby('machineID').size().reset_index(name='maint_count')
    mach_maint = pd.merge(maint_counts, machines, on='machineID')
    plt.figure(figsize=(8, 6))
    plt.scatter(mach_maint['age'], mach_maint['maint_count'], color=DANGER_COLOR, s=40, edgecolor='black', alpha=0.8)
    r_age_maint = np.corrcoef(mach_maint['age'], mach_maint['maint_count'])[0, 1]
    plt.title(f"Machine Age vs. Maintenance Count (r = {r_age_maint:.3f} - {classify_correlation(r_age_maint)})", fontsize=12, fontweight='bold')
    plt.xlabel("Machine Age (years)", fontsize=11)
    plt.ylabel("Maintenance Count", fontsize=11)
    plt.grid(True, linestyle='--', alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join(viz_dir, 'scatter_age_vs_maintenance_count.png'), dpi=150)
    plt.close()
    
    # 7. Box Plot: Vibration grouped by Machine Model
    box_sample_size = min(len(merged_full), 50000)
    box_sample = merged_full.sample(n=box_sample_size, random_state=42)
    models = sorted(list(machines['model'].unique()))
    
    plt.figure(figsize=(8, 6))
    vib_data = [box_sample[box_sample['model'] == m]['vibration'] for m in models]
    plt.boxplot(vib_data, patch_artist=True,
                boxprops=dict(facecolor=PRIMARY_COLOR, alpha=0.7),
                medianprops=dict(color='black', linewidth=1.5))
    plt.xticks(range(1, len(models) + 1), models)
    plt.title("Telemetry Vibration Distribution by Machine Model", fontsize=12, fontweight='bold')
    plt.xlabel("Machine Model", fontsize=11)
    plt.ylabel("Vibration (mm/s)", fontsize=11)
    plt.grid(True, linestyle='--', alpha=0.5, axis='y')
    plt.tight_layout()
    plt.savefig(os.path.join(viz_dir, 'boxplot_vibration_by_model.png'), dpi=150)
    plt.close()
    
    # 8. Box Plot: Pressure grouped by Machine Model
    plt.figure(figsize=(8, 6))
    pres_data = [box_sample[box_sample['model'] == m]['pressure'] for m in models]
    plt.boxplot(pres_data, patch_artist=True,
                boxprops=dict(facecolor=SUCCESS_COLOR, alpha=0.7),
                medianprops=dict(color='black', linewidth=1.5))
    plt.xticks(range(1, len(models) + 1), models)
    plt.title("Telemetry Pressure Distribution by Machine Model", fontsize=12, fontweight='bold')
    plt.xlabel("Machine Model", fontsize=11)
    plt.ylabel("Pressure (psi)", fontsize=11)
    plt.grid(True, linestyle='--', alpha=0.5, axis='y')
    plt.tight_layout()
    plt.savefig(os.path.join(viz_dir, 'boxplot_pressure_by_model.png'), dpi=150)
    plt.close()
    
    # 9. Bar Chart: Failure Count by Machine Model
    merged_failures = pd.merge(failures, machines, on='machineID')
    fail_counts = merged_failures.groupby('model').size().reindex(models, fill_value=0)
    plt.figure(figsize=(8, 5))
    plt.bar(fail_counts.index, fail_counts.values, color=DANGER_COLOR, alpha=0.8, edgecolor='black', width=0.5)
    plt.title("Total Failures by Machine Model", fontsize=12, fontweight='bold')
    plt.xlabel("Machine Model", fontsize=11)
    plt.ylabel("Failure Count", fontsize=11)
    plt.grid(True, linestyle='--', alpha=0.3, axis='y')
    for idx, val in enumerate(fail_counts.values):
        plt.text(idx, val + 2, str(val), ha='center', va='bottom', fontweight='bold')
    plt.tight_layout()
    plt.savefig(os.path.join(viz_dir, 'bar_failures_by_model.png'), dpi=150)
    plt.close()
    
    # 10. Bar Chart: Error Count by Machine Model
    merged_errors = pd.merge(errors, machines, on='machineID')
    err_counts = merged_errors.groupby('model').size().reindex(models, fill_value=0)
    plt.figure(figsize=(8, 5))
    plt.bar(err_counts.index, err_counts.values, color=ACCENT_COLOR, alpha=0.8, edgecolor='black', width=0.5)
    plt.title("Total Errors by Machine Model", fontsize=12, fontweight='bold')
    plt.xlabel("Machine Model", fontsize=11)
    plt.ylabel("Error Count", fontsize=11)
    plt.grid(True, linestyle='--', alpha=0.3, axis='y')
    for idx, val in enumerate(err_counts.values):
        plt.text(idx, val + 15, str(val), ha='center', va='bottom', fontweight='bold')
    plt.tight_layout()
    plt.savefig(os.path.join(viz_dir, 'bar_errors_by_model.png'), dpi=150)
    plt.close()
    
    logger.info("Successfully generated all 10 visualizations.")

def make_json_serializable(obj):
    """
    Recursively converts numpy types to standard Python serializable types.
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
        return obj

def generate_insights_reports(metrics, reports_dir):
    """
    Generates automated insights:
    - reports/correlation_insights.md (business language, managers suitable)
    - reports/correlation_summary.json (machine readable)
    """
    logger.info("Generating automated insights reports...")
    
    telemetry_corr = metrics["telemetry"]
    machine_rel = metrics["machine"]
    failure_rel = metrics["failures"]
    maint_rel = metrics["maintenance"]
    error_rel = metrics["errors"]
    
    # Load raw assets details for insights
    machines = metrics["raw_data"]["machines"]
    failures = metrics["raw_data"]["failures"]
    errors = metrics["raw_data"]["errors"]
    maintenance = metrics["raw_data"]["maintenance"]
    telemetry = metrics["raw_data"]["telemetry"]
    
    # Extra calculations for reports
    # Oldest machine model
    oldest_model_row = machines.loc[machines['age'].idxmax()]
    oldest_model = oldest_model_row['model']
    oldest_age = oldest_model_row['age']
    
    # Youngest machine model
    youngest_model_row = machines.loc[machines['age'].idxmin()]
    youngest_model = youngest_model_row['model']
    youngest_age = youngest_model_row['age']
    
    # Model with highest vibration
    model_vibration = machine_rel["model_stats"]["vibration"]
    highest_vib_model = max(model_vibration, key=model_vibration.get)
    highest_vib_model_val = model_vibration[highest_vib_model]
    
    # Model with highest failure count
    merged_failures = pd.merge(failures, machines, on='machineID')
    fail_counts = merged_failures.groupby('model').size()
    highest_fail_model = fail_counts.idxmax() if not fail_counts.empty else "N/A"
    highest_fail_model_val = fail_counts.max() if not fail_counts.empty else 0
    
    # Business recommendations based on findings
    recommendations = []
    
    # 1. Telemetry correlations (generally weak in this dataset, but check if vibration correlates with failure/errors)
    # Check failure analysis differences
    vibration_pct_diff = 0.0
    for row in failure_rel["summary"]:
        if row["metric"] == "vibration":
            vibration_pct_diff = row["percentage_difference_pct"]
            
    if vibration_pct_diff > 10.0:
        recommendations.append(
            f"**Implement Vibration-based Trigger Alerts**: Vibration shows a `{vibration_pct_diff:.1f}%` increase in the 24 hours prior to failure events compared to fleet averages. "
            f"Set real-time alerts for machines displaying vibration readings exceeding standard operating thresholds."
        )
    else:
        recommendations.append(
            "**Establish Dynamic Vibration Baseline alerts**: Although overall vibration correlation is moderate, individual machines experience spikes prior to failure. "
            "Implement anomalous deviation alarms rather than fixed thresholds."
        )
        
    voltage_pct_diff = 0.0
    for row in failure_rel["summary"]:
        if row["metric"] == "volt":
            voltage_pct_diff = row["percentage_difference_pct"]
            
    if voltage_pct_diff > 5.0:
        recommendations.append(
            f"**Voltage Anomaly Investigation**: Voltage levels increase by `{voltage_pct_diff:.1f}%` right before failure events. "
            f"This suggests power surges or electrical strain. Inspect power supply lines and electrical regulators during routine maintenance."
        )
        
    # 2. Error occurrences before failures recommendation
    top_pre_fail_err = max(error_rel["before_failures"], key=error_rel["before_failures"].get) if error_rel["before_failures"] else "None"
    if top_pre_fail_err != "None":
        recommendations.append(
            f"**Prioritize Error `{top_pre_fail_err.upper()}` Responses**: Error `{top_pre_fail_err.upper()}` was the most frequent error occurring within the 24-hour window before failures. "
            f"Treat this error as a critical predictive warning. Update maintenance protocols to flag this error for immediate diagnostic inspection."
        )
        
    # 3. Model failures recommendation
    recommendations.append(
        f"**Target Model `{highest_fail_model.upper()}` for Preventive Maintenance Overhauls**: Model `{highest_fail_model.upper()}` recorded the highest failure count ({highest_fail_model_val} failures). "
        f"Schedule focused maintenance reviews and component audits for Model `{highest_fail_model.upper()}` machines."
    )
    
    # 4. Age vs vibration recommendation
    r_age_vib = float(pd.DataFrame(machine_rel["summary"]).loc[pd.DataFrame(machine_rel["summary"])["sensor"] == "vibration", "pearson_correlation"].values[0])
    if r_age_vib > 0.1:
        recommendations.append(
            f"**Age-based Vibration Dampening Audit**: Machine age has a positive correlation (`r = {r_age_vib:.3f}`) with vibration. "
            f"Older assets naturally suffer from wear and structural looseness. Schedule vibration dampener replacements for machines older than 15 years."
        )
    else:
        recommendations.append(
            "**Perform Fleet-Wide Asset Calibrations**: Telemetry sensors demonstrate weak correlation with machine age, indicating that failures and sensor wear are distributed evenly. "
            "Maintain consistent calibration intervals across all machine ages."
        )
        
    # Create Markdown report
    md_path = os.path.join(reports_dir, "correlation_insights.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("# FactoryPulse Predictive Maintenance: Correlation & Relationship Insights\n\n")
        f.write("This report provides an automated analysis of key relationships between telemetry, machines metadata, errors, maintenance, and failure events.\n\n")
        
        f.write("## 1. Correlation Analysis Summary\n")
        f.write("### Telemetry Sensor Correlation (Pearson vs Spearman)\n")
        f.write("Comparing linear (Pearson) and monotonic (Spearman) relationships between voltage, rotation, pressure, and vibration:\n\n")
        
        f.write("| Sensor Pair | Pearson r | Strength (Pearson) | Spearman ρ | Strength (Spearman) |\n")
        f.write("|---|---|---|---|---|\n")
        for rel in telemetry_corr["relationships"]:
            f.write(f"| {rel['sensor1'].capitalize()} & {rel['sensor2'].capitalize()} | {rel['pearson']:.4f} | {rel['strength']} | {rel['spearman']:.4f} | {classify_correlation(rel['spearman'])} |\n")
        f.write("\n")
        
        sp = telemetry_corr["strongest_positive"]
        sn = telemetry_corr["strongest_negative"]
        
        if sp:
            f.write(f"- **Strongest Positive Correlation**: `{sp['sensor1'].capitalize()}` and `{sp['sensor2'].capitalize()}` (Pearson `r = {sp['r']:.4f}` - **{sp['strength']}**)\n")
        if sn:
            f.write(f"- **Strongest Negative Correlation**: `{sn['sensor1'].capitalize()}` and `{sn['sensor2'].capitalize()}` (Pearson `r = {sn['r']:.4f}` - **{sn['strength']}**)\n")
            
        f.write(f"- **Highest Variance Sensor**: `{machine_rel['highest_variance_sensor'].capitalize()}` (Variance = `{machine_rel['variances'][machine_rel['highest_variance_sensor']]:.2f}`)\n\n")
        
        f.write("## 2. Asset Profile & Telemetry Relationships\n")
        f.write("Analyzing telemetry statistics and their correlation with machine age:\n\n")
        f.write("| Telemetry Metric | Mean | Median | Std Dev | Pearson r (with Age) | Relationship Strength |\n")
        f.write("|---|---|---|---|---|---|\n")
        for row in machine_rel["summary"]:
            f.write(f"| {row['sensor'].capitalize()} | {row['mean']:.2f} | {row['median']:.2f} | {row['std']:.2f} | {row['pearson_correlation']:.4f} | {row['strength']} |\n")
        f.write("\n")
        f.write(f"- **Oldest Machine Model**: `{oldest_model.upper()}` (Age: `{oldest_age}` years)\n")
        f.write(f"- **Youngest Machine Model**: `{youngest_model.upper()}` (Age: `{youngest_age}` years)\n")
        f.write(f"- **Machine Model with Highest Avg Vibration**: `{highest_vib_model.upper()}` (`{highest_vib_model_val:.2f}` mm/s)\n\n")
        
        f.write("## 3. Failure Precursor Analysis\n")
        f.write("Comparing telemetry averages in the **24 hours leading up to failure events** against fleet-wide baselines and machine groups:\n\n")
        
        f.write("| Telemetry Sensor | Avg 24h Pre-Failure | Fleet Baseline | % Difference | Failed Machines Avg | Healthy Machines Avg |\n")
        f.write("|---|---|---|---|---|---|\n")
        for row in failure_rel["summary"]:
            diff_sign = "+" if row['percentage_difference_pct'] > 0 else ""
            f.write(f"| {row['metric'].capitalize()} | {row['avg_24h_pre_failure']:.2f} | {row['fleet_wide_avg']:.2f} | {diff_sign}{row['percentage_difference_pct']:.2f}% | {row['avg_failed_machines']:.2f} | {row['avg_healthy_machines']:.2f} |\n")
        f.write("\n")
        f.write(f"- **Machines with Failures**: `{failure_rel['failed_machine_count']}` machines\n")
        f.write(f"- **Machines without Failures (Healthy)**: `{failure_rel['healthy_machine_count']}` machines\n\n")
        
        f.write("## 4. Maintenance History Analysis\n")
        f.write("Evaluating maintenance patterns and physical sensor readings for frequently maintained machines:\n\n")
        m_vals = maint_rel["summary"]["value"]
        f.write(f"- **Average Maintenance Events per Machine**: `{m_vals[0]:.2f}` events\n")
        f.write(f"- **Median Maintenance Events per Machine**: `{m_vals[1]:.2f}` events\n")
        f.write(f"- **Average Machine Age at Maintenance**: `{m_vals[2]:.2f}` years old\n")
        f.write(f"- **Average Vibration of Frequently Maintained Machines**: `{m_vals[3]:.2f}` mm/s\n")
        f.write(f"- **Average Pressure of Frequently Maintained Machines**: `{m_vals[4]:.2f}` psi\n\n")
        
        f.write("## 5. Error Precursor Analysis\n")
        f.write("Analyzing error frequencies and errors occurring within 24 hours prior to failures:\n\n")
        f.write("### Error Distribution by Machine Model\n")
        for m, count in sorted(error_rel["by_model"].items()):
            f.write(f"- Model `{m.upper()}`: `{count}` total errors\n")
        f.write("\n### Errors Occurring within 24 Hours of Failures\n")
        if error_rel["before_failures"]:
            f.write("| Error ID | Pre-Failure Count |\n")
            f.write("|---|---|\n")
            for err, count in sorted(error_rel["before_failures"].items()):
                f.write(f"| `{err.upper()}` | {count} |\n")
        else:
            f.write("*No errors recorded in pre-failure windows.*\n")
        f.write("\n")
        
        f.write("## 6. Business Recommendations\n")
        f.write("Based on the relationships and statistics discovered in this analysis, we recommend the following maintenance operations:\n\n")
        for rec in recommendations:
            f.write(f"- {rec}\n")
            
    logger.info(f"Saved Markdown insights report to {md_path}")
    
    # Create JSON report
    json_path = os.path.join(reports_dir, "correlation_summary.json")
    
    summary_report = {
        "generated_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "telemetry_correlation": telemetry_corr,
        "machine_relationships": machine_rel["summary"],
        "model_vibration_averages": model_vibration,
        "highest_variance_sensor": machine_rel["highest_variance_sensor"],
        "variances": machine_rel["variances"],
        "failure_analysis": failure_rel["summary"],
        "failed_machine_count": failure_rel["failed_machine_count"],
        "healthy_machine_count": failure_rel["healthy_machine_count"],
        "maintenance_relationships": {
            "avg_maint_count": maint_rel["summary"]["value"][0],
            "median_maint_count": maint_rel["summary"]["value"][1],
            "avg_age_at_maint": maint_rel["summary"]["value"][2],
            "avg_vib_frequently_maintained": maint_rel["summary"]["value"][3],
            "avg_pres_frequently_maintained": maint_rel["summary"]["value"][4]
        },
        "error_relationships": {
            "overall_frequencies": error_rel["frequency"],
            "by_model": error_rel["by_model"],
            "pre_failure_24h_counts": error_rel["before_failures"],
            "machine_stats": error_rel["machine_stats"]
        },
        "key_findings": {
            "oldest_model": oldest_model,
            "oldest_age": oldest_age,
            "youngest_model": youngest_model,
            "youngest_age": youngest_age,
            "highest_vibration_model": highest_vib_model,
            "highest_vibration_value": highest_vib_model_val,
            "highest_failure_model": highest_fail_model,
            "highest_failure_count": highest_fail_model_val
        },
        "business_recommendations": [rec.replace("**", "") for rec in recommendations]
    }
    
    summary_report = make_json_serializable(summary_report)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary_report, f, indent=4)
    logger.info(f"Saved JSON correlation summary report to {json_path}")

def update_exploratory_notebook(notebook_path):
    """
    Programmatically appends the "Correlation & Relationship Analysis" section
    and necessary code/visualizations to the exploratory Jupyter Notebook.
    """
    logger.info(f"Updating exploratory notebook at {notebook_path}...")
    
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
            if "# Correlation & Relationship Analysis" in source_text or "## 12. Correlation & Relationship Analysis" in source_text:
                has_section = True
                break
                
    if has_section:
        logger.info("Jupyter Notebook already contains the Correlation & Relationship Analysis section. Skipping append.")
        return
        
    # New cells to append
    new_cells = [
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "## 12. Correlation & Relationship Analysis\n",
                "\n",
                "This section is automatically appended by the ETL pipeline. It loads the generated correlation reports, displays summary metrics, plots correlation heatmaps, and highlights relationships between telemetry variables, failures, maintenance counts, age, and models."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "# 1. Load generated correlation reports\n",
                "import os\n",
                "import pandas as pd\n",
                "import json\n",
                "import matplotlib.pyplot as plt\n",
                "\n",
                "reports_dir = '../reports'\n",
                "viz_dir = '../visualizations/correlation'\n",
                "\n",
                "corr_p = pd.read_csv(os.path.join(reports_dir, 'correlation_matrix.csv'), index_col=0)\n",
                "corr_s = pd.read_csv(os.path.join(reports_dir, 'correlation_matrix_spearman.csv'), index_col=0)\n",
                "mach_rel = pd.read_csv(os.path.join(reports_dir, 'machine_relationships.csv'))\n",
                "fail_rel = pd.read_csv(os.path.join(reports_dir, 'failure_analysis.csv'))\n",
                "maint_rel = pd.read_csv(os.path.join(reports_dir, 'maintenance_relationships.csv'))\n",
                "err_rel = pd.read_csv(os.path.join(reports_dir, 'error_relationships.csv'))\n",
                "\n",
                "print(\"Correlation reports loaded successfully!\")"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Telemetry Correlation Heatmaps (Pearson & Spearman)\n",
                "Let's display both Pearson (linear) and Spearman (rank-based/monotonic) correlation matrices."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "print(\"=== Pearson Correlation Matrix ===\")\n",
                "display(corr_p)\n",
                "print(\"\\n=== Spearman Correlation Matrix ===\")\n",
                "display(corr_s)"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Failure Precursor and Machine Age Relationships\n",
                "Below we review telemetry differences in pre-failure windows and correlations with machine age."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "print(\"=== Machine Age Relationships & Telemetry Correlation ===\")\n",
                "display(mach_rel)\n",
                "print(\"\\n=== Telemetry Averages 24h Pre-Failure vs Fleet averages ===\")\n",
                "display(fail_rel)"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Maintenance and Error Analysis\n",
                "Review maintenance summaries and error frequencies."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "print(\"=== Maintenance Relationships ===\")\n",
                "display(maint_rel)\n",
                "print(\"\\n=== Error Distributions and Counts ===\")\n",
                "display(err_rel)"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Display Key Findings and Business Recommendations\n",
                "Load the JSON report to retrieve key insights and action items."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "with open(os.path.join(reports_dir, 'correlation_summary.json'), 'r') as f:\n",
                "    summary = json.load(f)\n",
                "    \n",
                "print(\"=== Key Asset Findings ===\")\n",
                "for k, v in summary['key_findings'].items():\n",
                "    print(f\"- {k.replace('_', ' ').title()}: {v}\")\n",
                "    \n",
                "print(\"\\n=== Actionable Business Recommendations ===\")\n",
                "for idx, rec in enumerate(summary['business_recommendations']):\n",
                "    print(f\"{idx + 1}. {rec}\")"
            ]
        }
    ]
    
    nb["cells"].extend(new_cells)
    
    try:
        with open(notebook_path, "w", encoding="utf-8") as f:
            json.dump(nb, f, indent=1)
        logger.info("Successfully updated Jupyter Notebook with Correlation & Relationship Analysis section.")
    except Exception as e:
        logger.error(f"Failed to write updated Jupyter Notebook: {e}")

def run_correlation_analysis(cleaned_dir, reports_dir, viz_dir, notebook_path):
    """
    Main entry point for running the correlation and relationship analysis.
    """
    logger.info("Starting Correlation & Relationship Analysis Stage...")
    
    # Create directories
    os.makedirs(reports_dir, exist_ok=True)
    os.makedirs(viz_dir, exist_ok=True)
    
    # 1. Load Cleaned Data
    data = load_cleaned_datasets(cleaned_dir)
    
    # 2. Telemetry Correlations
    telemetry_corr = analyze_telemetry_correlation(data["telemetry"], reports_dir)
    
    # 3. Machine Relationships
    machine_rel = analyze_machine_relationships(data["telemetry"], data["machines"], reports_dir)
    
    # 4. Failure Relationships
    failure_rel = analyze_failure_relationships(data["telemetry"], data["failures"], reports_dir)
    
    # 5. Maintenance Relationships
    maint_rel = analyze_maintenance_relationships(data["maintenance"], data["machines"], data["telemetry"], reports_dir)
    
    # 6. Error Relationships
    error_rel = analyze_error_relationships(data["errors"], data["failures"], data["machines"], reports_dir)
    
    # Compile metrics
    metrics = {
        "telemetry": telemetry_corr,
        "machine": machine_rel,
        "failures": failure_rel,
        "maintenance": maint_rel,
        "errors": error_rel,
        "raw_data": data
    }
    
    # 7. Generate Reports
    generate_insights_reports(metrics, reports_dir)
    
    # 8. Generate Visualizations (10 figures)
    generate_visualizations(data, viz_dir)
    
    # 9. Update Notebook
    update_exploratory_notebook(notebook_path)
    
    logger.info("Correlation & Relationship Analysis completed successfully!")
    
    # Return key stats for main summary
    return {
        "strongest_pos_corr": telemetry_corr["strongest_positive"],
        "strongest_neg_corr": telemetry_corr["strongest_negative"],
        "failed_machines": failure_rel["failed_machine_count"],
        "avg_maint_events": maint_rel["summary"]["value"][0]
    }
