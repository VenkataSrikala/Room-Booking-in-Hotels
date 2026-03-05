import { BookingRepository } from '../BookingRepository';
import { query } from '../../db/pool';
import { withTransaction } from '../../db/transaction';

// Mock the database modules
jest.mock('../../db/pool');
jest.mock('../../db/transaction');

const mockQuery = query as jest.MockedFunction<typeof query>;
const mockWithTransaction = withTransaction as jest.MockedFunction<typeof withTransaction>;

describe('BookingRepository', () => {
  let repository: BookingRepository;
  const testRoomId = '123e4567-e89b-12d3-a456-426614174000';

  beforeEach(() => {
    repository = new BookingRepository();
    jest.clearAllMocks();
  });

  describe('createBooking', () => {
    it('should create a booking with a unique booking reference', async () => {
      const bookingData = {
        roomId: testRoomId,
        checkInDate: new Date('2024-12-20'),
        checkOutDate: new Date('2024-12-22'),
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '+919876543210',
        guestCount: 2,
        totalAmount: 10000,
      };

      const mockRoom = {
        roomNumber: '101',
        roomType: 'Deluxe',
        hotelName: 'Test Hotel',
      };

      mockWithTransaction.mockImplementation(async (callback) => {
        const mockClient = {
          query: jest.fn()
            .mockResolvedValueOnce({ rows: [{ room_id: testRoomId }] }) // SELECT FOR UPDATE
            .mockResolvedValueOnce({ rows: [{ count: '0' }] }) // Check overlapping bookings
            .mockResolvedValueOnce({ 
              rows: [{
                bookingId: '456e4567-e89b-12d3-a456-426614174001',
                bookingReference: 'BK-456e4567-e89b-12d3-a456-426614174001',
                roomId: testRoomId,
                checkInDate: bookingData.checkInDate,
                checkOutDate: bookingData.checkOutDate,
                customerName: bookingData.customerName,
                customerEmail: bookingData.customerEmail,
                customerPhone: bookingData.customerPhone,
                guestCount: bookingData.guestCount,
                totalAmount: bookingData.totalAmount,
                paymentStatus: 'pending',
                bookingStatus: 'confirmed',
                createdAt: new Date(),
              }] 
            }) // INSERT booking
            .mockResolvedValueOnce({ rows: [mockRoom] }), // SELECT room details
          release: jest.fn(),
        } as any;

        return callback(mockClient);
      });

      const result = await repository.createBooking(bookingData);

      expect(result).toBeDefined();
      expect(result.bookingReference).toMatch(/^BK-/);
      expect(result.roomId).toBe(testRoomId);
      expect(result.roomNumber).toBe(mockRoom.roomNumber);
      expect(result.roomType).toBe(mockRoom.roomType);
      expect(result.hotelName).toBe(mockRoom.hotelName);
      expect(result.customerName).toBe(bookingData.customerName);
    });

    it('should prevent overlapping bookings for the same room', async () => {
      const bookingData = {
        roomId: testRoomId,
        checkInDate: new Date('2024-12-20'),
        checkOutDate: new Date('2024-12-22'),
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '+919876543210',
        guestCount: 2,
        totalAmount: 10000,
      };

      mockWithTransaction.mockImplementation(async (callback) => {
        const mockClient = {
          query: jest.fn()
            .mockResolvedValueOnce({ rows: [{ room_id: testRoomId }] }) // SELECT FOR UPDATE
            .mockResolvedValueOnce({ rows: [{ count: '1' }] }), // Overlapping booking exists
          release: jest.fn(),
        } as any;

        // Execute the callback which should throw an error
        return callback(mockClient);
      });

      await expect(repository.createBooking(bookingData)).rejects.toThrow(
        'Room is not available for the requested dates'
      );
    });
  });

  describe('getBooking', () => {
    it('should retrieve a booking by booking reference', async () => {
      const mockBookingReference = 'BK-456e4567-e89b-12d3-a456-426614174001';
      const mockBookingRow = {
        bookingReference: mockBookingReference,
        roomId: testRoomId,
        roomNumber: '101',
        roomType: 'Deluxe',
        hotelName: 'Test Hotel',
        checkInDate: new Date('2024-12-20'),
        checkOutDate: new Date('2024-12-22'),
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '+919876543210',
        guestCount: 2,
        totalAmount: '10000',
        paymentStatus: 'pending',
        bookingStatus: 'confirmed',
        createdAt: new Date(),
        paymentId: null,
      };

      mockQuery.mockResolvedValue({
        rows: [mockBookingRow],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.getBooking(mockBookingReference);

      expect(result).toBeDefined();
      expect(result?.bookingReference).toBe(mockBookingReference);
      expect(result?.roomId).toBe(testRoomId);
      expect(result?.customerName).toBe('John Doe');
    });

    it('should return null for non-existent booking reference', async () => {
      mockQuery.mockResolvedValue({
        rows: [],
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      const result = await repository.getBooking('BK-nonexistent');
      expect(result).toBeNull();
    });

    it('should include payment details when available', async () => {
      const mockBookingReference = 'BK-456e4567-e89b-12d3-a456-426614174001';
      const mockBookingRow = {
        bookingReference: mockBookingReference,
        roomId: testRoomId,
        roomNumber: '101',
        roomType: 'Deluxe',
        hotelName: 'Test Hotel',
        checkInDate: new Date('2024-12-20'),
        checkOutDate: new Date('2024-12-22'),
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '+919876543210',
        guestCount: 2,
        totalAmount: '10000',
        paymentStatus: 'completed',
        bookingStatus: 'confirmed',
        createdAt: new Date(),
        paymentId: 'pay_123',
        transactionId: 'txn_456',
        paymentMethod: 'UPI',
        paymentAmount: '10000',
        paymentDetailsStatus: 'success',
        paidAt: new Date(),
      };

      mockQuery.mockResolvedValue({
        rows: [mockBookingRow],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.getBooking(mockBookingReference);

      expect(result?.paymentDetails).toBeDefined();
      expect(result?.paymentDetails?.paymentId).toBe('pay_123');
      expect(result?.paymentDetails?.transactionId).toBe('txn_456');
    });
  });

  describe('listBookings', () => {
    it('should list all bookings without filters', async () => {
      const mockBookings = [
        {
          bookingReference: 'BK-001',
          roomId: testRoomId,
          roomNumber: '101',
          roomType: 'Deluxe',
          hotelName: 'Test Hotel',
          checkInDate: new Date('2024-12-20'),
          checkOutDate: new Date('2024-12-22'),
          customerName: 'John Doe',
          customerEmail: 'john@example.com',
          customerPhone: '+919876543210',
          guestCount: 2,
          totalAmount: '10000',
          paymentStatus: 'pending',
          bookingStatus: 'confirmed',
          createdAt: new Date(),
        },
        {
          bookingReference: 'BK-002',
          roomId: testRoomId,
          roomNumber: '101',
          roomType: 'Deluxe',
          hotelName: 'Test Hotel',
          checkInDate: new Date('2024-12-25'),
          checkOutDate: new Date('2024-12-27'),
          customerName: 'Jane Doe',
          customerEmail: 'jane@example.com',
          customerPhone: '+919876543211',
          guestCount: 1,
          totalAmount: '5000',
          paymentStatus: 'pending',
          bookingStatus: 'confirmed',
          createdAt: new Date(),
        },
      ];

      mockQuery.mockResolvedValue({
        rows: mockBookings,
        command: 'SELECT',
        rowCount: 2,
        oid: 0,
        fields: [],
      });

      const result = await repository.listBookings();
      expect(result).toHaveLength(2);
    });

    it('should filter bookings by customer email', async () => {
      const mockBooking = {
        bookingReference: 'BK-001',
        roomId: testRoomId,
        roomNumber: '101',
        roomType: 'Deluxe',
        hotelName: 'Test Hotel',
        checkInDate: new Date('2024-12-20'),
        checkOutDate: new Date('2024-12-22'),
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '+919876543210',
        guestCount: 2,
        totalAmount: '10000',
        paymentStatus: 'pending',
        bookingStatus: 'confirmed',
        createdAt: new Date(),
      };

      mockQuery.mockResolvedValue({
        rows: [mockBooking],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.listBookings({
        customerEmail: 'john@example.com',
      });

      expect(result).toHaveLength(1);
      expect(result[0].customerEmail).toBe('john@example.com');
    });
  });

  describe('updateBookingStatus', () => {
    it('should update booking status to cancelled', async () => {
      const mockBookingReference = 'BK-456e4567-e89b-12d3-a456-426614174001';
      const mockUpdatedBooking = {
        bookingId: '456e4567-e89b-12d3-a456-426614174001',
        bookingReference: mockBookingReference,
        roomId: testRoomId,
        checkInDate: new Date('2024-12-20'),
        checkOutDate: new Date('2024-12-22'),
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '+919876543210',
        guestCount: 2,
        totalAmount: '10000',
        paymentStatus: 'pending',
        bookingStatus: 'cancelled',
        createdAt: new Date(),
      };

      const mockRoom = {
        roomNumber: '101',
        roomType: 'Deluxe',
        hotelName: 'Test Hotel',
      };

      mockQuery
        .mockResolvedValueOnce({
          rows: [mockUpdatedBooking],
          command: 'UPDATE',
          rowCount: 1,
          oid: 0,
          fields: [],
        })
        .mockResolvedValueOnce({
          rows: [mockRoom],
          command: 'SELECT',
          rowCount: 1,
          oid: 0,
          fields: [],
        });

      const result = await repository.updateBookingStatus(mockBookingReference, 'cancelled');

      expect(result.bookingStatus).toBe('cancelled');
      expect(result.bookingReference).toBe(mockBookingReference);
    });

    it('should throw error for non-existent booking reference', async () => {
      mockQuery.mockResolvedValue({
        rows: [],
        command: 'UPDATE',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      await expect(
        repository.updateBookingStatus('BK-nonexistent', 'cancelled')
      ).rejects.toThrow('Booking with reference BK-nonexistent not found');
    });
  });

  describe('isRoomAvailable', () => {
    it('should return true for available room', async () => {
      mockQuery.mockResolvedValue({
        rows: [{ count: '0' }],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.isRoomAvailable(
        testRoomId,
        new Date('2024-12-20'),
        new Date('2024-12-22')
      );

      expect(result).toBe(true);
    });

    it('should return false for booked room', async () => {
      mockQuery.mockResolvedValue({
        rows: [{ count: '1' }],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.isRoomAvailable(
        testRoomId,
        new Date('2024-12-21'),
        new Date('2024-12-23')
      );

      expect(result).toBe(false);
    });
  });
});
