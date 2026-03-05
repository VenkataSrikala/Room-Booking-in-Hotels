import { AvailabilityEngine } from '../AvailabilityEngine';
import pricingEngine from '../PricingEngine';
import { query } from '../../db/pool';

// Mock dependencies
jest.mock('../../db/pool');
jest.mock('../../repositories/RoomRepository');
jest.mock('../PricingEngine');

const mockedQuery = query as jest.MockedFunction<typeof query>;
const mockedPricingEngine = pricingEngine as jest.Mocked<typeof pricingEngine>;

describe('AvailabilityEngine', () => {
  let availabilityEngine: AvailabilityEngine;

  beforeEach(() => {
    availabilityEngine = new AvailabilityEngine();
    jest.clearAllMocks();
  });

  describe('searchAvailableRooms', () => {
    it('should return available rooms with pricing information', async () => {
      // Use future dates
      const today = new Date();
      const checkInDate = new Date(today);
      checkInDate.setDate(today.getDate() + 10);
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkInDate.getDate() + 2);
      
      const location = 'Mumbai';
      const guestCount = 2;

      // Mock database query result
      mockedQuery.mockResolvedValueOnce({
        rows: [
          {
            roomId: 'room-1',
            roomNumber: '101',
            roomType: 'Deluxe',
            capacity: 2,
            amenities: ['WiFi', 'AC'],
            basePrice: 5000,
          },
          {
            roomId: 'room-2',
            roomNumber: '102',
            roomType: 'Suite',
            capacity: 4,
            amenities: ['WiFi', 'AC', 'Balcony'],
            basePrice: 8000,
          },
        ],
        command: 'SELECT',
        rowCount: 2,
        oid: 0,
        fields: [],
      });

      // Mock pricing engine responses
      mockedPricingEngine.calculatePrice
        .mockResolvedValueOnce({
          basePrice: 10000,
          adjustments: [],
          totalPrice: 10000,
          pricePerNight: 5000,
        })
        .mockResolvedValueOnce({
          basePrice: 16000,
          adjustments: [],
          totalPrice: 16000,
          pricePerNight: 8000,
        });

      const result = await availabilityEngine.searchAvailableRooms(
        location,
        checkInDate,
        checkOutDate,
        guestCount
      );

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        roomId: 'room-1',
        roomNumber: '101',
        roomType: 'Deluxe',
        capacity: 2,
        amenities: ['WiFi', 'AC'],
        pricePerNight: 5000,
        totalPrice: 10000,
      });
      expect(result[1]).toEqual({
        roomId: 'room-2',
        roomNumber: '102',
        roomType: 'Suite',
        capacity: 4,
        amenities: ['WiFi', 'AC', 'Balcony'],
        pricePerNight: 8000,
        totalPrice: 16000,
      });

      // Verify query was called with correct parameters
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE r.location = $1'),
        [location, guestCount, checkInDate, checkOutDate]
      );

      // Verify pricing engine was called for each room
      expect(mockedPricingEngine.calculatePrice).toHaveBeenCalledTimes(2);
      expect(mockedPricingEngine.calculatePrice).toHaveBeenCalledWith(
        'Deluxe',
        checkInDate,
        checkOutDate,
        5000
      );
      expect(mockedPricingEngine.calculatePrice).toHaveBeenCalledWith(
        'Suite',
        checkInDate,
        checkOutDate,
        8000
      );
    });

    it('should return empty array when no rooms are available', async () => {
      // Use future dates
      const today = new Date();
      const checkInDate = new Date(today);
      checkInDate.setDate(today.getDate() + 10);
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkInDate.getDate() + 2);

      mockedQuery.mockResolvedValueOnce({
        rows: [],
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      const result = await availabilityEngine.searchAvailableRooms(
        'Mumbai',
        checkInDate,
        checkOutDate,
        2
      );

      expect(result).toEqual([]);
      expect(mockedPricingEngine.calculatePrice).not.toHaveBeenCalled();
    });

    it('should throw error when check-out date is before check-in date', async () => {
      const checkInDate = new Date('2024-12-22');
      const checkOutDate = new Date('2024-12-20');

      await expect(
        availabilityEngine.searchAvailableRooms('Mumbai', checkInDate, checkOutDate, 2)
      ).rejects.toThrow('Check-out date must be after check-in date');
    });

    it('should throw error when check-in date is in the past', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      await expect(
        availabilityEngine.searchAvailableRooms('Mumbai', yesterday, tomorrow, 2)
      ).rejects.toThrow('Check-in date cannot be in the past');
    });

    it('should filter rooms by guest capacity', async () => {
      // Use future dates
      const today = new Date();
      const checkInDate = new Date(today);
      checkInDate.setDate(today.getDate() + 10);
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkInDate.getDate() + 2);
      const guestCount = 4;

      mockedQuery.mockResolvedValueOnce({
        rows: [],
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      await availabilityEngine.searchAvailableRooms(
        'Mumbai',
        checkInDate,
        checkOutDate,
        guestCount
      );

      // Verify query includes capacity filter
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('AND r.capacity >= $2'),
        ['Mumbai', guestCount, checkInDate, checkOutDate]
      );
    });
  });

  describe('isRoomAvailable', () => {
    it('should return true when room is available', async () => {
      const roomId = 'room-1';
      // Use future dates
      const today = new Date();
      const checkInDate = new Date(today);
      checkInDate.setDate(today.getDate() + 10);
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkInDate.getDate() + 2);

      mockedQuery.mockResolvedValueOnce({
        rows: [{ count: '0' }],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await availabilityEngine.isRoomAvailable(
        roomId,
        checkInDate,
        checkOutDate
      );

      expect(result).toBe(true);
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE room_id = $1'),
        [roomId, checkInDate, checkOutDate]
      );
    });

    it('should return false when room has overlapping bookings', async () => {
      const roomId = 'room-1';
      // Use future dates
      const today = new Date();
      const checkInDate = new Date(today);
      checkInDate.setDate(today.getDate() + 10);
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkInDate.getDate() + 2);

      mockedQuery.mockResolvedValueOnce({
        rows: [{ count: '1' }],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await availabilityEngine.isRoomAvailable(
        roomId,
        checkInDate,
        checkOutDate
      );

      expect(result).toBe(false);
    });

    it('should throw error when check-out date is before check-in date', async () => {
      const roomId = 'room-1';
      const checkInDate = new Date('2024-12-22');
      const checkOutDate = new Date('2024-12-20');

      await expect(
        availabilityEngine.isRoomAvailable(roomId, checkInDate, checkOutDate)
      ).rejects.toThrow('Check-out date must be after check-in date');
    });

    it('should throw error when check-in date is in the past', async () => {
      const roomId = 'room-1';
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      await expect(
        availabilityEngine.isRoomAvailable(roomId, yesterday, tomorrow)
      ).rejects.toThrow('Check-in date cannot be in the past');
    });
  });

  describe('date validation', () => {
    it('should accept check-in date that is today', async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      mockedQuery.mockResolvedValueOnce({
        rows: [],
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      await expect(
        availabilityEngine.searchAvailableRooms('Mumbai', today, tomorrow, 2)
      ).resolves.not.toThrow();
    });

    it('should handle date range overlap logic correctly', async () => {
      // Use future dates
      const today = new Date();
      const checkInDate = new Date(today);
      checkInDate.setDate(today.getDate() + 10);
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkInDate.getDate() + 5);

      mockedQuery.mockResolvedValueOnce({
        rows: [],
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      await availabilityEngine.searchAvailableRooms(
        'Mumbai',
        checkInDate,
        checkOutDate,
        2
      );

      // Verify the overlap logic: check_in_date < $4 AND check_out_date > $3
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('AND b.check_in_date < $4'),
        expect.arrayContaining([checkInDate, checkOutDate])
      );
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('AND b.check_out_date > $3'),
        expect.arrayContaining([checkInDate, checkOutDate])
      );
    });
  });
});
