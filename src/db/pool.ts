import { Pool, PoolClient, PoolConfig } from 'pg';
import config from '../config';

// PostgreSQL connection pool configuration
const poolConfig: PoolConfig = {
  host: config.database.host,
  port: config.database.port,
  database: config.database.name,
  user: config.database.user,
  password: config.database.password,
  min: config.database.poolMin,
  max: config.database.poolMax,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: config.app.transactionTimeoutMs,
  // Enable statement timeout to prevent long-running queries
  statement_timeout: config.app.transactionTimeoutMs,
};

// Create the connection pool
const pool = new Pool(poolConfig);

// Handle pool errors
pool.on('error', (err: Error) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Connection health check
export async function checkConnection(): Promise<boolean> {
  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    return true;
  } catch (error) {
    console.error('Database connection health check failed:', error);
    return false;
  }
}

// Get a client from the pool
export async function getClient(): Promise<PoolClient> {
  return pool.connect();
}

// Execute a query with the pool
export async function query(text: string, params?: any[]) {
  return pool.query(text, params);
}

// Graceful shutdown
export async function closePool(): Promise<void> {
  await pool.end();
}

export default pool;
