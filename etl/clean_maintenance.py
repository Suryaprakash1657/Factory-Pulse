import os
import pandas as pd
from etl.utils.logger import logger
from etl.utils.validation import standardize_datetime, validate_machine_ids

def clean_maintenance(raw_path):
    """
    Cleans the raw Maintenance dataset:
    - Removes duplicate maintenance events
    - Validates machine IDs
    - Standardizes component names
    - Standardizes timestamps
    """
    logger.info(f"Starting Maintenance cleaning from {raw_path}...")
    
    if not os.path.exists(raw_path):
        raise FileNotFoundError(f"Raw Maintenance file not found at: {raw_path}")
        
    df = pd.read_csv(raw_path)
    total_rows = len(df)
    logger.info(f"Read {total_rows} rows from raw Maintenance.")
    
    # 1. Missing values check
    missing_count = df.isnull().sum().sum()
    if missing_count > 0:
        logger.info(f"Found {missing_count} missing values in raw Maintenance.")
        
    # Drop rows where critical fields are null
    df = df.dropna(subset=['machineID', 'datetime', 'comp'])
    
    # 2. Standardize datetime
    df, dt_corrections, dt_nulls = standardize_datetime(df, 'datetime')
    df = df[df['datetime'].notnull()]
    
    # 3. Validate machine IDs
    valid_ids_mask = validate_machine_ids(df, 'machineID')
    invalid_ids_count = (~valid_ids_mask).sum()
    if invalid_ids_count > 0:
        logger.warning(f"Found {invalid_ids_count} invalid machine IDs in Maintenance.")
    df = df[valid_ids_mask]
    df['machineID'] = df['machineID'].astype(int)
    
    # 4. Standardize component names
    df['comp'] = df['comp'].astype(str).str.strip().str.lower()
    
    # Make sure component name matches "comp1" to "comp4" or similar component name pattern
    valid_comp_mask = df['comp'].str.match(r'^comp\d+$')
    invalid_comps = (~valid_comp_mask).sum()
    if invalid_comps > 0:
        logger.warning(f"Found {invalid_comps} invalid component names.")
    df = df[valid_comp_mask]
    
    # 5. Remove duplicate rows (maintenance events)
    dup_mask = df.duplicated(keep='first')
    dup_count = dup_mask.sum()
    if dup_count > 0:
        logger.info(f"Removing {dup_count} duplicate maintenance rows.")
    df = df.drop_duplicates(keep='first')
    
    # Sort by machineID and datetime
    df = df.sort_values(by=['machineID', 'datetime'])
    
    # Final counts
    valid_rows = len(df)
    invalid_rows = total_rows - valid_rows - dup_count
    
    logger.info(f"Maintenance cleaning completed. Valid: {valid_rows}, Duplicates removed: {dup_count}, Invalid/Dropped: {invalid_rows}.")
    
    stats = {
        "dataset": "Maintenance",
        "total_rows": total_rows,
        "valid_rows": valid_rows,
        "invalid_rows": invalid_rows,
        "duplicates_removed": dup_count,
        "missing_values": missing_count,
        "data_type_corrections": dt_corrections
    }
    
    return df, stats
