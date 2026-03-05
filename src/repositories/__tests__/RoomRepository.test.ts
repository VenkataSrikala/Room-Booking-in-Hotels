import { RoomRepository } from '../RoomRepository';
import { query } from '../../db/pool';
import { withTransaction } from '../../db/transaction';
import { RoomInput } from '../../models/Room';

// Mock the database modules
jest.mock('../../db/pool');
jest.mock('../../db/transaction');

const mockQuery = query as jest.MockedFunction<typeof query>;
const mockWithTransaction = withTransaction as jest.MockedFunction<typeof withTransaction>;

describe('RoomRepository', () => {
  let repository: RoomRepository;

  beforeEach(() => {
    repository = new RoomRepository();
    jest.clearAllMocks();
  });

  describe('addRoom', () => {
    it('should add a new room and return it with generated ID', async () => {
      const roomInput: RoomInput = {
        roomNumber: '101',
        roomType: 'Deluxe',
        capacity: 2,
        floor: 1,
        amenities: ['WiFi', 'TV', 'AC'],
        basePrice: 5000,
        location: 'Mumbai',
        hotelName: 'Grand Hotel',
      };

      const mockRoom = {
        roomId: '123e4567-e89b-12d3-a456-426614174000',
        ...roomInput,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockQuery.mockResolvedValue({
        rows: [mockRoom],
        command: 'INSERT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.addRoom(roomInput);

      expect(result).toEqual(mockRoom);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO rooms'),
        [
          roomInput.roomNumber,
          roomInput.roomType,
          roomInput.capacity,
          roomInput.floor,
          roomInput.amenities,
          roomInput.basePrice,
          roomInput.location,
          roomInput.hotelName,
        ]
      );
    });
  });

  describe('updateRoom', () => {
    it('should update room fields and return updated room', async () => {
      const roomId = '123e4567-e89b-12d3-a456-426614174000';
      const updates = {
        basePrice: 6000,
        amenities: ['WiFi', 'TV', 'AC', 'Mini Bar'],
      };

      const mockUpdatedRoom = {
        roomId,
        roomNumber: '101',
        roomType: 'Deluxe',
        capacity: 2,
        floor: 1,
        amenities: updates.amenities,
        basePrice: updates.basePrice,
        location: 'Mumbai',
        hotelName: 'Grand Hotel',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockQuery.mockResolvedValue({
        rows: [mockUpdatedRoom],
        command: 'UPDATE',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.updateRoom(roomId, updates);

      expect(result).toEqual(mockUpdatedRoom);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE rooms'),
        expect.arrayContaining([updates.amenities, updates.basePrice, roomId])
      );
    });

    it('should throw error when no fields to update', async () => {
      const roomId = '123e4567-e89b-12d3-a456-426614174000';

      await expect(repository.updateRoom(roomId, {})).rejects.toThrow('No fields to update');
    });

    it('should throw error when room not found', async () => {
      const roomId = 'non-existent-id';
      const updates = { basePrice: 6000 };

      mockQuery.mockResolvedValue({
        rows: [],
        command: 'UPDATE',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      await expect(repository.updateRoom(roomId, updates)).rejects.toThrow(
        `Room with ID ${roomId} not found`
      );
    });
  });

  describe('removeRoom', () => {
    it('should successfully remove room when no future bookings exist', async () => {
      const roomId = '123e4567-e89b-12d3-a456-426614174000';

      mockWithTransaction.mockImplementation(async (callback) => {
        const mockClient = {
          query: jest.fn()
            .mockResolvedValueOnce({
              rows: [], // No future bookings
              command: 'SELECT',
              rowCount: 0,
              oid: 0,
              fields: [],
            })
            .mockResolvedValueOnce({
              rows: [{ room_id: roomId }], // Successful deletion
              command: 'DELETE',
              rowCount: 1,
              oid: 0,
              fields: [],
            }),
          release: jest.fn(),
        } as any;

        return callback(mockClient);
      });

      const result = await repository.removeRoom(roomId);

      expect(result).toEqual({ success: true });
    });

    it('should prevent removal when future bookings exist', async () => {
      const roomId = '123e4567-e89b-12d3-a456-426614174000';
      const futureBookings = [
        {
          bookingReference: 'BK001',
          checkInDate: new Date('2024-12-25'),
          checkOutDate: new Date('2024-12-27'),
        },
        {
          bookingReference: 'BK002',
          checkInDate: new Date('2024-12-30'),
          checkOutDate: new Date('2025-01-02'),
        },
      ];

      mockWithTransaction.mockImplementation(async (callback) => {
        const mockClient = {
          query: jest.fn().mockResolvedValueOnce({
            rows: futureBookings,
            command: 'SELECT',
            rowCount: 2,
            oid: 0,
            fields: [],
          }),
          release: jest.fn(),
        } as any;

        return callback(mockClient);
      });

      const result = await repository.removeRoom(roomId);

      expect(result).toEqual({
        success: false,
        error: 'Cannot remove room with future bookings',
        affectedBookings: futureBookings,
      });
    });

    it('should return error when room not found', async () => {
      const roomId = 'non-existent-id';

      mockWithTransaction.mockImplementation(async (callback) => {
        const mockClient = {
          query: jest.fn()
            .mockResolvedValueOnce({
              rows: [], // No future bookings
              command: 'SELECT',
              rowCount: 0,
              oid: 0,
              fields: [],
            })
            .mockResolvedValueOnce({
              rows: [], // Room not found
              command: 'DELETE',
              rowCount: 0,
              oid: 0,
              fields: [],
            }),
          release: jest.fn(),
        } as any;

        return callback(mockClient);
      });

      const result = await repository.removeRoom(roomId);

      expect(result).toEqual({
        success: false,
        error: `Room with ID ${roomId} not found`,
      });
    });
  });

  describe('getRoom', () => {
    it('should return room when found', async () => {
      const roomId = '123e4567-e89b-12d3-a456-426614174000';
      const mockRoom = {
        roomId,
        roomNumber: '101',
        roomType: 'Deluxe',
        capacity: 2,
        floor: 1,
        amenities: ['WiFi', 'TV', 'AC'],
        basePrice: 5000,
        location: 'Mumbai',
        hotelName: 'Grand Hotel',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockQuery.mockResolvedValue({
        rows: [mockRoom],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.getRoom(roomId);

      expect(result).toEqual(mockRoom);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [roomId]
      );
    });

    it('should return null when room not found', async () => {
      const roomId = 'non-existent-id';

      mockQuery.mockResolvedValue({
        rows: [],
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      const result = await repository.getRoom(roomId);

      expect(result).toBeNull();
    });
  });

  describe('listRooms', () => {
    const mockRooms = [
      {
        roomId: '123e4567-e89b-12d3-a456-426614174000',
        roomNumber: '101',
        roomType: 'Deluxe',
        capacity: 2,
        floor: 1,
        amenities: ['WiFi', 'TV', 'AC'],
        basePrice: 5000,
        location: 'Mumbai',
        hotelName: 'Grand Hotel',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        roomId: '223e4567-e89b-12d3-a456-426614174001',
        roomNumber: '102',
        roomType: 'Suite',
        capacity: 4,
        floor: 1,
        amenities: ['WiFi', 'TV', 'AC', 'Mini Bar'],
        basePrice: 8000,
        location: 'Mumbai',
        hotelName: 'Grand Hotel',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    it('should return all rooms when no filters provided', async () => {
      mockQuery.mockResolvedValue({
        rows: mockRooms,
        command: 'SELECT',
        rowCount: 2,
        oid: 0,
        fields: [],
      });

      const result = await repository.listRooms();

      expect(result).toEqual(mockRooms);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        []
      );
    });

    it('should filter rooms by room type', async () => {
      const filteredRooms = [mockRooms[0]];

      mockQuery.mockResolvedValue({
        rows: filteredRooms,
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.listRooms({ roomType: 'Deluxe' });

      expect(result).toEqual(filteredRooms);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE room_type = $1'),
        ['Deluxe']
      );
    });

    it('should filter rooms by multiple criteria', async () => {
      mockQuery.mockResolvedValue({
        rows: [mockRooms[1]],
        command: 'SELECT',
        rowCount: 1,
        oid: 0,
        fields: [],
      });

      const result = await repository.listRooms({
        location: 'Mumbai',
        minCapacity: 3,
        maxPrice: 10000,
      });

      expect(result).toHaveLength(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE'),
        ['Mumbai', 3, 10000]
      );
    });

    it('should return empty array when no rooms match filters', async () => {
      mockQuery.mockResolvedValue({
        rows: [],
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
      });

      const result = await repository.listRooms({ roomType: 'Presidential' });

      expect(result).toEqual([]);
    });
  });
});
