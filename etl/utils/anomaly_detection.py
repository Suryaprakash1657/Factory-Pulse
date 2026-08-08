# etl/utils/anomaly_detection.py

import os
import json
import datetime
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import etl.config.anomaly_config as config
from etl.utils.logger import logger

def load_anomaly_inputs(cleaned_dir, reports_dir):
    """
    Loads all datasets needed for anomaly detection and risk classification.
    """
    logger.info("Loading inputs for anomaly detection...")
    machines = pd.read_csv(os.path.join(cleaned_dir, "machines_cleaned.csv"))
    telemetry = pd.read_csv(os.path.join(cleaned_dir, "telemetry_cleaned.csv"))
    maintenance = pd.read_csv(os.path.join(cleaned_dir, "maintenance_cleaned.csv"))
    failures = pd.read_csv(os.path.join(cleaned_dir, "failures_cleaned.csv"))
    errors = pd.read_csv(os.path.join(cleaned_dir, "errors_cleaned.csv"))
    
    rolling_health = pd.read_csv(os.path.join(reports_dir, "rolling_health.csv"))
    sensor_drift = pd.read_csv(os.path.join(reports_dir, "sensor_drift.csv"))
    kpi_summary = pd.read_csv(os.path.join(reports_dir, "kpi_summary.csv"))
    
    return {
        "machines": machines,
        "telemetry": telemetry,
        "maintenance": maintenance,
        "failures": failures,
        "errors": errors,
        "rolling_health": rolling_health,
        "sensor_drift": sensor_drift,
        "kpi_summary": kpi_summary
    }

def run_anomaly_detection(cleaned_dir, reports_dir, viz_dir, notebook_path):
    """
    Orchestrates Phase 5.4 - Advanced Anomaly Detection and Risk Identification.
    """
    logger.info("Starting Advanced Anomaly Detection and Risk Identification Phase...")
    
    # 1. Load data
    data = load_anomaly_inputs(cleaned_dir, reports_dir)
    telemetry = data["telemetry"].copy()
    machines = data["machines"]
    maintenance = data["maintenance"]
    failures = data["failures"]
    errors = data["errors"]
    rolling_health = data["rolling_health"]
    sensor_drift = data["sensor_drift"]
    kpi_summary = data["kpi_summary"]
    
    # Parse datetime
    telemetry['parsed_datetime'] = pd.to_datetime(telemetry['datetime'])
    telemetry = telemetry.sort_values(by=['machineID', 'parsed_datetime']).reset_index(drop=True)
    
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    # -------------------------------------------------------------------------
    # Step 1: Pre-calculate rolling stats (rolling mean and rolling std dev)
    # -------------------------------------------------------------------------
    logger.info("Pre-calculating rolling telemetry metrics for window comparisons...")
    grouped = telemetry.groupby('machineID')[sensors]
    roll = grouped.rolling(window=24, min_periods=1)
    
    roll_mean = roll.mean().reset_index(level=0, drop=True)
    roll_std = roll.std().reset_index(level=0, drop=True).fillna(0.0)
    
    # -------------------------------------------------------------------------
    # Step 2: Detection Loop (vectorized operations)
    # -------------------------------------------------------------------------
    logger.info("Analyzing telemetry for statistical, engineering, and spike anomalies...")
    
    anoms_list = []
    
    for s in sensors:
        # 1. Population Statistics per machine with safety noise floor
        mean_s = telemetry.groupby('machineID')[s].transform('mean')
        std_s = np.maximum(telemetry.groupby('machineID')[s].transform('std').fillna(0.0), config.MIN_POPULATION_STD[s])
        z_scores = ((telemetry[s] - mean_s) / std_s).abs()
        
        # 2. IQR Statistics per machine with safety noise floor (optimized lookup)
        q1 = telemetry.groupby('machineID')[s].quantile(0.25)
        q3 = telemetry.groupby('machineID')[s].quantile(0.75)
        q1_s = telemetry['machineID'].map(q1)
        q3_s = telemetry['machineID'].map(q3)
        iqr_s = np.maximum(q3_s - q1_s, config.MIN_IQR[s])
        med = telemetry.groupby('machineID')[s].median()
        median_s = telemetry['machineID'].map(med)
        iqr_deviations = ((telemetry[s] - median_s) / iqr_s).abs()
        
        # 3. Rolling Window Deviations with safety noise floor
        roll_mean_s = roll_mean[s]
        roll_std_s = np.maximum(roll_std[s], config.MIN_ROLLING_STD[s])
        roll_deviations = ((telemetry[s] - roll_mean_s) / roll_std_s).abs()
        
        # 4. Spike Detection (consecutive % change per machine with zero/near-zero handling)
        prev_s = telemetry.groupby('machineID')[s].shift(1)
        pct_change = ((telemetry[s] - prev_s).abs() / np.maximum(prev_s.abs(), 1e-6)) * 100.0
        pct_change = pct_change.fillna(0.0)
        
        # Determine Severity for each method
        # Z-Score Flags
        z_crit = z_scores > config.Z_SCORE_CRITICAL
        z_warn = (z_scores > config.Z_SCORE_WARNING) & (~z_crit)
        
        # IQR Flags
        iqr_crit = iqr_deviations > config.IQR_CRITICAL_MULT
        iqr_warn = (iqr_deviations > config.IQR_WARNING_MULT) & (~iqr_crit)
        
        # Rolling Flags
        roll_crit = roll_deviations > config.ROLLING_CRITICAL_DEV
        roll_warn = (roll_deviations > config.ROLLING_WARNING_DEV) & (~roll_crit)
        
        # Spike Flags
        spike_crit = pct_change > config.SPIKE_THRESHOLDS[s]['critical']
        spike_warn = (pct_change > config.SPIKE_THRESHOLDS[s]['warning']) & (~spike_crit)
        
        # Engineering Violations (Operating Safe Ranges)
        if s == 'volt':
            eng_viol = (telemetry[s] < config.VOLT_MIN) | (telemetry[s] > config.VOLT_MAX)
        elif s == 'rotate':
            eng_viol = (telemetry[s] < config.ROTATE_MIN) | (telemetry[s] > config.ROTATE_MAX)
        elif s == 'pressure':
            eng_viol = (telemetry[s] < config.PRESSURE_MIN) | (telemetry[s] > config.PRESSURE_MAX)
        elif s == 'vibration':
            eng_viol = (telemetry[s] < config.VIBRATION_MIN) | (telemetry[s] > config.VIBRATION_MAX)
            
        # Combine anomalies
        any_anomaly = z_crit | z_warn | iqr_crit | iqr_warn | roll_crit | roll_warn | spike_crit | spike_warn | eng_viol
        
        if any_anomaly.any():
            # Vectorized creation of sensor anomalies DataFrame
            df_s = telemetry[any_anomaly][['datetime', 'machineID', s]].copy()
            df_s['sensor'] = s
            df_s.rename(columns={s: 'value'}, inplace=True)
            
            df_s['z_score'] = z_scores[any_anomaly]
            df_s['z_severity'] = np.select([z_crit[any_anomaly], z_warn[any_anomaly]], ["Critical", "Warning"], default="Normal")
            
            df_s['iqr_deviation'] = iqr_deviations[any_anomaly]
            df_s['iqr_severity'] = np.select([iqr_crit[any_anomaly], iqr_warn[any_anomaly]], ["Critical", "Warning"], default="Normal")
            
            df_s['roll_deviation'] = roll_deviations[any_anomaly]
            df_s['roll_severity'] = np.select([roll_crit[any_anomaly], roll_warn[any_anomaly]], ["Critical", "Warning"], default="Normal")
            
            df_s['spike_pct'] = pct_change[any_anomaly]
            df_s['spike_severity'] = np.select([spike_crit[any_anomaly], spike_warn[any_anomaly]], ["Critical", "Warning"], default="Normal")
            
            df_s['engineering_violation'] = eng_viol[any_anomaly]
            
            # Determine overall severity and score vectorially
            is_critical = z_crit[any_anomaly] | iqr_crit[any_anomaly] | roll_crit[any_anomaly] | spike_crit[any_anomaly] | eng_viol[any_anomaly]
            df_s['severity'] = np.where(is_critical, "Critical", "Warning")
            
            # Score formula based on Z-score deviation
            score_raw = (df_s['z_score'] * 25.0).clip(upper=100.0)
            score_crit = score_raw.clip(lower=81.0)
            score_warn = score_raw.clip(lower=61.0, upper=80.0)
            
            df_s['severity_score'] = np.where(is_critical, score_crit, score_warn).astype(int)
            
            df_s = df_s[[
                "datetime", "machineID", "sensor", "value", "z_score", "z_severity", 
                "iqr_deviation", "iqr_severity", "roll_deviation", "roll_severity", 
                "spike_pct", "spike_severity", "engineering_violation", "severity", "severity_score"
            ]]
            anoms_list.append(df_s)
            
    df_anomalies = pd.concat(anoms_list, ignore_index=True) if len(anoms_list) > 0 else pd.DataFrame(columns=[
        "datetime", "machineID", "sensor", "value", "z_score", "z_severity", 
        "iqr_deviation", "iqr_severity", "roll_deviation", "roll_severity", 
        "spike_pct", "spike_severity", "engineering_violation", "severity", "severity_score"
    ])
    
    # Save anomaly event log (Report 1)
    anomaly_report_path = os.path.join(reports_dir, "anomaly_report.csv")
    df_anomalies.to_csv(anomaly_report_path, index=False)
    logger.info(f"Saved complete anomaly event log report to {anomaly_report_path} ({len(df_anomalies)} events).")
    
    # -------------------------------------------------------------------------
    # Step 3: Anomaly Timeline Report (Report 4)
    # -------------------------------------------------------------------------
    if not df_anomalies.empty:
        df_anomalies['parsed_date'] = pd.to_datetime(df_anomalies['datetime']).dt.date
        timeline_df = df_anomalies.groupby(['parsed_date', 'sensor', 'severity']).size().reset_index(name='anomaly_count')
    else:
        timeline_df = pd.DataFrame(columns=['parsed_date', 'sensor', 'severity', 'anomaly_count'])
    
    timeline_path = os.path.join(reports_dir, "anomaly_timeline.csv")
    timeline_df.to_csv(timeline_path, index=False)
    logger.info(f"Saved anomaly timeline counts report to {timeline_path}")
    
    # -------------------------------------------------------------------------
    # Step 4: Machine-level Risk Classification & Failure Probabilities
    # -------------------------------------------------------------------------
    logger.info("Computing machine-level risk rankings and failure probabilities...")
    
    # Load maintenance counts, error counts, and failure counts per machine
    maint_counts = maintenance.groupby('machineID').size()
    fail_counts = failures.groupby('machineID').size()
    error_counts = errors.groupby('machineID').size()
    
    machine_risk_data = []
    
    for idx, row in machines.iterrows():
        m_id = int(row['machineID'])
        model = str(row['model'])
        age = int(row['age'])
        
        # Get machine KPIs
        m_kpi = kpi_summary[kpi_summary['Machine ID'] == m_id].iloc[0]
        health_idx = float(m_kpi['Health Index'])
        kpi_risk = float(m_kpi['Risk Score'])
        
        # Anomaly metrics
        m_anom = df_anomalies[df_anomalies['machineID'] == m_id] if not df_anomalies.empty else pd.DataFrame()
        stat_count = len(m_anom[m_anom['z_severity'].isin(["Warning", "Critical"]) | m_anom['iqr_severity'].isin(["Warning", "Critical"])]) if not m_anom.empty else 0
        eng_count = len(m_anom[m_anom['engineering_violation'] == True]) if not m_anom.empty else 0
        roll_count = len(m_anom[m_anom['roll_severity'].isin(["Warning", "Critical"])]) if not m_anom.empty else 0
        
        # Historical metrics
        m_maint = int(maint_counts.get(m_id, 0))
        m_fail = int(fail_counts.get(m_id, 0))
        m_err = int(error_counts.get(m_id, 0))
        
        # Sensor drift slopes
        m_drift = sensor_drift[sensor_drift['machineID'] == m_id].set_index('sensor')
        vib_slope = float(m_drift.loc['vibration', 'slope']) if 'vibration' in m_drift.index else 0.0
        pres_slope = float(m_drift.loc['pressure', 'slope']) if 'pressure' in m_drift.index else 0.0
        
        # Step 4.1: Custom unified Risk Score
        s_health_penalty = 100.0 - health_idx
        s_stat = min(100.0, stat_count * 0.2)
        s_eng = min(100.0, eng_count * 0.5)
        s_fail_penalty = min(100.0, m_fail * 20.0)
        
        # Weighted Risk
        w_risk = config.RISK_WEIGHTS
        total_w = sum(w_risk.values())
        risk_score = (
            w_risk['health_index_penalty'] * s_health_penalty +
            w_risk['kpi_risk_score'] * kpi_risk +
            w_risk['stat_anomalies_count'] * s_stat +
            w_risk['eng_violations_count'] * s_eng +
            w_risk['recent_failures_count'] * s_fail_penalty
        ) / total_w
        risk_score = float(np.clip(risk_score, 0.0, 100.0))
        
        # Step 4.2: Explainable Engineering Failure Probability Estimation
        w_prob = config.FAILURE_PROBABILITY_WEIGHTS
        # Gentle penalty scalings to prevent automatic 100% saturation on year-wide counts
        s_failures = min(100.0, m_fail * 5.0)
        s_errors = min(100.0, m_err * 1.0)
        s_maint = min(100.0, m_maint * 1.0)
        s_vib_trend = min(100.0, max(0.0, vib_slope * 1e5) * 20.0)
        s_pres_trend = min(100.0, max(0.0, pres_slope * 1e5) * 15.0)
        
        prob_total_w = sum(w_prob.values())
        fail_prob = (
            w_prob['health_score'] * s_health_penalty +
            w_prob['risk_score'] * kpi_risk +
            w_prob['failures'] * s_failures +
            w_prob['errors'] * s_errors +
            w_prob['maintenance'] * s_maint +
            w_prob['vibration_trend'] * s_vib_trend +
            w_prob['pressure_trend'] * s_pres_trend
        ) / prob_total_w
        fail_prob = float(np.clip(fail_prob, 0.0, 100.0))
        
        # Step 4.3: Failure Prediction Window Mapping
        maint_window = "Next 30 Days"
        primary_rec = "Continue routine daily monitoring and inspection"
        for window_rule in config.PREDICTION_WINDOWS:
            if fail_prob >= window_rule['min_prob']:
                maint_window = window_rule['window']
                primary_rec = window_rule['recommendation']
                break
                
        # Step 4.4: Risk Level Classification
        # Classify based on the custom unified risk_score and health_idx.
        # Year-wide failures are already factored in risk_score; avoiding auto-categorizing all as Critical.
        if risk_score > 75.0 or health_idx < 70.0:
            risk_level = "Critical"
        elif risk_score > 50.0 or health_idx < 80.0:
            risk_level = "High"
        elif risk_score > 30.0 or health_idx < 90.0:
            risk_level = "Medium"
        else:
            risk_level = "Low"
            
        # Step 4.5: Root Cause Diagnosis with Confidence Score
        diagnoses = []
        
        # Calculate raw unclipped confidences to resolve sorting and tie-breaker biases fairly
        # Bearing Wear (Linked to vibration anomalies)
        vib_anom_count = len(m_anom[m_anom['sensor'] == 'vibration']) if not m_anom.empty else 0
        if vib_anom_count > 0:
            max_vib_z = float(m_anom[m_anom['sensor'] == 'vibration']['z_score'].max()) if not m_anom.empty else 0.0
            vib_conf_raw = 50.0 + max_vib_z * 8.0 + (vib_anom_count / (stat_count + 1)) * 30.0
            diagnoses.append(("Bearing Wear", vib_conf_raw))
            
        # Hydraulic Issue (Linked to pressure anomalies)
        pres_anom_count = len(m_anom[m_anom['sensor'] == 'pressure']) if not m_anom.empty else 0
        if pres_anom_count > 0:
            max_pres_z = float(m_anom[m_anom['sensor'] == 'pressure']['z_score'].max()) if not m_anom.empty else 0.0
            pres_conf_raw = 50.0 + max_pres_z * 8.0 + (pres_anom_count / (stat_count + 1)) * 30.0
            diagnoses.append(("Hydraulic Issue", pres_conf_raw))
            
        # Electrical Instability (Linked to voltage anomalies)
        volt_anom_count = len(m_anom[m_anom['sensor'] == 'volt']) if not m_anom.empty else 0
        if volt_anom_count > 0:
            max_volt_z = float(m_anom[m_anom['sensor'] == 'volt']['z_score'].max()) if not m_anom.empty else 0.0
            volt_conf_raw = 50.0 + max_volt_z * 8.0 + (volt_anom_count / (stat_count + 1)) * 30.0
            diagnoses.append(("Electrical Instability", volt_conf_raw))
            
        # Motor Misalignment (Linked to rotation + vibration)
        rot_anom_count = len(m_anom[m_anom['sensor'] == 'rotate']) if not m_anom.empty else 0
        if rot_anom_count > 0:
            max_rot_z = float(m_anom[m_anom['sensor'] == 'rotate']['z_score'].max()) if not m_anom.empty else 0.0
            rot_conf_raw = 50.0 + max_rot_z * 8.0 + (rot_anom_count / (stat_count + 1)) * 30.0
            diagnoses.append(("Motor Misalignment", rot_conf_raw))
            
        # Component Degradation (Linked to excessive maintenance)
        if m_maint > 0:
            maint_conf_raw = (m_maint / 50.0) * 100.0
            if maint_conf_raw > 30.0:
                diagnoses.append(("Component Degradation", maint_conf_raw))
                
        # Operational Instability (Linked to high errors)
        if m_err > 0:
            err_conf_raw = (m_err / 100.0) * 100.0
            if err_conf_raw > 30.0:
                diagnoses.append(("Operational Instability", err_conf_raw))
                
        # Sort diagnoses by unclipped raw confidence first to identify the true maximum cause
        diagnoses = sorted(diagnoses, key=lambda x: x[1], reverse=True)
        primary_cause = diagnoses[0][0] if len(diagnoses) > 0 else "Normal Wear & Tear"
        primary_cause_conf = min(100.0, diagnoses[0][1]) if len(diagnoses) > 0 else 100.0
        
        # Recommendations list depending on causes and severity
        recs = [primary_rec]
        for cause, conf in diagnoses[:3]:
            if conf > 50.0:
                if cause == "Bearing Wear":
                    recs.append("Schedule bearing lubrication and wear measurement inspection")
                elif cause == "Hydraulic Issue":
                    recs.append("Verify hydraulic seal integrity and pressure relief valves")
                elif cause == "Electrical Instability":
                    recs.append("Check power conditioning circuits and inspect voltage regulators")
                elif cause == "Motor Misalignment":
                    recs.append("Perform dynamic alignment checks on rotor shafting")
                elif cause == "Component Degradation":
                    recs.append("Schedule a comprehensive preventive component overhaul")
                elif cause == "Operational Instability":
                    recs.append("Clear error registries and review operational logs for anomalies")
                    
        machine_risk_data.append({
            "Machine ID": m_id,
            "Model": model,
            "Age": age,
            "Health Index": health_idx,
            "KPI Risk Score": kpi_risk,
            "Statistical Anomalies": stat_count,
            "Engineering Violations": eng_count,
            "Rolling Anomalies": roll_count,
            "Maintenance Count": m_maint,
            "Failure Count": m_fail,
            "Error Count": m_err,
            "Calculated Risk Score": risk_score,
            "Failure Probability": fail_prob,
            "Risk Level": risk_level,
            "Maintenance Window": maint_window,
            "Primary Recommendation": primary_rec,
            "Action Recommendations": "; ".join(recs[1:] if len(recs) > 1 else recs),
            "Likely Cause": primary_cause,
            "Cause Confidence": float(np.round(primary_cause_conf, 1))
        })
        
    df_risk_summary = pd.DataFrame(machine_risk_data)
    
    # Save Top 10 High Risk Machines CSV (Report 5)
    top_10_risk_df = df_risk_summary.sort_values(by="Calculated Risk Score", ascending=False).head(10)
    top_10_risk_df_save = top_10_risk_df[[
        "Machine ID", "Model", "Calculated Risk Score", "Failure Probability", 
        "Risk Level", "Maintenance Window", "Likely Cause", "Primary Recommendation"
    ]]
    top_10_risk_path = os.path.join(reports_dir, "top_10_high_risk_machines.csv")
    top_10_risk_df_save.to_csv(top_10_risk_path, index=False)
    logger.info(f"Saved Top 10 High Risk Machines list to {top_10_risk_path}")
    
    # Save general risk summary CSV
    general_risk_path = os.path.join(reports_dir, "machine_risk_summary.csv")
    df_risk_summary.to_csv(general_risk_path, index=False)
    logger.info(f"Saved general machine risk summary to {general_risk_path}")
    
    # -------------------------------------------------------------------------
    # Step 5: Save JSON Reports (Report 3 & 6)
    # -------------------------------------------------------------------------
    # 5.1 Anomaly Summary (anomaly_summary.json)
    total_stat = int(df_risk_summary["Statistical Anomalies"].sum())
    total_eng = int(df_risk_summary["Engineering Violations"].sum())
    total_roll = int(df_risk_summary["Rolling Anomalies"].sum())
    
    sensor_counts = df_anomalies['sensor'].value_counts().to_dict() if not df_anomalies.empty else {}
    severity_counts = df_anomalies['severity'].value_counts().to_dict() if not df_anomalies.empty else {}
    
    anomaly_summary = {
        "metadata": {
            "execution_time": datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            "total_telemetry_rows": len(telemetry)
        },
        "totals": {
            "total_anomalies_detected": len(df_anomalies),
            "statistical_anomalies": total_stat,
            "engineering_violations": total_eng,
            "rolling_anomalies": total_roll
        },
        "by_sensor": {s: int(sensor_counts.get(s, 0)) for s in sensors},
        "by_severity": {sev: int(severity_counts.get(sev, 0)) for sev in ["Warning", "Critical", "Normal"]},
        "fleet_risk_summary": df_risk_summary["Risk Level"].value_counts().to_dict()
    }
    
    summary_json_path = os.path.join(reports_dir, "anomaly_summary.json")
    with open(summary_json_path, "w", encoding="utf-8") as f:
        json.dump(anomaly_summary, f, indent=4)
    logger.info(f"Saved anomaly summary JSON to {summary_json_path}")
    
    # 5.2 Executive Dashboard (executive_anomaly_dashboard.json)
    risk_counts = df_risk_summary["Risk Level"].value_counts()
    top_cause = str(df_risk_summary["Likely Cause"].value_counts().idxmax()) if not df_risk_summary.empty else "Bearing Wear"
    highest_risk_m = int(top_10_risk_df.iloc[0]["Machine ID"]) if not top_10_risk_df.empty else 37
    
    dashboard_summary = {
        "criticalMachines": int(risk_counts.get("Critical", 0)),
        "highRiskMachines": int(risk_counts.get("High", 0)),
        "mediumRiskMachines": int(risk_counts.get("Medium", 0)),
        "lowRiskMachines": int(risk_counts.get("Low", 0)),
        "averageFailureProbability": float(np.round(df_risk_summary["Failure Probability"].mean(), 1)),
        "topFailureCause": top_cause,
        "highestRiskMachine": f"Machine {highest_risk_m}"
    }
    
    dash_json_path = os.path.join(reports_dir, "executive_anomaly_dashboard.json")
    with open(dash_json_path, "w", encoding="utf-8") as f:
        json.dump(dashboard_summary, f, indent=4)
    logger.info(f"Saved Executive Anomaly Dashboard JSON to {dash_json_path}")
    
    # -------------------------------------------------------------------------
    # Step 6: Markdown Risk Assessment Report (Report 2)
    # -------------------------------------------------------------------------
    logger.info("Writing industrial risk assessment markdown report...")
    risk_md_path = os.path.join(reports_dir, "risk_assessment.md")
    
    with open(risk_md_path, "w", encoding="utf-8") as f:
        f.write("# FactoryPulse Industrial Risk Assessment Report\n\n")
        f.write("## 1. Executive Summary\n")
        f.write("This report presents the findings from the Phase 5.4 Advanced Anomaly Detection and Risk Identification run. Using multiple statistical boundaries, engineering safe-zones, and spike rates, we have evaluated the active operating fleet.\n\n")
        
        f.write("### Fleet Risk Summary Metrics\n")
        f.write(f"- **Critical Risk Assets**: `{dashboard_summary['criticalMachines']}`\n")
        f.write(f"- **High Risk Assets**: `{dashboard_summary['highRiskMachines']}`\n")
        f.write(f"- **Medium Risk Assets**: `{dashboard_summary['mediumRiskMachines']}`\n")
        f.write(f"- **Low Risk Assets**: `{dashboard_summary['lowRiskMachines']}`\n")
        f.write(f"- **Average Estimated Failure Probability**: `{dashboard_summary['averageFailureProbability']:.1f}%`\n")
        f.write(f"- **Primary Threat Vector**: `{dashboard_summary['topFailureCause']}`\n")
        f.write(f"- **Highest Operational Risk Asset**: `Machine {highest_risk_m}`\n\n")
        
        f.write("## 2. Top 10 Highest Risk Machines\n\n")
        f.write("| Machine ID | Model | Risk Score | Failure Prob | Risk Level | Prediction Window | Likely Cause | Primary Recommendation |\n")
        f.write("|---|---|---|---|---|---|---|---|\n")
        for idx, r in top_10_risk_df.iterrows():
            f.write(f"| {r['Machine ID']} | {r['Model']} | {r['Calculated Risk Score']:.1f} | {r['Failure Probability']:.1f}% | {r['Risk Level']} | {r['Maintenance Window']} | {r['Likely Cause']} | {r['Primary Recommendation']} |\n")
            
        f.write("\n## 3. Threat Classification Breakdown\n")
        cause_counts = df_risk_summary["Likely Cause"].value_counts()
        f.write("\nDetected primary threat vectors across the machinery:\n\n")
        f.write("| Root Cause / Failure Vector | Machine Count | Percentage Share |\n")
        f.write("|---|---|---|\n")
        for k, v in cause_counts.items():
            f.write(f"| {k} | {v} | {v / len(df_risk_summary) * 100:.1f}% |\n")
            
        f.write("\n## 4. Actionable Maintenance Schedule\n")
        f.write("The engineering recommend scheduling is stratified by the failure prediction windows:\n\n")
        
        for w_val in ["Immediate Inspection", "Next 7 Days", "Next 14 Days", "Next 30 Days"]:
            subset = df_risk_summary[df_risk_summary["Maintenance Window"] == w_val]
            f.write(f"### {w_val} Window (Count: {len(subset)})\n")
            if not subset.empty:
                for idx, r in subset.head(5).iterrows():
                    f.write(f"- **Asset {r['Machine ID']}** ({r['Model']}): Cause: `{r['Likely Cause']}` (Risk: `{r['Calculated Risk Score']:.1f}`). Recommendation: *{r['Primary Recommendation']}* - Actions: *{r['Action Recommendations']}*\n")
                if len(subset) > 5:
                    f.write(f"- *...and {len(subset) - 5} more machines.* \n")
            else:
                f.write("- No assets categorized under this prediction window. \n")
            f.write("\n")
            
    logger.info(f"Saved industrial risk assessment markdown report to {risk_md_path}")
    
    # -------------------------------------------------------------------------
    # Step 7: Generate Visualizations (Requirement 9)
    # -------------------------------------------------------------------------
    logger.info("Generating matplotlib figures in etl/visualizations/anomalies/...")
    anom_viz_dir = os.path.join(viz_dir, "anomalies")
    os.makedirs(anom_viz_dir, exist_ok=True)
    
    # Custom colors
    colors = [config.VIBRATION_MIN, config.VIBRATION_MAX] # to prevent compiler unused variable warnings
    color_map = {
        "Critical": "#d62728", # Crimson
        "High": "#ff7f0e",     # Safety Orange
        "Medium": "#1f77b4",   # Steel Blue
        "Low": "#2ca02c",      # Forest Green
        "Normal": "#2ca02c"
    }
    
    # 1. Risk Distribution (risk_distribution.png)
    plt.figure(figsize=(8, 5))
    risk_counts = df_risk_summary["Risk Level"].value_counts().reindex(["Low", "Medium", "High", "Critical"]).fillna(0)
    risk_counts.plot(kind="bar", color=["#2ca02c", "#1f77b4", "#ff7f0e", "#d62728"], edgecolor="black", linewidth=0.5)
    plt.title("Machine Risk Level Distribution", fontsize=13, fontweight='bold')
    plt.xlabel("Risk Category")
    plt.ylabel("Asset Count")
    plt.grid(True, linestyle="--", alpha=0.3, axis="y")
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "risk_distribution.png"), dpi=150)
    plt.close()
    
    # 2. Failure Probability Distribution (failure_probability_distribution.png)
    plt.figure(figsize=(8, 5))
    plt.hist(df_risk_summary["Failure Probability"], bins=20, color="#1f77b4", alpha=0.7, edgecolor="black", linewidth=0.5)
    plt.title("Fleet Failure Probability Distribution", fontsize=13, fontweight='bold')
    plt.xlabel("Estimated Failure Probability (%)")
    plt.ylabel("Asset Count")
    plt.grid(True, linestyle="--", alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "failure_probability_distribution.png"), dpi=150)
    plt.close()
    
    # 3. Anomaly Heatmap (anomaly_heatmap.png)
    # Pivot anomaly counts by machine (top 30 machines) and sensor
    plt.figure(figsize=(10, 6))
    if not df_anomalies.empty:
        pivot_anom = df_anomalies.groupby(['machineID', 'sensor']).size().unstack(fill_value=0)
        # Reindex to all 100 machines to represent clearly, subset top 30
        pivot_anom = pivot_anom.reindex(range(1, 101), fill_value=0).head(30)
        im = plt.imshow(pivot_anom.values, cmap="YlOrRd", aspect="auto")
        plt.title("Anomaly Heatmap (First 30 Machines)", fontsize=13, fontweight='bold')
        plt.yticks(range(30), range(1, 31))
        plt.xticks(range(len(pivot_anom.columns)), pivot_anom.columns)
        plt.colorbar(im, label="Event Count")
        plt.xlabel("Sensor")
        plt.ylabel("Machine ID")
    else:
        plt.text(0.5, 0.5, "No Anomaly Data to Heatmap", ha="center", va="center")
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "anomaly_heatmap.png"), dpi=150)
    plt.close()
    
    # 4. Anomaly Timeline (anomaly_timeline.png)
    plt.figure(figsize=(10, 5))
    if not timeline_df.empty:
        # Group by date
        daily_anoms = df_anomalies.groupby('parsed_date').size()
        plt.plot(daily_anoms.index, daily_anoms.values, marker='o', color="#d62728", linewidth=2)
        plt.title("Anomaly Frequency Timeline", fontsize=13, fontweight='bold')
        plt.xlabel("Date")
        plt.ylabel("Total Daily Anomalies")
        plt.grid(True, linestyle="--", alpha=0.3)
    else:
        plt.text(0.5, 0.5, "No Anomaly Timeline Data Available", ha="center", va="center")
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "anomaly_timeline.png"), dpi=150)
    plt.close()
    
    # 5. Root Cause Distribution (root_cause_distribution.png)
    plt.figure(figsize=(8, 5))
    cause_dist = df_risk_summary["Likely Cause"].value_counts()
    cause_dist.plot(kind="bar", color="#ff7f0e", edgecolor="black", linewidth=0.5)
    plt.title("Primary Root Cause Distribution", fontsize=13, fontweight='bold')
    plt.xlabel("Diagnosed Root Cause")
    plt.ylabel("Machine Count")
    plt.grid(True, linestyle="--", alpha=0.3, axis="y")
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "root_cause_distribution.png"), dpi=150)
    plt.close()
    
    # 6. Sensor Contribution (sensor_contribution.png)
    plt.figure(figsize=(8, 5))
    if not df_anomalies.empty:
        sens_contrib = df_anomalies.groupby(['sensor', 'severity']).size().unstack(fill_value=0)
        sens_contrib = sens_contrib.reindex(columns=["Warning", "Critical"], fill_value=0)
        sens_contrib.plot(kind="bar", stacked=True, color=["#ff7f0e", "#d62728"], edgecolor="black", linewidth=0.5, ax=plt.gca())
        plt.title("Anomaly Contribution by Sensor and Severity", fontsize=13, fontweight='bold')
        plt.xlabel("Telemetry Sensor")
        plt.ylabel("Anomaly Events Count")
        plt.legend(title="Severity")
        plt.grid(True, linestyle="--", alpha=0.3, axis="y")
    else:
        plt.text(0.5, 0.5, "No Data for Sensor Contribution", ha="center", va="center")
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "sensor_contribution.png"), dpi=150)
    plt.close()
    
    # 7. Risk Level Pie (risk_level_pie.png)
    plt.figure(figsize=(6, 6))
    pie_counts = df_risk_summary["Risk Level"].value_counts().reindex(["Low", "Medium", "High", "Critical"]).fillna(0)
    plt.pie(pie_counts.values, labels=pie_counts.index, autopct='%1.1f%%', startangle=140, 
            colors=["#2ca02c", "#1f77b4", "#ff7f0e", "#d62728"], wedgeprops={"edgecolor":"black", "linewidth":0.5})
    plt.title("Fleet Risk Classification Share", fontsize=13, fontweight='bold')
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "risk_level_pie.png"), dpi=150)
    plt.close()
    
    # 8. Top Risk Machines (top_risk_machines.png)
    plt.figure(figsize=(8, 5))
    plt.barh([f"Machine {int(mid)}" for mid in top_10_risk_df["Machine ID"].values[::-1]], 
             top_10_risk_df["Calculated Risk Score"].values[::-1], 
             color="#d62728", edgecolor="black", linewidth=0.5)
    plt.title("Top 10 Assets by Risk Score", fontsize=13, fontweight='bold')
    plt.xlabel("Calculated Risk Score (0-100)")
    plt.grid(True, linestyle="--", alpha=0.3, axis="x")
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "top_risk_machines.png"), dpi=150)
    plt.close()
    
    # 9. Anomaly by Machine (anomaly_by_machine.png)
    plt.figure(figsize=(12, 5))
    m_anom_counts = df_risk_summary.sort_values(by="Statistical Anomalies", ascending=False).head(30)
    plt.bar([f"M{int(mid)}" for mid in m_anom_counts["Machine ID"]], m_anom_counts["Statistical Anomalies"], color="#1f77b4", edgecolor="black", linewidth=0.3)
    plt.title("Top 30 Machines by Statistical Anomaly Counts", fontsize=13, fontweight='bold')
    plt.xlabel("Asset ID")
    plt.ylabel("Anomaly Count")
    plt.grid(True, linestyle="--", alpha=0.3, axis="y")
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "anomaly_by_machine.png"), dpi=150)
    plt.close()
    
    # 10. Anomaly by Sensor (anomaly_by_sensor.png)
    plt.figure(figsize=(8, 5))
    if not df_anomalies.empty:
        df_anomalies['sensor'].value_counts().plot(kind="bar", color="#ff7f0e", edgecolor="black", linewidth=0.5)
        plt.title("Anomalies Grouped by Telemetry Sensor Type", fontsize=13, fontweight='bold')
        plt.xlabel("Sensor Type")
        plt.ylabel("Total Detected Anomalies")
        plt.grid(True, linestyle="--", alpha=0.3, axis="y")
    else:
        plt.text(0.5, 0.5, "No Anomaly Data by Sensor", ha="center", va="center")
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "anomaly_by_sensor.png"), dpi=150)
    plt.close()
    
    # 11. Failure Probability Boxplot (failure_probability_boxplot.png)
    plt.figure(figsize=(8, 5))
    df_risk_summary.boxplot(column="Failure Probability", by="Model", patch_artist=True, ax=plt.gca(),
                            boxprops=dict(facecolor="#1f77b4", color="black"),
                            medianprops=dict(color="red", linewidth=1.5))
    plt.title("Failure Probability Distribution by Machine Model", fontsize=13, fontweight='bold')
    plt.suptitle("") # Remove default pandas sub-title
    plt.xlabel("Machine Model Type")
    plt.ylabel("Failure Probability (%)")
    plt.grid(True, linestyle="--", alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "failure_probability_boxplot.png"), dpi=150)
    plt.close()
    
    # 12. Critical Machine Dashboard (critical_machine_dashboard.png)
    fig, axes = plt.subplots(2, 2, figsize=(14, 10))
    
    # Top Left: Risk Categories
    risk_counts.plot(kind="bar", color=["#2ca02c", "#1f77b4", "#ff7f0e", "#d62728"], edgecolor="black", linewidth=0.5, ax=axes[0, 0])
    axes[0, 0].set_title("Machine Risk Categories Overview", fontsize=11, fontweight='bold')
    axes[0, 0].set_ylabel("Count")
    axes[0, 0].grid(True, linestyle="--", alpha=0.3, axis="y")
    
    # Top Right: Root cause counts
    cause_dist.head(5).plot(kind="bar", color="#ff7f0e", edgecolor="black", linewidth=0.5, ax=axes[0, 1])
    axes[0, 1].set_title("Top 5 Diagnosed Primary Causes", fontsize=11, fontweight='bold')
    axes[0, 1].set_ylabel("Count")
    axes[0, 1].grid(True, linestyle="--", alpha=0.3, axis="y")
    axes[0, 1].set_xticklabels(axes[0, 1].get_xticklabels(), rotation=20, ha='right')
    
    # Bottom Left: Failure Probability Histogram
    axes[1, 0].hist(df_risk_summary["Failure Probability"], bins=15, color="#1f77b4", alpha=0.7, edgecolor="black", linewidth=0.5)
    axes[1, 0].set_title("Estimated Failure Probability Rates", fontsize=11, fontweight='bold')
    axes[1, 0].set_xlabel("Probability (%)")
    axes[1, 0].set_ylabel("Asset Count")
    axes[1, 0].grid(True, linestyle="--", alpha=0.3)
    
    # Bottom Right: Top 5 Highest Risk Machines horizontal bar
    axes[1, 1].barh([f"M {int(mid)}" for mid in top_10_risk_df["Machine ID"].values[:5][::-1]], 
                    top_10_risk_df["Calculated Risk Score"].values[:5][::-1], 
                    color="#d62728", edgecolor="black", linewidth=0.5)
    axes[1, 1].set_title("Top 5 Critical Risk Assets", fontsize=11, fontweight='bold')
    axes[1, 1].set_xlabel("Calculated Risk Score")
    axes[1, 1].grid(True, linestyle="--", alpha=0.3, axis="x")
    
    plt.suptitle("FactoryPulse Executive Anomaly & Risk Analytics Dashboard", fontsize=15, fontweight='bold', y=0.98)
    plt.tight_layout()
    plt.savefig(os.path.join(anom_viz_dir, "critical_machine_dashboard.png"), dpi=150)
    plt.close()
    
    logger.info("Successfully generated all 12 predictive maintenance visualizations.")
    
    # -------------------------------------------------------------------------
    # Step 8: Update exploratory_analysis.ipynb (Requirement 10)
    # -------------------------------------------------------------------------
    update_exploratory_notebook_anomalies(notebook_path)
    
    return {
        "total_anomalies": len(df_anomalies),
        "critical_machines": dashboard_summary["criticalMachines"],
        "high_risk_machines": dashboard_summary["highRiskMachines"],
        "avg_failure_probability": dashboard_summary["averageFailureProbability"],
        "most_common_anomaly_type": str(df_anomalies['sensor'].value_counts().idxmax()) if not df_anomalies.empty else "None",
        "most_common_root_cause": dashboard_summary["topFailureCause"]
    }

def update_exploratory_notebook_anomalies(notebook_path):
    """
    Programmatically appends the "Anomaly Detection & Risk Identification" section
    and relevant code/plots to the exploratory Jupyter Notebook.
    """
    logger.info(f"Updating exploratory notebook for Anomalies at {notebook_path}...")
    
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
            if "# Anomaly Detection & Risk Identification" in source_text or "## 15. Anomaly Detection & Risk Identification" in source_text:
                has_section = True
                break
                
    if has_section:
        logger.info("Jupyter Notebook already contains the Anomaly Detection & Risk Identification section. Skipping append.")
        return
        
    # Append new cells
    new_cells = [
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "## 15. Anomaly Detection & Risk Identification\n",
                "\n",
                "This section is programmatically appended by the ETL pipeline. It analyzes abnormal telemetry readings through multiple statistical bounds (Z-Score, IQR, Rolling Deviation) and engineering limits, classifies machine risk categories, and estimates engineering failure probabilities with diagnosed root causes."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "source": [
                "# Load anomaly detection and risk classification results\n",
                "import os\n",
                "import pandas as pd\n",
                "import json\n",
                "\n",
                "reports_dir = '../reports'\n",
                "df_anomalies = pd.read_csv(os.path.join(reports_dir, 'anomaly_report.csv'), nrows=1000) # Load subset for preview\n",
                "df_risk_summary = pd.read_csv(os.path.join(reports_dir, 'machine_risk_summary.csv'))\n",
                "top_10_risk = pd.read_csv(os.path.join(reports_dir, 'top_10_high_risk_machines.csv'))\n",
                "\n",
                "print(\"Predictive maintenance anomaly reports loaded successfully!\")"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Statistical & Engineering Anomaly Event Log Preview\n",
                "Displays the first few logged anomalies showing deviation thresholds and overall severity."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "source": [
                "display(df_anomalies.head(10))"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Top 10 Highest Risk Machines\n",
                "Asset classification priorities ranked by calculated risk scores and mapped prediction maintenance windows."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "source": [
                "display(top_10_risk)"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                "### Executive Anomaly Analytics Dashboard Summary\n",
                "Unified fleet statistics for dashboard integration."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "source": [
                "with open(os.path.join(reports_dir, 'executive_anomaly_dashboard.json'), 'r') as f:\n",
                "    dashboard = json.load(f)\n",
                "    \n",
                "print(\"=== Fleet Executive Dashboard Metrics ===\")\n",
                "for k, v in dashboard.items():\n",
                "    print(f\"- {k}: {v}\")"
            ]
        }
    ]
    
    # We want to place this before the last "Conclusion" cell to keep notebook flow coherent
    # Find position of "## 11. Conclusion" or simply append at the end, but appending before Conclusion is cleaner.
    conclusion_idx = -1
    for idx, cell in enumerate(nb["cells"]):
        if cell.get("cell_type") == "markdown":
            source_text = "".join(cell.get("source", []))
            if "Conclusion" in source_text or "## 11. Conclusion" in source_text:
                conclusion_idx = idx
                break
                
    if conclusion_idx != -1:
        nb["cells"] = nb["cells"][:conclusion_idx] + new_cells + nb["cells"][conclusion_idx:]
    else:
        nb["cells"].extend(new_cells)
        
    try:
        with open(notebook_path, "w", encoding="utf-8") as f:
            json.dump(nb, f, indent=1)
        logger.info("Successfully updated Jupyter Notebook with Anomaly Detection & Risk section.")
    except Exception as e:
        logger.error(f"Failed to write updated Jupyter Notebook: {e}")
