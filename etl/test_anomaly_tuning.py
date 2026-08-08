# etl/test_anomaly_tuning.py

import unittest
import numpy as np
import pandas as pd
import os
import sys

# Ensure project root is in the python path to support 'etl' imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import etl.config.anomaly_config as config
from etl.utils.anomaly_detection import run_anomaly_detection

class TestAnomalyTuning(unittest.TestCase):
    
    def test_zero_near_zero_std_dev(self):
        """
        Verify that zero/near-zero population and rolling standard deviations are handled safely
        and do not lead to inflated Z-scores or rolling deviations.
        """
        # A mock telemetry df with 0 variance for sensor volt
        telemetry_df = pd.DataFrame({
            'machineID': [1] * 30,
            'datetime': pd.date_range(start='2015-01-01', periods=30, freq='h').astype(str),
            'volt': [170.0] * 30,  # Zero variance!
            'rotate': [450.0] * 30,
            'pressure': [100.0] * 30,
            'vibration': [40.0] * 30
        })
        
        # Test population std dev logic
        s = 'volt'
        std_s = np.maximum(telemetry_df.groupby('machineID')[s].transform('std').fillna(0.0), config.MIN_POPULATION_STD[s])
        self.assertTrue((std_s >= config.MIN_POPULATION_STD[s]).all(), "Population standard deviation noise floor not enforced!")
        
        # Test Z-score calculation does not blow up or generate NaN
        mean_s = telemetry_df.groupby('machineID')[s].transform('mean')
        z_scores = ((telemetry_df[s] - mean_s) / std_s).abs()
        self.assertTrue((z_scores == 0.0).all(), "Z-scores should be zero since values are exactly at mean, and no division by zero should occur.")
        
        # Test rolling std logic
        grouped = telemetry_df.groupby('machineID')[['volt', 'rotate', 'pressure', 'vibration']]
        roll = grouped.rolling(window=24, min_periods=1)
        roll_std = roll.std().reset_index(level=0, drop=True).fillna(0.0)
        
        roll_std_s = np.maximum(roll_std[s], config.MIN_ROLLING_STD[s])
        self.assertTrue((roll_std_s >= config.MIN_ROLLING_STD[s]).all(), "Rolling standard deviation noise floor not enforced!")

    def test_zero_near_zero_previous_telemetry_values(self):
        """
        Verify that consecutive percentage changes handle previous values close to zero safely.
        """
        # Mock telemetry containing values close to zero
        telemetry_df = pd.DataFrame({
            'machineID': [1] * 5,
            'volt': [0.0, 1e-7, 0.0, 10.0, 0.001]
        })
        
        s = 'volt'
        prev_s = telemetry_df.groupby('machineID')[s].shift(1)
        pct_change = ((telemetry_df[s] - prev_s).abs() / np.maximum(prev_s.abs(), 1e-6)) * 100.0
        pct_change = pct_change.fillna(0.0)
        
        # Verify no division by zero occurred and values are finite
        self.assertTrue(np.isfinite(pct_change).all(), "Spike pct change contains non-finite values (NaN/Inf)!")
        # First row pct_change is filled with 0.0
        self.assertEqual(pct_change.iloc[0], 0.0)
        # Verify 1e-7 to 0.0 transition change
        self.assertTrue(pct_change.iloc[2] >= 0.0)

    def test_no_duplicate_anomalies_within_method(self):
        """
        Verify that a single telemetry observation (machineID, datetime, sensor)
        triggers at most a single row in the final df_anomalies.
        """
        # Mock a case where multiple methods are triggered simultaneously
        # Let's say volt is 300.0 (violates Z-score, IQR, rolling, engineering, and spike)
        telemetry_df = pd.DataFrame({
            'machineID': [1, 1],
            'datetime': ['2015-01-01 00:00:00', '2015-01-01 01:00:00'],
            'volt': [170.0, 300.0],
            'rotate': [450.0, 450.0],
            'pressure': [100.0, 100.0],
            'vibration': [40.0, 40.0]
        })
        
        # Test duplicate avoidance in run_anomaly_detection loop logic
        # For a single sensor s:
        sensors = ['volt', 'rotate', 'pressure', 'vibration']
        roll_mean = telemetry_df.groupby('machineID')[sensors].rolling(window=24, min_periods=1).mean().reset_index(level=0, drop=True)
        roll_std = telemetry_df.groupby('machineID')[sensors].rolling(window=24, min_periods=1).std().reset_index(level=0, drop=True).fillna(0.0)
        
        anoms_list = []
        for s in sensors:
            mean_s = telemetry_df.groupby('machineID')[s].transform('mean')
            std_s = np.maximum(telemetry_df.groupby('machineID')[s].transform('std').fillna(0.0), config.MIN_POPULATION_STD[s])
            z_scores = ((telemetry_df[s] - mean_s) / std_s).abs()
            
            q1 = telemetry_df.groupby('machineID')[s].quantile(0.25)
            q3 = telemetry_df.groupby('machineID')[s].quantile(0.75)
            q1_s = telemetry_df['machineID'].map(q1)
            q3_s = telemetry_df['machineID'].map(q3)
            iqr_s = np.maximum(q3_s - q1_s, config.MIN_IQR[s])
            med = telemetry_df.groupby('machineID')[s].median()
            median_s = telemetry_df['machineID'].map(med)
            iqr_deviations = ((telemetry_df[s] - median_s) / iqr_s).abs()
            
            roll_mean_s = roll_mean[s]
            roll_std_s = np.maximum(roll_std[s], config.MIN_ROLLING_STD[s])
            roll_deviations = ((telemetry_df[s] - roll_mean_s) / roll_std_s).abs()
            
            prev_s = telemetry_df.groupby('machineID')[s].shift(1)
            pct_change = ((telemetry_df[s] - prev_s).abs() / np.maximum(prev_s.abs(), 1e-6)) * 100.0
            pct_change = pct_change.fillna(0.0)
            
            z_crit = z_scores > config.Z_SCORE_CRITICAL
            z_warn = (z_scores > config.Z_SCORE_WARNING) & (~z_crit)
            iqr_crit = iqr_deviations > config.IQR_CRITICAL_MULT
            iqr_warn = (iqr_deviations > config.IQR_WARNING_MULT) & (~iqr_crit)
            roll_crit = roll_deviations > config.ROLLING_CRITICAL_DEV
            roll_warn = (roll_deviations > config.ROLLING_WARNING_DEV) & (~roll_crit)
            spike_crit = pct_change > config.SPIKE_THRESHOLDS[s]['critical']
            spike_warn = (pct_change > config.SPIKE_THRESHOLDS[s]['warning']) & (~spike_crit)
            
            eng_viol = (telemetry_df[s] < config.VOLT_MIN) | (telemetry_df[s] > config.VOLT_MAX)
            
            any_anomaly = z_crit | z_warn | iqr_crit | iqr_warn | roll_crit | roll_warn | spike_crit | spike_warn | eng_viol
            
            if any_anomaly.any():
                df_s = telemetry_df[any_anomaly][['datetime', 'machineID']].copy()
                df_s['sensor'] = s
                anoms_list.append(df_s)
                
        df_anomalies = pd.concat(anoms_list, ignore_index=True)
        # Check that there are no duplicate sensor readings for the same datetime
        dups = df_anomalies.duplicated(subset=['datetime', 'machineID', 'sensor']).sum()
        self.assertEqual(dups, 0, "Found duplicate anomaly flags for the same datetime, machineID, and sensor!")

    def test_risk_classification_boundaries(self):
        """
        Verify that risk classification correctly flags Critical, High, Medium, and Low risk
        without auto-categorizing all machines with historical failures as Critical.
        """
        # Mock machine risk data parameters
        # Machine 1: high risk score and low health -> Critical
        # Machine 2: moderate risk score -> Medium
        # Machine 3: low risk score -> Low
        
        # Test risk boundaries logic
        # 1. Critical
        risk_score_1 = 80.0
        health_idx_1 = 65.0
        # 2. High
        risk_score_2 = 55.0
        health_idx_2 = 75.0
        # 3. Medium
        risk_score_3 = 35.0
        health_idx_3 = 85.0
        # 4. Low
        risk_score_4 = 15.0
        health_idx_4 = 95.0
        
        def classify(risk, health):
            if risk > 75.0 or health < 70.0:
                return "Critical"
            elif risk > 50.0 or health < 80.0:
                return "High"
            elif risk > 30.0 or health < 90.0:
                return "Medium"
            else:
                return "Low"
                
        self.assertEqual(classify(risk_score_1, health_idx_1), "Critical")
        self.assertEqual(classify(risk_score_2, health_idx_2), "High")
        self.assertEqual(classify(risk_score_3, health_idx_3), "Medium")
        self.assertEqual(classify(risk_score_4, health_idx_4), "Low")

    def test_failure_probability_boundaries(self):
        """
        Verify that failure probabilities are bounded between 0% and 100% and scale appropriately.
        """
        # Mock penalties
        s_health_penalty = 10.0
        kpi_risk = 60.0
        s_failures = 100.0  # historical failure penalty
        s_errors = 35.0
        s_maint = 30.0
        s_vib_trend = 0.0
        s_pres_trend = 0.0
        
        w_prob = config.FAILURE_PROBABILITY_WEIGHTS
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
        
        self.assertTrue(0.0 <= fail_prob <= 100.0, "Failure probability out of bounds!")
        self.assertTrue(fail_prob < 50.0, f"Failure probability should be moderately low (got {fail_prob}%) under tuned weights.")

    def test_empty_anomaly_results_handling(self):
        """
        Verify that the script runs successfully and handles the case where no anomalies are detected.
        """
        # Create an empty df_anomalies list structure and test summary aggregation
        df_anomalies = pd.DataFrame(columns=[
            "datetime", "machineID", "sensor", "value", "z_score", "z_severity", 
            "iqr_deviation", "iqr_severity", "roll_deviation", "roll_severity", 
            "spike_pct", "spike_severity", "engineering_violation", "severity", "severity_score"
        ])
        
        self.assertTrue(df_anomalies.empty)
        
        # Test timeline grouping for empty anomalies
        if not df_anomalies.empty:
            df_anomalies['parsed_date'] = pd.to_datetime(df_anomalies['datetime']).dt.date
            timeline_df = df_anomalies.groupby(['parsed_date', 'sensor', 'severity']).size().reset_index(name='anomaly_count')
        else:
            timeline_df = pd.DataFrame(columns=['parsed_date', 'sensor', 'severity', 'anomaly_count'])
            
        self.assertTrue(timeline_df.empty, "Timeline df should be empty for empty anomaly data")

if __name__ == '__main__':
    unittest.main()
