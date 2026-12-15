-- Add ship_to_details to contracts
-- Safe to re-run: skips if column already exists (MySQL 8.0+)

SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'contracts'
    AND COLUMN_NAME = 'ship_to_details'
);

SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE contracts ADD COLUMN ship_to_details TEXT NULL',
  'SELECT ''ship_to_details already exists'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
