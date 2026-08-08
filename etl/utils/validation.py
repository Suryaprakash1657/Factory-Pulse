import pandas as pd
import numpy as np
from etl.utils.logger import logger

def standardize_datetime(df, col='datetime'):
    """
    Standardizes the datetime column.
    Converts to pandas datetime and formats as YYYY-MM-DD HH:MM:SS.
    Returns the series, count of corrections/conversions, and count of invalid/missing timestamps.
    """
    if col not in df.columns:
        logger.warning(f"Datetime column '{col}' not found in dataframe.")
        return df, 0, 0
        
    initial_nulls = df[col].isnull().sum()
    
    # Try parsing datetime, coerce errors to NaT
    converted_series = pd.to_datetime(df[col], errors='coerce')
    
    final_nulls = converted_series.isnull().sum()
    invalid_dt_count = final_nulls - initial_nulls
    
    # Format to string format YYYY-MM-DD HH:MM:SS
    formatted_series = converted_series.dt.strftime('%Y-%m-%d %H:%M:%S')
    
    # We return the formatted series
    df_copy = df.copy()
    df_copy[col] = formatted_series
    
    corrections = len(df) - final_nulls - (df[col] == formatted_series).sum()
    
    return df_copy, corrections, final_nulls

def validate_machine_ids(df, machine_id_col='machineID'):
    """
    Validates machine IDs: must be numeric and > 0.
    Returns a boolean mask of valid machine IDs.
    """
    if machine_id_col not in df.columns:
        logger.warning(f"Machine ID column '{machine_id_col}' not found.")
        return pd.Series(False, index=df.index)
        
    # Attempt to coerce to numeric, fill NaN with -1
    numeric_ids = pd.to_numeric(df[machine_id_col], errors='coerce')
    
    valid_mask = numeric_ids.notnull() & (numeric_ids > 0)
    return valid_mask

def validate_numeric_column(df, col, min_val=None, max_val=None):
    """
    Validates that a column is numeric and optionally falls within [min_val, max_val].
    Returns:
      - cleaned_series: series with non-numeric coerced to NaN, and out of bounds set to NaN or filtered.
      - invalid_count: count of rows that were non-numeric or out of bounds.
    """
    if col not in df.columns:
        return df[col], 0
        
    series = pd.to_numeric(df[col], errors='coerce')
    initial_nans = df[col].isnull().sum()
    new_nans = series.isnull().sum() - initial_nans
    
    out_of_bounds_count = 0
    if min_val is not None:
        out_of_bounds_count += (series < min_val).sum()
    if max_val is not None:
        out_of_bounds_count += (series > max_val).sum()
        
    invalid_mask = series.isnull()
    if min_val is not None:
        invalid_mask = invalid_mask | (series < min_val)
    if max_val is not None:
        invalid_mask = invalid_mask | (series > max_val)
        
    invalid_count = invalid_mask.sum() - initial_nans
    
    # Clean the out of bounds values by setting them to NaN so they can be handled/imputed
    cleaned_series = series.mask(invalid_mask)
    
    return cleaned_series, invalid_count
