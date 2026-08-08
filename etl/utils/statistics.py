import os
import pandas as pd
import numpy as np
import json
from etl.utils.logger import logger

def compute_statistics_and_reports(datasets, raw_stats, reports_dir):
    """
    Computes summary statistics, missing value report, outlier summary, and data quality score.
    Parameters:
    - datasets: dict of {name: df} for cleaned datasets.
    - raw_stats: dict of {name: stats} from the cleaning step (contains total_rows, duplicates_removed, invalid_rows, missing_values, etc.).
    - reports_dir: path to save the generated report CSVs/JSON.
    """
    logger.info("Computing statistics, outlier detection, and data quality score...")
    
    # Ensure reports directory exists
    os.makedirs(reports_dir, exist_ok=True)
    
    # --------------------------------------------------
    # 1. Summary Statistics for numerical columns
    # --------------------------------------------------
    summary_rows = []
    
    for name, df in datasets.items():
        # Identify numeric columns (int or float)
        numeric_cols = df.select_dtypes(include=[np.number]).columns
        
        for col in numeric_cols:
            col_data = df[col].dropna().values
            if len(col_data) == 0:
                continue
                
            # Compute stats using numpy where possible
            mean_val = np.mean(col_data)
            median_val = np.median(col_data)
            std_val = np.std(col_data)
            min_val = np.min(col_data)
            max_val = np.max(col_data)
            
            # Quartiles
            q25 = np.percentile(col_data, 25)
            q50 = np.percentile(col_data, 50)
            q75 = np.percentile(col_data, 75)
            
            # Missing and unique count in cleaned df
            missing_count = int(df[col].isnull().sum())
            unique_count = int(df[col].nunique())
            
            summary_rows.append({
                "Dataset": name,
                "Column": col,
                "Mean": mean_val,
                "Median": median_val,
                "Standard Deviation": std_val,
                "Minimum": min_val,
                "Maximum": max_val,
                "25th Percentile": q25,
                "50th Percentile (Median)": q50,
                "75th Percentile": q75,
                "Missing Values": missing_count,
                "Unique Values": unique_count
            })
            
    summary_df = pd.DataFrame(summary_rows)
    summary_path = os.path.join(reports_dir, "summary_statistics.csv")
    summary_df.to_csv(summary_path, index=False)
    logger.info(f"Saved summary statistics to {summary_path}")
    
    # --------------------------------------------------
    # 2. Missing Value Report
    # --------------------------------------------------
    missing_report_rows = []
    for name, df in datasets.items():
        total_len = len(df)
        for col in df.columns:
            missing_count = int(df[col].isnull().sum())
            missing_pct = (missing_count / total_len * 100) if total_len > 0 else 0.0
            missing_report_rows.append({
                "Dataset": name,
                "Column": col,
                "Missing Count": missing_count,
                "Missing Percentage": missing_pct
            })
            
    missing_df = pd.DataFrame(missing_report_rows)
    missing_path = os.path.join(reports_dir, "missing_value_report.csv")
    missing_df.to_csv(missing_path, index=False)
    logger.info(f"Saved missing value report to {missing_path}")
    
    # --------------------------------------------------
    # 3. Outlier Detection using IQR Method
    # --------------------------------------------------
    outlier_rows = []
    total_outliers_count = 0
    
    for name, df in datasets.items():
        numeric_cols = df.select_dtypes(include=[np.number]).columns
        # Do not flag machineID as outlier (since it's a nominal key, not a physical metric)
        # However, we can include it in output if user requests "every numeric column",
        # let's calculate for all numeric columns but log it accurately.
        for col in numeric_cols:
            col_data = df[col].dropna().values
            total_len = len(col_data)
            if total_len == 0:
                continue
                
            q25, q75 = np.percentile(col_data, [25, 75])
            iqr = q75 - q25
            lower_bound = q25 - 1.5 * iqr
            upper_bound = q75 + 1.5 * iqr
            
            outliers = col_data[(col_data < lower_bound) | (col_data > upper_bound)]
            outlier_count = len(outliers)
            outlier_pct = (outlier_count / total_len * 100) if total_len > 0 else 0.0
            
            # Avoid counting machineID anomalies as physical outliers in our logging count
            if col != 'machineID':
                total_outliers_count += outlier_count
                
            outlier_rows.append({
                "Dataset": name,
                "Column": col,
                "Outlier Count": outlier_count,
                "Percentage of Outliers": outlier_pct
            })
            
    outliers_df = pd.DataFrame(outlier_rows)
    outliers_path = os.path.join(reports_dir, "outlier_summary.csv")
    outliers_df.to_csv(outliers_path, index=False)
    logger.info(f"Saved outlier summary to {outliers_path}")
    
    # --------------------------------------------------
    # 4. Data Quality Score
    # --------------------------------------------------
    dq_scores = {}
    
    # Calculate dataset-wise quality metrics and overall scores
    # Completeness = valid_rows / (total_rows) or based on missing values from raw data
    # Duplicate records = duplicates_removed
    # Missing values = missing_values count in raw
    # Invalid values = invalid_rows count in raw
    
    total_raw_rows = 0
    total_valid_rows = 0
    total_duplicates = 0
    total_missing = 0
    total_invalid = 0
    
    for name, rstats in raw_stats.items():
        total_raw_rows += rstats.get("total_rows", 0)
        total_valid_rows += rstats.get("valid_rows", 0)
        total_duplicates += rstats.get("duplicates_removed", 0)
        total_missing += rstats.get("missing_values", 0)
        total_invalid += rstats.get("invalid_rows", 0)
        
    # Completeness rate: fraction of non-missing values in raw dataset
    # We can define Completeness = 1 - (total_missing / total_raw_rows)
    completeness_score = 1.0 - (total_missing / total_raw_rows) if total_raw_rows > 0 else 1.0
    
    # Duplicate rate: 1 - (total_duplicates / total_raw_rows)
    duplicate_score = 1.0 - (total_duplicates / total_raw_rows) if total_raw_rows > 0 else 1.0
    
    # Validity rate: 1 - (total_invalid / total_raw_rows)
    validity_score = 1.0 - (total_invalid / total_raw_rows) if total_raw_rows > 0 else 1.0
    
    # Overall Quality Score is weighted average of Completeness, Uniqueness (1-duplicates), and Validity.
    # Let's say:
    # 50% Completeness, 30% Validity, 20% Uniqueness
    overall_score = (completeness_score * 0.5 + validity_score * 0.3 + duplicate_score * 0.2) * 100.0
    
    dq_scores = {
        "completeness": round(float(completeness_score), 4),
        "duplicate_records": int(total_duplicates),
        "duplicate_score": round(float(duplicate_score), 4),
        "missing_values": int(total_missing),
        "invalid_values": int(total_invalid),
        "validity_score": round(float(validity_score), 4),
        "overall_quality_score": round(float(overall_score), 2),
        "dataset_details": {}
    }
    
    for name, rstats in raw_stats.items():
        ds_raw = rstats.get("total_rows", 0)
        ds_missing = rstats.get("missing_values", 0)
        ds_dups = rstats.get("duplicates_removed", 0)
        ds_invalid = rstats.get("invalid_rows", 0)
        
        ds_comp = 1.0 - (ds_missing / ds_raw) if ds_raw > 0 else 1.0
        ds_dup_score = 1.0 - (ds_dups / ds_raw) if ds_raw > 0 else 1.0
        ds_val_score = 1.0 - (ds_invalid / ds_raw) if ds_raw > 0 else 1.0
        
        dq_scores["dataset_details"][name] = {
            "total_rows_raw": int(ds_raw),
            "valid_rows_cleaned": int(rstats.get("valid_rows", 0)),
            "completeness": round(float(ds_comp), 4),
            "duplicates_count": int(ds_dups),
            "missing_count": int(ds_missing),
            "invalid_count": int(ds_invalid),
            "validity_score": round(float(ds_val_score), 4)
        }
        
    dq_path = os.path.join(reports_dir, "data_quality_score.json")
    with open(dq_path, "w", encoding="utf-8") as f:
        json.dump(dq_scores, f, indent=4)
    logger.info(f"Saved data quality score to {dq_path}")
    
    return total_outliers_count
