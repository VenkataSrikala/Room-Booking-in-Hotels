import { PaymentDetailsRepository } from '../PaymentDetailsRepository';
import { query } from '../../db/pool';
import { PoolClient } from 'pg';

// Mock the database modules
jest.mock('../../db/pool');

const mockQuery = query as jest.MockedFunction<typeof query>;

describe('PaymentDetailsRepository', () => {
  let repository: PaymentDetailsRepository;

  beforeEach(() => {
    repository = new PaymentDetailsRepository();
    jest.clearAllMocks();
  });

  describe('savePaymentDetails', () => {
    it('should save payment details and return them', async () => {
      const bookingId = '123e4567-e89b-12d3-a456-426614174000';
      const paymentData = {
        paymentId: 'pay_123456',
        transactionId: 'txn_789012',
        paymentMethod: 'UPI',
        amount: 5000,
        status: 'completed',
        paidAt: new Date('2024-01-15T10:30:00Z'),
      };

      const mockPaymentDetails = {
        paymentId: paymentData.paymentId,
        transactionId: paymentData.transactionId,
        paymentMethod: paymentData.paymentMethod,
        amount: '5000.00',
        status: paymentData.status,
        paidAt: paymentData.paidAt,
      };

      mockQuery.mockResolvedValue({
        rows: [mockPaymentDetails],
        command: 'INSERT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.savePaymentDetails(bookingId, paymentData);

      expect(result).toEqual({
        ...mockPaymentDetails,
        amount: 5000,
      });
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO payment_details'),
        [
          bookingId,
          paymentData.paymentId,
          paymentData.transactionId,
          paymentData.paymentMethod,
          paymentData.amount,
          paymentData.status,
          paymentData.paidAt,
        ]
      );
    });

    it('should save payment details with optional fields as null', async () => {
      const bookingId = '123e4567-e89b-12d3-a456-426614174000';
      const paymentData = {
        paymentId: 'pay_123456',
        amount: 5000,
        status: 'pending',
      };

      const mockPaymentDetails = {
        paymentId: paymentData.paymentId,
        transactionId: null,
        paymentMethod: null,
        amount: '5000.00',
        status: paymentData.status,
        paidAt: null,
      };

      mockQuery.mockResolvedValue({
        rows: [mockPaymentDetails],
        command: 'INSERT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.savePaymentDetails(bookingId, paymentData);

      expect(result).toEqual({
        ...mockPaymentDetails,
        amount: 5000,
      });
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO payment_details'),
        [
          bookingId,
          paymentData.paymentId,
          null,
          null,
          paymentData.amount,
          paymentData.status,
          null,
        ]
      );
    });

    it('should use provided client when in transaction', async () => {
      const bookingId = '123e4567-e89b-12d3-a456-426614174000';
      const paymentData = {
        paymentId: 'pay_123456',
        amount: 5000,
        status: 'pending',
      };

      const mockPaymentDetails = {
        paymentId: paymentData.paymentId,
        transactionId: null,
        paymentMethod: null,
        amount: '5000.00',
        status: paymentData.status,
        paidAt: null,
      };

      const mockClient = {
        query: jest.fn().mockResolvedValue({
          rows: [mockPaymentDetails],
          command: 'INSERT',
          rowCount: 1,
          oid: 0,
          fields: [],
        }),
      } as unknown as PoolClient;

      const result = await repository.savePaymentDetails(bookingId, paymentData, mockClient);

      expect(result).toEqual({
        ...mockPaymentDetails,
        amount: 5000,
      });
      expect(mockClient.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO payment_details'),
        expect.any(Array)
      );
      expect(mockQuery).not.toHaveBeenCalled();
    });
  });

  describe('getPaymentDetailsByBooking', () => {
    it('should return payment details when found', async () => {
      const bookingId = '123e4567-e89b-12d3-a456-426614174000';
      const mockPaymentDetails = {
        paymentId: 'pay_123456',
        transactionId: 'txn_789012',
        paymentMethod: 'UPI',
        amount: '5000.00',
        status: 'completed',
        paidAt: new Date('2024-01-15T10:30:00Z'),
      };

      mockQuery.mockResolvedValue({
        rows: [mockPaymentDetails],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.getPaymentDetailsByBooking(bookingId);

      expect(result).toEqual({
        ...mockPaymentDetails,
        amount: 5000,
      });
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [bookingId]
      );
    });

    it('should return null when payment details not found', async () => {
      const bookingId = 'non-existent-id';

      mockQuery.mockResolvedValue({
        rows: [],
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      const result = await repository.getPaymentDetailsByBooking(bookingId);

      expect(result).toBeNull();
    });
  });

  describe('updatePaymentStatus', () => {
    it('should update payment status only', async () => {
      const paymentId = 'pay_123456';
      const newStatus = 'completed';

      const mockUpdatedPayment = {
        paymentId,
        transactionId: 'txn_789012',
        paymentMethod: 'UPI',
        amount: '5000.00',
        status: newStatus,
        paidAt: new Date('2024-01-15T10:30:00Z'),
      };

      mockQuery.mockResolvedValue({
        rows: [mockUpdatedPayment],
        command: 'UPDATE',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.updatePaymentStatus(paymentId, newStatus);

      expect(result).toEqual({
        ...mockUpdatedPayment,
        amount: 5000,
      });
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE payment_details'),
        [paymentId, newStatus]
      );
    });

    it('should update payment status with additional data', async () => {
      const paymentId = 'pay_123456';
      const newStatus = 'completed';
      const additionalData = {
        transactionId: 'txn_new_123',
        paymentMethod: 'Credit Card',
        paidAt: new Date('2024-01-15T10:30:00Z'),
      };

      const mockUpdatedPayment = {
        paymentId,
        transactionId: additionalData.transactionId,
        paymentMethod: additionalData.paymentMethod,
        amount: '5000.00',
        status: newStatus,
        paidAt: additionalData.paidAt,
      };

      mockQuery.mockResolvedValue({
        rows: [mockUpdatedPayment],
        command: 'UPDATE',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.updatePaymentStatus(paymentId, newStatus, additionalData);

      expect(result).toEqual({
        ...mockUpdatedPayment,
        amount: 5000,
      });
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE payment_details'),
        expect.arrayContaining([
          paymentId,
          newStatus,
          additionalData.transactionId,
          additionalData.paymentMethod,
          additionalData.paidAt,
        ])
      );
    });

    it('should update payment status with partial additional data', async () => {
      const paymentId = 'pay_123456';
      const newStatus = 'completed';
      const additionalData = {
        transactionId: 'txn_new_123',
      };

      const mockUpdatedPayment = {
        paymentId,
        transactionId: additionalData.transactionId,
        paymentMethod: 'UPI',
        amount: '5000.00',
        status: newStatus,
        paidAt: new Date('2024-01-15T10:30:00Z'),
      };

      mockQuery.mockResolvedValue({
        rows: [mockUpdatedPayment],
        command: 'UPDATE',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.updatePaymentStatus(paymentId, newStatus, additionalData);

      expect(result).toEqual({
        ...mockUpdatedPayment,
        amount: 5000,
      });
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE payment_details'),
        [paymentId, newStatus, additionalData.transactionId]
      );
    });

    it('should throw error when payment not found', async () => {
      const paymentId = 'non-existent-id';
      const newStatus = 'completed';

      mockQuery.mockResolvedValue({
        rows: [],
        command: 'UPDATE',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      await expect(
        repository.updatePaymentStatus(paymentId, newStatus)
      ).rejects.toThrow(`Payment with ID ${paymentId} not found`);
    });
  });
});
