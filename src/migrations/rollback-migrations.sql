-- Rollback Script: Drop all tables in reverse order
-- WARNING: This will delete all data in the database!
-- Use with caution, especially in production environments.

-- Drop tables in reverse order of creation to respect foreign key constraints
DROP TABLE IF EXISTS audit_log CASCADE;
DROP TABLE IF EXISTS pricing_rules CASCADE;
DROP TABLE IF EXISTS payment_details CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;

-- Verify all tables are dropped
SELECT 
  table_name 
FROM 
  information_schema.tables 
WHERE 
  table_schema = 'public' 
  AND table_name IN ('rooms', 'bookings', 'payment_details', 'pricing_rules', 'audit_log');

-- If the query above returns no rows, all tables have been successfully dropped
