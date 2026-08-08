import os
import pandas as pd
import numpy as np
from etl.utils.logger import logger

def load_timeseries_data(cleaned_dir):
    """
    Loads telemetry and machine datasets and parses timestamps.
    """
    logger.info(f"Loading datasets for time-series analysis from {cleaned_dir}...")
    telemetry = pd.read_csv(os.path.join(cleaned_dir, "telemetry_cleaned.csv"))
    machines = pd.read_csv(os.path.join(cleaned_dir, "machines_cleaned.csv"))
    
    # Parse datetime
    telemetry['parsed_datetime'] = pd.to_datetime(telemetry['datetime'])
    telemetry = telemetry.sort_values(by=['machineID', 'parsed_datetime']).reset_index(drop=True)
    
    return telemetry, machines

def compute_rolling_statistics(telemetry):
    """
    Computes 24h rolling metrics (mean, median, std, min, max) grouped by machineID.
    """
    logger.info("Computing 24-hour rolling statistics per machine...")
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    # Group by machineID and apply rolling window of 24 hours (24 rows as readings are hourly)
    grouped = telemetry.groupby('machineID')[sensors]
    
    # Rolling calculations
    roll = grouped.rolling(window=24, min_periods=1)
    
    roll_mean = roll.mean().reset_index(level=0, drop=True)
    roll_median = roll.median().reset_index(level=0, drop=True)
    roll_std = roll.std().reset_index(level=0, drop=True).fillna(0.0)
    roll_min = roll.min().reset_index(level=0, drop=True)
    roll_max = roll.max().reset_index(level=0, drop=True)
    
    # Align and merge columns back
    ts_df = telemetry.copy()
    for s in sensors:
        ts_df[f'{s}_roll_mean'] = roll_mean[s]
        ts_df[f'{s}_roll_median'] = roll_median[s]
        ts_df[f'{s}_roll_std'] = roll_std[s]
        ts_df[f'{s}_roll_min'] = roll_min[s]
        ts_df[f'{s}_roll_max'] = roll_max[s]
        
    return ts_df

def compute_rolling_health_index(ts_df, reports_dir):
    """
    Calculates the Rolling Health Index (0-100) and saves rolling_health.csv.
    """
    logger.info("Calculating Rolling Health Index...")
    
    # Deviations from nominal values
    v_dev = (ts_df['volt_roll_mean'] - 170.0).abs() / 15.0
    p_dev = ((ts_df['pressure_roll_mean'] - 100.0) / 10.0).clip(lower=0.0)
    vib_dev = ((ts_df['vibration_roll_mean'] - 40.0) / 5.0).clip(lower=0.0)
    
    # Formula: 100 - (10 * volt_dev + 15 * pressure_dev + 20 * vibration_dev)
    health_index = 100.0 - (10.0 * v_dev + 15.0 * p_dev + 20.0 * vib_dev)
    ts_df['health_index'] = health_index.clip(lower=0.0, upper=100.0)
    
    # Columns to save
    health_cols = [
        'datetime',
        'machineID',
        'volt_roll_mean',
        'pressure_roll_mean',
        'vibration_roll_mean',
        'health_index'
    ]
    
    health_df = ts_df[health_cols]
    output_path = os.path.join(reports_dir, "rolling_health.csv")
    health_df.to_csv(output_path, index=False)
    logger.info(f"Saved Rolling Health Index report to {output_path}")
    
    return ts_df

def analyze_sensor_drift(ts_df, reports_dir):
    """
    Performs linear regression on sensor readings to detect drift.
    """
    logger.info("Performing sensor drift detection via linear regression...")
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    drift_rows = []
    
    # Group by machineID
    grouped = ts_df.groupby('machineID')
    
    for m_id, group in grouped:
        x = np.arange(len(group))
        for s in sensors:
            y = group[s].values
            # Linear fit (y = mx + c)
            slope, intercept = np.polyfit(x, y, 1)
            
            # Classification thresholds
            if slope > 1e-5:
                classification = "increasing"
            elif slope < -1e-5:
                classification = "decreasing"
            else:
                classification = "stable"
                
            drift_rows.append({
                "machineID": m_id,
                "sensor": s,
                "slope": float(slope),
                "intercept": float(intercept),
                "classification": classification
            })
            
    drift_df = pd.DataFrame(drift_rows)
    output_path = os.path.join(reports_dir, "sensor_drift.csv")
    drift_df.to_csv(output_path, index=False)
    logger.info(f"Saved sensor drift detection report to {output_path}")
    
    return drift_df

def analyze_machine_trends(ts_df, drift_df, reports_dir):
    """
    Computes overall machine averages and classifies them as improving, degrading, or stable.
    """
    logger.info("Analyzing machine health trends...")
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    # Compute overall sensor averages per machine
    m_averages = ts_df.groupby('machineID')[sensors].mean()
    
    # Get vibration drift classifications to estimate operational stability degradation
    vib_drift = drift_df[drift_df['sensor'] == 'vibration'].set_index('machineID')
    
    machine_trends = []
    for m_id in m_averages.index:
        avg_volt = float(m_averages.loc[m_id, 'volt'])
        avg_rotate = float(m_averages.loc[m_id, 'rotate'])
        avg_pressure = float(m_averages.loc[m_id, 'pressure'])
        avg_vibration = float(m_averages.loc[m_id, 'vibration'])
        
        # Classification from vibration drift
        drift_class = vib_drift.loc[m_id, 'classification']
        if drift_class == 'increasing':
            stability = 'degrading'
        elif drift_class == 'decreasing':
            stability = 'improving'
        else:
            stability = 'stable'
            
        machine_trends.append({
            "machineID": int(m_id),
            "average_voltage": avg_volt,
            "average_rotation": avg_rotate,
            "average_pressure": avg_pressure,
            "average_vibration": avg_vibration,
            "stability_status": stability
        })
        
    trends_df = pd.DataFrame(machine_trends)
    output_path = os.path.join(reports_dir, "machine_trends.csv")
    trends_df.to_csv(output_path, index=False)
    logger.info(f"Saved machine trends report to {output_path}")
    
    return trends_df

def analyze_peak_utilization(ts_df):
    """
    Finds peak hours of operation (0-23) and absolute peak timestamps.
    """
    logger.info("Performing peak utilization analysis...")
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    # Aggregated hour of day averages
    ts_df['hour'] = ts_df['parsed_datetime'].dt.hour
    hourly_means = ts_df.groupby('hour')[sensors].mean()
    
    # Hour of day (0-23) with highest average
    peak_hours = {s: int(hourly_means[s].idxmax()) for s in sensors}
    
    # Absolute peak occurrences
    absolute_peaks = {}
    for s in sensors:
        max_idx = ts_df[s].idxmax()
        max_row = ts_df.loc[max_idx]
        absolute_peaks[s] = {
            "machineID": int(max_row['machineID']),
            "datetime": str(max_row['datetime']),
            "value": float(max_row[s])
        }
        
    return {
        "hourly_averages": hourly_means.to_dict(),
        "peak_hour_of_day": peak_hours,
        "absolute_peaks": absolute_peaks
    }

def analyze_aggregated_trends(ts_df):
    """
    Computes averages across hourly, daily, weekly, and monthly periods.
    """
    logger.info("Computing aggregated temporal trends...")
    sensors = ['volt', 'rotate', 'pressure', 'vibration']
    
    ts_df = ts_df.copy()
    ts_df['hour'] = ts_df['parsed_datetime'].dt.hour
    ts_df['date'] = ts_df['parsed_datetime'].dt.date.astype(str)
    
    # Weekly code using robust ISO week format
    dt = ts_df['parsed_datetime'].dt
    ts_df['week'] = dt.isocalendar().year.astype(str) + '-W' + dt.isocalendar().week.astype(str).str.zfill(2)
    ts_df['month'] = dt.strftime('%Y-%m')
    
    hourly = ts_df.groupby('hour')[sensors].mean().to_dict(orient='index')
    daily = ts_df.groupby('date')[sensors].mean().to_dict(orient='index')
    weekly = ts_df.groupby('week')[sensors].mean().to_dict(orient='index')
    monthly = ts_df.groupby('month')[sensors].mean().to_dict(orient='index')
    
    return {
        "hourly": hourly,
        "daily": daily,
        "weekly": weekly,
        "monthly": monthly
    }

def run_timeseries_analysis(cleaned_dir, reports_dir):
    """
    Orchestrates the entire time-series trend and rolling metrics analysis.
    """
    logger.info("Starting Time-Series Analysis Stage...")
    os.makedirs(reports_dir, exist_ok=True)
    
    # 1. Load data
    telemetry, machines = load_timeseries_data(cleaned_dir)
    
    # 2. Compute rolling stats
    ts_df = compute_rolling_statistics(telemetry)
    
    # 3. Compute health index and save rolling_health.csv
    ts_df = compute_rolling_health_index(ts_df, reports_dir)
    
    # 4. Perform regression drift analysis and save sensor_drift.csv
    drift_df = analyze_sensor_drift(ts_df, reports_dir)
    
    # 5. Classify machine stability trends and save machine_trends.csv
    trends_df = analyze_machine_trends(ts_df, drift_df, reports_dir)
    
    # 6. Analyze peak usage
    peak_metrics = analyze_peak_utilization(ts_df)
    
    # 7. Analyze aggregated trends
    aggr_trends = analyze_aggregated_trends(ts_df)
    
    logger.info("Time-Series Analysis computations completed successfully!")
    
    return {
        "ts_df": ts_df,
        "drift_df": drift_df,
        "trends_df": trends_df,
        "peak_metrics": peak_metrics,
        "aggregated_trends": aggr_trends,
        "machines": machines
    }
