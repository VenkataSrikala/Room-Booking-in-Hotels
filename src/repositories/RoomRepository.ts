import { PoolClient } from 'pg';
import { query } from '../db/pool';
import { withTransaction } from '../db/transaction';
import { Room, RoomInput, RoomFilters, RemovalResult } from '../models/Room';

/**
 * RoomRepository - Data access layer for room inventory management
 * Implements CRUD operations with validation
 */
export class RoomRepository {
  /**
   * Add a new room to the inventory
   * @param roomInput - Room details
   * @returns Created room with generated ID
   */
  async addRoom(roomInput: RoomInput): Promise<Room> {
    const result = await query(
      `INSERT INTO rooms (
        room_number, room_type, capacity, floor, amenities,
        base_price, location, hotel_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING 
        room_id as "roomId",
        room_number as "roomNumber",
        room_type as "roomType",
        capacity,
        floor,
        amenities,
        base_price as "basePrice",
        location,
        hotel_name as "hotelName",
        created_at as "createdAt",
        updated_at as "updatedAt"`,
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

    return result.rows[0];
  }

  /**
   * Update an existing room's details
   * @param roomId - Room ID to update
   * @param updates - Partial room data to update
   * @returns Updated room
   */
  async updateRoom(roomId: string, updates: Partial<RoomInput>): Promise<Room> {
    // Build dynamic update query based on provided fields
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.roomNumber !== undefined) {
      fields.push(`room_number = $${paramIndex++}`);
      values.push(updates.roomNumber);
    }
    if (updates.roomType !== undefined) {
      fields.push(`room_type = $${paramIndex++}`);
      values.push(updates.roomType);
    }
    if (updates.capacity !== undefined) {
      fields.push(`capacity = $${paramIndex++}`);
      values.push(updates.capacity);
    }
    if (updates.floor !== undefined) {
      fields.push(`floor = $${paramIndex++}`);
      values.push(updates.floor);
    }
    if (updates.amenities !== undefined) {
      fields.push(`amenities = $${paramIndex++}`);
      values.push(updates.amenities);
    }
    if (updates.basePrice !== undefined) {
      fields.push(`base_price = $${paramIndex++}`);
      values.push(updates.basePrice);
    }
    if (updates.location !== undefined) {
      fields.push(`location = $${paramIndex++}`);
      values.push(updates.location);
    }
    if (updates.hotelName !== undefined) {
      fields.push(`hotel_name = $${paramIndex++}`);
      values.push(updates.hotelName);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    // Always update the updated_at timestamp
    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(roomId);

    const result = await query(
      `UPDATE rooms
       SET ${fields.join(', ')}
       WHERE room_id = $${paramIndex}
       RETURNING 
         room_id as "roomId",
         room_number as "roomNumber",
         room_type as "roomType",
         capacity,
         floor,
         amenities,
         base_price as "basePrice",
         location,
         hotel_name as "hotelName",
         created_at as "createdAt",
         updated_at as "updatedAt"`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error(`Room with ID ${roomId} not found`);
    }

    return result.rows[0];
  }

  /**
   * Remove a room from the inventory
   * Validates that no future bookings exist for the room
   * @param roomId - Room ID to remove
   * @returns Removal result with success status and affected bookings if any
   */
  async removeRoom(roomId: string): Promise<RemovalResult> {
    return withTransaction(async (client: PoolClient) => {
      // Check for future bookings
      const bookingsResult = await client.query(
        `SELECT 
           booking_reference as "bookingReference",
           check_in_date as "checkInDate",
           check_out_date as "checkOutDate"
         FROM bookings
         WHERE room_id = $1
           AND booking_status = 'confirmed'
           AND check_in_date >= CURRENT_DATE
         ORDER BY check_in_date`,
        [roomId]
      );

      // If future bookings exist, prevent removal
      if (bookingsResult.rows.length > 0) {
        return {
          success: false,
          error: 'Cannot remove room with future bookings',
          affectedBookings: bookingsResult.rows,
        };
      }

      // No future bookings, proceed with deletion
      const deleteResult = await client.query(
        'DELETE FROM rooms WHERE room_id = $1 RETURNING room_id',
        [roomId]
      );

      if (deleteResult.rows.length === 0) {
        return {
          success: false,
          error: `Room with ID ${roomId} not found`,
        };
      }

      return {
        success: true,
      };
    });
  }

  /**
   * Get a single room by ID
   * @param roomId - Room ID to retrieve
   * @returns Room details or null if not found
   */
  async getRoom(roomId: string): Promise<Room | null> {
    const result = await query(
      `SELECT 
         room_id as "roomId",
         room_number as "roomNumber",
         room_type as "roomType",
         capacity,
         floor,
         amenities,
         base_price as "basePrice",
         location,
         hotel_name as "hotelName",
         created_at as "createdAt",
         updated_at as "updatedAt"
       FROM rooms
       WHERE room_id = $1`,
      [roomId]
    );

    return result.rows[0] || null;
  }

  /**
   * List rooms with optional filtering
   * @param filters - Optional filters for room type, location, capacity, price
   * @returns Array of rooms matching the filters
   */
  async listRooms(filters: RoomFilters = {}): Promise<Room[]> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (filters.roomType) {
      conditions.push(`room_type = $${paramIndex++}`);
      values.push(filters.roomType);
    }
    if (filters.location) {
      conditions.push(`location = $${paramIndex++}`);
      values.push(filters.location);
    }
    if (filters.minCapacity !== undefined) {
      conditions.push(`capacity >= $${paramIndex++}`);
      values.push(filters.minCapacity);
    }
    if (filters.maxCapacity !== undefined) {
      conditions.push(`capacity <= $${paramIndex++}`);
      values.push(filters.maxCapacity);
    }
    if (filters.minPrice !== undefined) {
      conditions.push(`base_price >= $${paramIndex++}`);
      values.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push(`base_price <= $${paramIndex++}`);
      values.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT 
         room_id as "roomId",
         room_number as "roomNumber",
         room_type as "roomType",
         capacity,
         floor,
         amenities,
         base_price as "basePrice",
         location,
         hotel_name as "hotelName",
         created_at as "createdAt",
         updated_at as "updatedAt"
       FROM rooms
       ${whereClause}
       ORDER BY room_number`,
      values
    );

    return result.rows;
  }
}

export default new RoomRepository();
