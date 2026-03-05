-- Schema Verification Script
-- This script verifies that all tables, indexes, and constraints are properly created

-- Check all tables exist
SELECT 
  'Tables Check' as check_type,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) = 5 THEN '✓ PASS'
    ELSE '✗ FAIL'
  END as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('rooms', 'bookings', 'payment_details', 'pricing_rules', 'audit_log');

-- Check rooms table structure
SELECT 
  'Rooms Table Columns' as check_type,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) >= 10 THEN '✓ PASS'
    ELSE '✗ FAIL'
  END as status
FROM information_schema.columns 
WHERE table_name = 'rooms';

-- Check bookings table structure
SELECT 
  'Bookings Table Columns' as check_type,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) >= 13 THEN '✓ PASS'
    ELSE '✗ FAIL'
  END as status
FROM information_schema.columns 
WHERE table_name = 'bookings';

-- Check foreign key constraints
SELECT 
  'Foreign Key Constraints' as check_type,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) >= 2 THEN '✓ PASS'
    ELSE '✗ FAIL'
  END as status
FROM information_schema.table_constraints 
WHERE constraint_type = 'FOREIGN KEY'
  AND table_name IN ('bookings', 'payment_details');

-- Check unique constraints
SELECT 
  'Unique Constraints' as check_type,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) >= 3 THEN '✓ PASS'
    ELSE '✗ FAIL'
  END as status
FROM information_schema.table_constraints 
WHERE constraint_type = 'UNIQUE'
  AND table_name IN ('rooms', 'bookings', 'payment_details');

-- Check check constraints
SELECT 
  'Check Constraints' as check_type,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) >= 8 THEN '✓ PASS'
    ELSE '✗ FAIL'
  END as status
FROM information_schema.table_constraints 
WHERE constraint_type = 'CHECK';

-- Check indexes (excluding primary key indexes)
SELECT 
  'Indexes' as check_type,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) >= 20 THEN '✓ PASS'
    ELSE '✗ FAIL'
  END as status
FROM pg_indexes 
WHERE schemaname = 'public'
  AND tablename IN ('rooms', 'bookings', 'payment_details', 'pricing_rules', 'audit_log')
  AND indexname NOT LIKE '%_pkey';

-- List all tables with row counts
SELECT 
  table_name,
  (SELECT COUNT(*) FROM rooms) as rooms_count,
  (SELECT COUNT(*) FROM bookings) as bookings_count,
  (SELECT COUNT(*) FROM payment_details) as payment_details_count,
  (SELECT COUNT(*) FROM pricing_rules) as pricing_rules_count,
  (SELECT COUNT(*) FROM audit_log) as audit_log_count
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'rooms'
LIMIT 1;

-- Detailed table information
SELECT 
  t.table_name,
  COUNT(c.column_name) as column_count,
  COUNT(DISTINCT tc.constraint_type) as constraint_types
FROM information_schema.tables t
LEFT JOIN information_schema.columns c ON t.table_name = c.table_name
LEFT JOIN information_schema.table_constraints tc ON t.table_name = tc.table_name
WHERE t.table_schema = 'public'
  AND t.table_name IN ('rooms', 'bookings', 'payment_details', 'pricing_rules', 'audit_log')
GROUP BY t.table_name
ORDER BY t.table_name;

-- List all indexes
SELECT 
  tablename,
  indexname,
  indexdef
FROM pg_indexes 
WHERE schemaname = 'public'
  AND tablename IN ('rooms', 'bookings', 'payment_details', 'pricing_rules', 'audit_log')
ORDER BY tablename, indexname;
