import os
import shutil
import pandas as pd
from etl.utils.logger import logger

def copy_raw_files(source_dir, dest_dir):
    """
    Copies the 5 raw PdM CSV files from the source directory to the destination directory.
    """
    raw_files = [
        "PdM_telemetry.csv",
        "PdM_errors.csv",
        "PdM_failures.csv",
        "PdM_maint.csv",
        "PdM_machines.csv"
    ]
    
    os.makedirs(dest_dir, exist_ok=True)
    
    for filename in raw_files:
        src_path = os.path.join(source_dir, filename)
        dest_path = os.path.join(dest_dir, filename)
        
        if os.path.exists(src_path):
            logger.info(f"Copying {filename} from {source_dir} to {dest_dir}...")
            shutil.copy2(src_path, dest_path)
        else:
            if os.path.exists(dest_path):
                logger.info(f"File {filename} already exists in {dest_dir}. Skipping copy.")
            else:
                logger.warning(f"Source file {src_path} not found and does not exist in destination!")

def save_cleaned_dataframe(df, filename, output_dir):
    """
    Saves the cleaned DataFrame to the output directory as a CSV.
    """
    os.makedirs(output_dir, exist_ok=True)
    dest_path = os.path.join(output_dir, filename)
    logger.info(f"Saving cleaned dataset to {dest_path}...")
    df.to_csv(dest_path, index=False)
    logger.info(f"Saved {len(df)} rows to {filename}.")
