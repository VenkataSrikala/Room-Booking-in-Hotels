import { AvailableRoom } from '../models/Room';
import { query } from '../db/pool';
import pricingEngine from './PricingEngine';

/**
 * AvailabilityEngine - Business logic for determining room availability
 * Implements room search with date range overlap logic and pricing integration
 */
export class AvailabilityEngine {
  /**
   * Search for available rooms matching the specified criteria
   * Returns rooms that are not booked during the requested date range
   * 
   * @param location - Hotel location to search
   * @param checkInDate - Requested check-in date
   * @param checkOutDate - Requested check-out date
   * @param guestCount - Number of guests
   * @returns Array of available rooms with pricing information
   */
  async searchAvailableRooms(
    location: string,
    checkInDate: Date,
    checkOutDate: Date,
    guestCount: number
  ): Promise<AvailableRoom[]> {
    // Validate dates
    this.validateDates(checkInDate, checkOutDate);

    // Query rooms that match location and capacity requirements
    // and are NOT booked during the requested dates
    // A room is unavailable if there exists a booking where:
    // (checkIn < requestedCheckOut) AND (checkOut > requestedCheckIn)
    const result = await query(
      `SELECT DISTINCT
         r.room_id as "roomId",
         r.room_number as "roomNumber",
         r.room_type as "roomType",
         r.capacity,
         r.amenities,
         r.base_price::numeric as "basePrice"
       FROM rooms r
       WHERE r.location = $1
         AND r.capacity >= $2
         AND NOT EXISTS (
           SELECT 1
           FROM bookings b
           WHERE b.room_id = r.room_id
             AND b.booking_status = 'confirmed'
             AND b.check_in_date < $4
             AND b.check_out_date > $3
         )
       ORDER BY r.room_number`,
      [location, guestCount, checkInDate, checkOutDate]
    );

    // Calculate prices for each available room
    const availableRooms: AvailableRoom[] = [];
    
    for (const row of result.rows) {
      const priceBreakdown = await pricingEngine.calculatePrice(
        row.roomType,
        checkInDate,
        checkOutDate,
        parseFloat(row.basePrice)
      );

      availableRooms.push({
        roomId: row.roomId,
        roomNumber: row.roomNumber,
        roomType: row.roomType,
        capacity: row.capacity,
        amenities: row.amenities,
        pricePerNight: priceBreakdown.pricePerNight,
        totalPrice: priceBreakdown.totalPrice,
      });
    }

    return availableRooms;
  }

  /**
   * Check if a specific room is available for the given date range
   * 
   * @param roomId - Room ID to check
   * @param checkInDate - Requested check-in date
   * @param checkOutDate - Requested check-out date
   * @returns True if room is available, false otherwise
   */
  async isRoomAvailable(
    roomId: string,
    checkInDate: Date,
    checkOutDate: Date
  ): Promise<boolean> {
    // Validate dates
    this.validateDates(checkInDate, checkOutDate);

    // Check for overlapping bookings using the same logic as searchAvailableRooms
    const result = await query(
      `SELECT COUNT(*) as count
       FROM bookings
       WHERE room_id = $1
         AND booking_status = 'confirmed'
         AND check_in_date < $3
         AND check_out_date > $2`,
      [roomId, checkInDate, checkOutDate]
    );

    const count = parseInt(result.rows[0].count, 10);
    return count === 0;
  }

  /**
   * Validate date range for room search/booking
   * 
   * @param checkInDate - Check-in date
   * @param checkOutDate - Check-out date
   * @throws Error if dates are invalid
   */
  private validateDates(checkInDate: Date, checkOutDate: Date): void {
    // Validate check-out date is after check-in date
    if (checkOutDate <= checkInDate) {
      throw new Error('Check-out date must be after check-in date');
    }

    // Validate check-in date is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day for comparison
    
    const checkIn = new Date(checkInDate);
    checkIn.setHours(0, 0, 0, 0);

    if (checkIn < today) {
      throw new Error('Check-in date cannot be in the past');
    }
  }
}

export default new AvailabilityEngine();
