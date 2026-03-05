import {
  withTransaction,
  withTransactionRetry,
  selectForUpdate,
  IsolationLevel,
} from '../transaction';
import * as poolModule from '../pool';

// Mock the pool module
jest.mock('../pool');

describe('Transaction Utilities', () => {
  let mockClient: any;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockClient = {
      query: jest.fn(),
      release: jest.fn(),
    };
    
    (poolModule.getClient as jest.Mock).mockResolvedValue(mockClient);
  });
  
  describe('withTransaction', () => {
    it('should execute callback within a transaction and commit', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const callback = jest.fn().mockResolvedValue({ success: true });
      
      const result = await withTransaction(callback);
      
      expect(result).toEqual({ success: true });
      expect(mockClient.query).toHaveBeenCalledWith('BEGIN TRANSACTION ISOLATION LEVEL READ COMMITTED');
      expect(callback).toHaveBeenCalledWith(mockClient);
      expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
      expect(mockClient.release).toHaveBeenCalled();
    });
    
    it('should use specified isolation level', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const callback = jest.fn().mockResolvedValue({ success: true });
      
      await withTransaction(callback, { isolationLevel: IsolationLevel.SERIALIZABLE });
      
      expect(mockClient.query).toHaveBeenCalledWith('BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE');
    });
    
    it('should set statement timeout when specified', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const callback = jest.fn().mockResolvedValue({ success: true });
      
      await withTransaction(callback, { timeout: 5000 });
      
      expect(mockClient.query).toHaveBeenCalledWith('SET LOCAL statement_timeout = 5000');
    });
    
    it('should rollback transaction on error', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const error = new Error('Test error');
      const callback = jest.fn().mockRejectedValue(error);
      
      await expect(withTransaction(callback)).rejects.toThrow('Test error');
      
      expect(mockClient.query).toHaveBeenCalledWith('BEGIN TRANSACTION ISOLATION LEVEL READ COMMITTED');
      expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockClient.release).toHaveBeenCalled();
    });
    
    it('should release client even if rollback fails', async () => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [], rowCount: 0 } as any) // BEGIN
        .mockRejectedValueOnce(new Error('Rollback failed')); // ROLLBACK
      
      const callback = jest.fn().mockRejectedValue(new Error('Callback error'));
      
      await expect(withTransaction(callback)).rejects.toThrow();
      
      expect(mockClient.release).toHaveBeenCalled();
    });
  });
  
  describe('selectForUpdate', () => {
    it('should append FOR UPDATE to query', async () => {
      mockClient.query.mockResolvedValue({ rows: [{ id: 1 }], rowCount: 1 } as any);
      
      await selectForUpdate(mockClient, 'SELECT * FROM rooms WHERE id = $1', [1]);
      
      expect(mockClient.query).toHaveBeenCalledWith(
        'SELECT * FROM rooms WHERE id = $1 FOR UPDATE',
        [1]
      );
    });
    
    it('should not duplicate FOR UPDATE if already present', async () => {
      mockClient.query.mockResolvedValue({ rows: [{ id: 1 }], rowCount: 1 } as any);
      
      await selectForUpdate(mockClient, 'SELECT * FROM rooms WHERE id = $1 FOR UPDATE', [1]);
      
      expect(mockClient.query).toHaveBeenCalledWith(
        'SELECT * FROM rooms WHERE id = $1 FOR UPDATE',
        [1]
      );
    });
    
    it('should handle queries without parameters', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      await selectForUpdate(mockClient, 'SELECT * FROM rooms');
      
      expect(mockClient.query).toHaveBeenCalledWith('SELECT * FROM rooms FOR UPDATE', undefined);
    });
  });
  
  describe('withTransactionRetry', () => {
    it('should succeed on first attempt', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const callback = jest.fn().mockResolvedValue({ success: true });
      
      const result = await withTransactionRetry(callback);
      
      expect(result).toEqual({ success: true });
      expect(callback).toHaveBeenCalledTimes(1);
    });
    
    it('should retry on deadlock error', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const deadlockError = Object.assign(new Error('Deadlock'), { code: '40P01' });
      const callback = jest.fn()
        .mockRejectedValueOnce(deadlockError)
        .mockResolvedValueOnce({ success: true });
      
      const result = await withTransactionRetry(callback, {}, 3);
      
      expect(result).toEqual({ success: true });
      expect(callback).toHaveBeenCalledTimes(2);
    });
    
    it('should retry on serialization failure', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const serializationError = Object.assign(new Error('Serialization failure'), { code: '40001' });
      const callback = jest.fn()
        .mockRejectedValueOnce(serializationError)
        .mockResolvedValueOnce({ success: true });
      
      const result = await withTransactionRetry(callback, {}, 3);
      
      expect(result).toEqual({ success: true });
      expect(callback).toHaveBeenCalledTimes(2);
    });
    
    it('should not retry on non-retryable errors', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const error = new Error('Non-retryable error');
      const callback = jest.fn().mockRejectedValue(error);
      
      await expect(withTransactionRetry(callback, {}, 3)).rejects.toThrow('Non-retryable error');
      
      expect(callback).toHaveBeenCalledTimes(1);
    });
    
    it('should throw after max retries', async () => {
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const deadlockError = Object.assign(new Error('Deadlock'), { code: '40P01' });
      const callback = jest.fn().mockRejectedValue(deadlockError);
      
      await expect(withTransactionRetry(callback, {}, 3)).rejects.toThrow('Deadlock');
      
      expect(callback).toHaveBeenCalledTimes(3);
    });
    
    it('should apply exponential backoff between retries', async () => {
      jest.useFakeTimers();
      mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 } as any);
      
      const deadlockError = Object.assign(new Error('Deadlock'), { code: '40P01' });
      const callback = jest.fn()
        .mockRejectedValueOnce(deadlockError)
        .mockRejectedValueOnce(deadlockError)
        .mockResolvedValueOnce({ success: true });
      
      const promise = withTransactionRetry(callback, {}, 3);
      
      // Fast-forward through backoff delays
      await jest.advanceTimersByTimeAsync(100); // First retry after 100ms
      await jest.advanceTimersByTimeAsync(200); // Second retry after 200ms
      
      const result = await promise;
      
      expect(result).toEqual({ success: true });
      expect(callback).toHaveBeenCalledTimes(3);
      
      jest.useRealTimers();
    });
  });
});
