import os
import pandas as pd
from etl.utils.logger import logger
from etl.utils.validation import validate_machine_ids

def clean_machines(raw_path):
    """
    Cleans the raw Machines dataset:
    - Removes duplicate machine IDs
    - Validates machineID uniqueness
    - Validates age is numeric and positive
    - Standardizes model names (lowercase, stripped, model1-4)
    - Removes invalid records
    """
    logger.info(f"Starting Machines cleaning from {raw_path}...")
    
    if not os.path.exists(raw_path):
        raise FileNotFoundError(f"Raw Machines file not found at: {raw_path}")
        
    df = pd.read_csv(raw_path)
    total_rows = len(df)
    logger.info(f"Read {total_rows} rows from raw Machines.")
    
    # 1. Missing values check
    missing_count = df.isnull().sum().sum()
    if missing_count > 0:
        logger.info(f"Found {missing_count} missing values in raw Machines dataset.")
        
    # Drop rows where critical fields are null
    df = df.dropna(subset=['machineID', 'model', 'age'])
    nulls_dropped = total_rows - len(df)
    if nulls_dropped > 0:
        logger.warning(f"Dropped {nulls_dropped} rows with missing critical fields in Machines.")
        
    # 2. Validate machineID is numeric and positive
    valid_ids_mask = validate_machine_ids(df, 'machineID')
    invalid_ids_count = (~valid_ids_mask).sum()
    if invalid_ids_count > 0:
        logger.warning(f"Found {invalid_ids_count} invalid machine IDs.")
    df = df[valid_ids_mask]
    
    # Coerce machineID to integer type
    df['machineID'] = df['machineID'].astype(int)
    
    # 3. Validate age is numeric and positive
    initial_len = len(df)
    df['age'] = pd.to_numeric(df['age'], errors='coerce')
    # Filter out age < 0 or age null
    valid_age_mask = df['age'].notnull() & (df['age'] >= 0)
    invalid_age_count = (~valid_age_mask).sum()
    if invalid_age_count > 0:
        logger.warning(f"Found {invalid_age_count} invalid machine ages.")
    df = df[valid_age_mask]
    df['age'] = df['age'].astype(int)
    
    # 4. Standardize model names
    # Lowercase, stripped, e.g. "model3"
    df['model'] = df['model'].astype(str).str.strip().str.lower()
    
    # Check that model names match the standard pattern 'model1', 'model2', 'model3', 'model4'
    valid_models = {'model1', 'model2', 'model3', 'model4'}
    valid_model_mask = df['model'].isin(valid_models)
    invalid_model_count = (~valid_model_mask).sum()
    if invalid_model_count > 0:
        logger.warning(f"Found {invalid_model_count} invalid model names.")
    df = df[valid_model_mask]
    
    # 5. Remove duplicates based on machineID
    # Save duplicate count
    dup_mask = df.duplicated(subset=['machineID'], keep='first')
    dup_count = dup_mask.sum()
    if dup_count > 0:
        logger.info(f"Removing {dup_count} duplicate machineID rows.")
    df = df.drop_duplicates(subset=['machineID'], keep='first')
    
    # Final dataset
    valid_rows = len(df)
    invalid_rows = total_rows - valid_rows - dup_count
    
    logger.info(f"Machines cleaning completed. Valid: {valid_rows}, Duplicates removed: {dup_count}, Invalid: {invalid_rows}.")
    
    stats = {
        "dataset": "Machines",
        "total_rows": total_rows,
        "valid_rows": valid_rows,
        "invalid_rows": invalid_rows,
        "duplicates_removed": dup_count,
        "missing_values": missing_count,
        "data_type_corrections": int((df['machineID'].dtype != 'O') + (df['age'].dtype != 'O'))
    }
    
    return df, stats
