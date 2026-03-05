/**
 * Database Migration Runner
 * 
 * This script executes all SQL migration files in order to set up the database schema.
 * It can be run using: npm run migrate or ts-node src/migrations/run-migrations.ts
 */

import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Database configuration from environment variables
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'hotel_booking',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Migration files in execution order
const migrationFiles = [
  '001_create_rooms_table.sql',
  '002_create_bookings_table.sql',
  '003_create_payment_details_table.sql',
  '004_create_pricing_rules_table.sql',
  '005_create_audit_log_table.sql',
];

/**
 * Execute a single migration file
 */
async function executeMigration(filename: string): Promise<void> {
  const filePath = path.join(__dirname, filename);
  const sql = fs.readFileSync(filePath, 'utf-8');
  
  console.log(`Executing migration: ${filename}...`);
  
  try {
    await pool.query(sql);
    console.log(`✓ Successfully executed ${filename}`);
  } catch (error) {
    console.error(`✗ Failed to execute ${filename}:`, error);
    throw error;
  }
}

/**
 * Run all migrations in order
 */
async function runMigrations(): Promise<void> {
  console.log('Starting database migrations...\n');
  
  try {
    // Test database connection
    await pool.query('SELECT NOW()');
    console.log('✓ Database connection established\n');
    
    // Execute each migration file
    for (const file of migrationFiles) {
      await executeMigration(file);
    }
    
    console.log('\n✓ All migrations completed successfully!');
  } catch (error) {
    console.error('\n✗ Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run migrations if this script is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('\nDatabase schema is ready.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\nMigration process failed:', error);
      process.exit(1);
    });
}

export { runMigrations };
