import { Pool } from 'pg';
import { checkConnection, getClient, query, closePool } from '../pool';

// Mock pg Pool
jest.mock('pg', () => {
  const mockQuery = jest.fn();
  const mockConnect = jest.fn();
  const mockEnd = jest.fn();
  const mockOn = jest.fn();
  
  return {
    Pool: jest.fn(() => ({
      query: mockQuery,
      connect: mockConnect,
      end: mockEnd,
      on: mockOn,
    })),
  };
});

describe('Database Pool', () => {
  let mockPool: any;
  
  beforeEach(() => {
    jest.clearAllMocks();
    mockPool = new Pool();
  });
  
  describe('checkConnection', () => {
    it('should return true when connection is healthy', async () => {
      const mockClient = {
        query: jest.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] }),
        release: jest.fn(),
      };
      
      mockPool.connect.mockResolvedValue(mockClient);
      
      const result = await checkConnection();
      
      expect(result).toBe(true);
      expect(mockClient.query).toHaveBeenCalledWith('SELECT 1');
      expect(mockClient.release).toHaveBeenCalled();
    });
    
    it('should return false when connection fails', async () => {
      mockPool.connect.mockRejectedValue(new Error('Connection failed'));
      
      const result = await checkConnection();
      
      expect(result).toBe(false);
    });
  });
  
  describe('getClient', () => {
    it('should return a client from the pool', async () => {
      const mockClient = { query: jest.fn(), release: jest.fn() };
      mockPool.connect.mockResolvedValue(mockClient);
      
      const client = await getClient();
      
      expect(client).toBe(mockClient);
      expect(mockPool.connect).toHaveBeenCalled();
    });
  });
  
  describe('query', () => {
    it('should execute a query with parameters', async () => {
      const mockResult = { rows: [{ id: 1 }], rowCount: 1 };
      mockPool.query.mockResolvedValue(mockResult);
      
      const result = await query('SELECT * FROM rooms WHERE id = $1', [1]);
      
      expect(result).toBe(mockResult);
      expect(mockPool.query).toHaveBeenCalledWith('SELECT * FROM rooms WHERE id = $1', [1]);
    });
    
    it('should execute a query without parameters', async () => {
      const mockResult = { rows: [], rowCount: 0 };
      mockPool.query.mockResolvedValue(mockResult);
      
      const result = await query('SELECT * FROM rooms');
      
      expect(result).toBe(mockResult);
      expect(mockPool.query).toHaveBeenCalledWith('SELECT * FROM rooms', undefined);
    });
  });
  
  describe('closePool', () => {
    it('should close the pool gracefully', async () => {
      mockPool.end.mockResolvedValue(undefined);
      
      await closePool();
      
      expect(mockPool.end).toHaveBeenCalled();
    });
  });
});
