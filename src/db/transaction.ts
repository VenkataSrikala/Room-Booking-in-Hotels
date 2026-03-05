import { PoolClient } from 'pg';
import { getClient } from './pool';

/**
 * Transaction isolation levels
 * SERIALIZABLE is used for booking operations to prevent phantom reads
 */
export enum IsolationLevel {
  READ_COMMITTED = 'READ COMMITTED',
  REPEATABLE_READ = 'REPEATABLE READ',
  SERIALIZABLE = 'SERIALIZABLE',
}

/**
 * Transaction options
 */
export interface TransactionOptions {
  isolationLevel?: IsolationLevel;
  timeout?: number;
}

/**
 * Execute a function within a database transaction
 * Provides automatic commit/rollback and connection management
 * 
 * @param callback - Function to execute within the transaction
 * @param options - Transaction options (isolation level, timeout)
 * @returns Result of the callback function
 * 
 * @example
 * const result = await withTransaction(async (client) => {
 *   await client.query('INSERT INTO bookings ...');
 *   await client.query('UPDATE rooms ...');
 *   return { success: true };
 * }, { isolationLevel: IsolationLevel.SERIALIZABLE });
 */
export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>,
  options: TransactionOptions = {}
): Promise<T> {
  const client = await getClient();
  
  try {
    // Begin transaction with specified isolation level
    const isolationLevel = options.isolationLevel || IsolationLevel.READ_COMMITTED;
    await client.query(`BEGIN TRANSACTION ISOLATION LEVEL ${isolationLevel}`);
    
    // Set statement timeout if specified
    if (options.timeout) {
      await client.query(`SET LOCAL statement_timeout = ${options.timeout}`);
    }
    
    // Execute the callback
    const result = await callback(client);
    
    // Commit transaction
    await client.query('COMMIT');
    
    return result;
  } catch (error) {
    // Rollback transaction on error
    await client.query('ROLLBACK');
    throw error;
  } finally {
    // Always release the client back to the pool
    client.release();
  }
}

/**
 * Execute a SELECT FOR UPDATE query to lock rows for update
 * Used for pessimistic locking to prevent concurrent modifications
 * 
 * @param client - Database client (must be within a transaction)
 * @param query - SELECT query (FOR UPDATE will be appended)
 * @param params - Query parameters
 * @returns Query result
 * 
 * @example
 * await withTransaction(async (client) => {
 *   const room = await selectForUpdate(
 *     client,
 *     'SELECT * FROM rooms WHERE room_id = $1',
 *     [roomId]
 *   );
 *   // Room is now locked until transaction completes
 * });
 */
export async function selectForUpdate(
  client: PoolClient,
  query: string,
  params?: any[]
) {
  // Ensure the query ends with FOR UPDATE
  const lockQuery = query.trim().toUpperCase().endsWith('FOR UPDATE')
    ? query
    : `${query} FOR UPDATE`;
  
  return client.query(lockQuery, params);
}

/**
 * Execute multiple queries in a transaction with retry logic
 * Useful for handling deadlocks and serialization failures
 * 
 * @param callback - Function to execute within the transaction
 * @param options - Transaction options
 * @param maxRetries - Maximum number of retry attempts
 * @returns Result of the callback function
 */
export async function withTransactionRetry<T>(
  callback: (client: PoolClient) => Promise<T>,
  options: TransactionOptions = {},
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error | undefined;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await withTransaction(callback, options);
    } catch (error: any) {
      lastError = error;
      
      // Check if error is retryable (deadlock, serialization failure)
      const isRetryable = 
        error.code === '40P01' || // deadlock_detected
        error.code === '40001';    // serialization_failure
      
      if (!isRetryable || attempt === maxRetries - 1) {
        throw error;
      }
      
      // Exponential backoff before retry
      const backoffMs = Math.pow(2, attempt) * 100;
      await new Promise(resolve => setTimeout(resolve, backoffMs));
    }
  }
  
  throw lastError;
}
