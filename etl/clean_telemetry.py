import os
import pandas as pd
import numpy as np
from etl.utils.logger import logger
from etl.utils.validation import standardize_datetime, validate_machine_ids, validate_numeric_column

def clean_telemetry(raw_path):
    """
    Cleans the raw Telemetry dataset:
    - Converts datetime to standardized format (YYYY-MM-DD ...).
    - Converts sensor values (volt, rotate, pressure, vibration) to numeric.
    - Filters/handles impossible sensor readings.
    - Imputes missing sensor values within each machine group using forward/backward fill.
    - Removes duplicate (machineID, datetime) rows.
    - Sorts chronologically by machineID and datetime.
    """
    logger.info(f"Starting Telemetry cleaning from {raw_path}...")
    
    if not os.path.exists(raw_path):
        raise FileNotFoundError(f"Raw Telemetry file not found at: {raw_path}")
        
    # Since telemetry is large, we load it efficiently
    df = pd.read_csv(raw_path)
    total_rows = len(df)
    logger.info(f"Read {total_rows} rows from raw Telemetry.")
    
    # 1. Standardize datetime
    df, dt_corrections, dt_nulls = standardize_datetime(df, 'datetime')
    if dt_nulls > 0:
        logger.warning(f"Found {dt_nulls} invalid or missing datetimes in Telemetry.")
        
    # 2. Validate machineID
    valid_ids_mask = validate_machine_ids(df, 'machineID')
    invalid_ids_count = (~valid_ids_mask).sum()
    if invalid_ids_count > 0:
        logger.warning(f"Found {invalid_ids_count} invalid machine IDs in Telemetry.")
        
    # Drop rows with invalid/missing identifiers (machineID or datetime)
    initial_len = len(df)
    df = df[valid_ids_mask & df['datetime'].notnull()]
    dropped_identifiers = initial_len - len(df)
    if dropped_identifiers > 0:
        logger.warning(f"Dropped {dropped_identifiers} rows due to invalid/missing machineID or datetime.")
        
    # Convert machineID to int
    df['machineID'] = df['machineID'].astype(int)
    
    # 3. Sort chronologically before deduplication and ffill
    df = df.sort_values(by=['machineID', 'datetime'])
    
    # 4. Remove duplicate (machineID, datetime) rows
    dup_mask = df.duplicated(subset=['machineID', 'datetime'], keep='first')
    dup_count = dup_mask.sum()
    if dup_count > 0:
        logger.info(f"Removing {dup_count} duplicate (machineID, datetime) rows in Telemetry.")
        df = df.drop_duplicates(subset=['machineID', 'datetime'], keep='first')
        
    # 5. Convert and validate sensor readings
    sensor_bounds = {
        'volt': (50.0, 300.0),
        'rotate': (100.0, 1000.0),
        'pressure': (30.0, 250.0),
        'vibration': (5.0, 120.0)
    }
    
    corrections_count = 0
    missing_sensor_vals = 0
    
    for sensor, bounds in sensor_bounds.items():
        # Total initial nulls in sensor before cleaning
        initial_nulls = df[sensor].isnull().sum()
        
        # Clean numeric column: coerce types and check range bounds
        cleaned_series, invalid_sensor_count = validate_numeric_column(
            df, sensor, min_val=bounds[0], max_val=bounds[1]
        )
        
        df[sensor] = cleaned_series
        corrections_count += invalid_sensor_count
        missing_sensor_vals += df[sensor].isnull().sum()
        
        if invalid_sensor_count > 0:
            logger.warning(f"Found {invalid_sensor_count} out-of-bounds/invalid sensor readings in {sensor}.")
            
    # 6. Handle missing values (Imputation per machineID using forward then backward fill)
    if missing_sensor_vals > 0:
        logger.info(f"Imputing {missing_sensor_vals} missing/invalid sensor values using ffill/bfill within machine groups.")
        for sensor in sensor_bounds.keys():
            df[sensor] = df.groupby('machineID')[sensor].ffill().bfill()
            
        # Re-check if any missing values remain (e.g. if an entire machine group was empty)
        remaining_missing = df[list(sensor_bounds.keys())].isnull().sum().sum()
        if remaining_missing > 0:
            logger.warning(f"Still have {remaining_missing} missing values after ffill/bfill! Dropping remaining null rows.")
            df = df.dropna(subset=list(sensor_bounds.keys()))
            
    # Final row counts
    valid_rows = len(df)
    invalid_rows = total_rows - valid_rows - dup_count
    
    logger.info(f"Telemetry cleaning completed. Valid: {valid_rows}, Duplicates removed: {dup_count}, Invalid/Dropped: {invalid_rows}.")
    
    stats = {
        "dataset": "Telemetry",
        "total_rows": total_rows,
        "valid_rows": valid_rows,
        "invalid_rows": invalid_rows,
        "duplicates_removed": dup_count,
        "missing_values": missing_sensor_vals,
        "data_type_corrections": dt_corrections + corrections_count
    }
    
    return df, stats
