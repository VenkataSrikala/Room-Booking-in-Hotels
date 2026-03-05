import { PoolClient } from 'pg';
import { query } from '../db/pool';
import { withTransaction, selectForUpdate, IsolationLevel } from '../db/transaction';
import { 
  Booking, 
  BookingFilters, 
  BookingStatus, 
  PaymentStatus 
} from '../models/Booking';
import { v4 as uuidv4 } from 'uuid';

/**
 * BookingRepository - Data access layer for booking management
 * Implements booking operations with pessimistic locking for concurrent booking prevention
 */
export class BookingRepository {
  /**
   * Create a new booking with pessimistic locking to prevent concurrent bookings
   * Uses SELECT FOR UPDATE to lock the room and check for overlapping bookings
   * 
   * @param bookingData - Booking details
   * @param client - Optional database client (for use within existing transaction)
   * @returns Created booking with generated booking reference
   * @throws Error if room is not available or overlapping bookings exist
   */
  async createBooking(
    bookingData: {
      roomId: string;
      checkInDate: Date;
      checkOutDate: Date;
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      guestCount: number;
      totalAmount: number;
      paymentStatus?: PaymentStatus;
      bookingStatus?: BookingStatus;
    },
    client?: PoolClient
  ): Promise<Booking> {
    const executeCreate = async (dbClient: PoolClient) => {
      // Generate unique booking reference
      const bookingReference = this.generateBookingReference();

      // Lock the room to prevent concurrent bookings (pessimistic locking)
      await selectForUpdate(
        dbClient,
        'SELECT room_id FROM rooms WHERE room_id = $1',
        [bookingData.roomId]
      );

      // Check for overlapping bookings
      // A room is unavailable if there exists a booking where:
      // (checkIn < requestedCheckOut) AND (checkOut > requestedCheckIn)
      const overlapResult = await dbClient.query(
        `SELECT COUNT(*) as count
         FROM bookings
         WHERE room_id = $1
           AND booking_status = 'confirmed'
           AND check_in_date < $3
           AND check_out_date > $2`,
        [bookingData.roomId, bookingData.checkInDate, bookingData.checkOutDate]
      );

      const overlapCount = parseInt(overlapResult.rows[0].count, 10);
      if (overlapCount > 0) {
        throw new Error('Room is not available for the requested dates');
      }

      // Create the booking
      const result = await dbClient.query(
        `INSERT INTO bookings (
          booking_reference, room_id, check_in_date, check_out_date,
          customer_name, customer_email, customer_phone, guest_count,
          total_amount, payment_status, booking_status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING 
          booking_id as "bookingId",
          booking_reference as "bookingReference",
          room_id as "roomId",
          check_in_date as "checkInDate",
          check_out_date as "checkOutDate",
          customer_name as "customerName",
          customer_email as "customerEmail",
          customer_phone as "customerPhone",
          guest_count as "guestCount",
          total_amount as "totalAmount",
          payment_status as "paymentStatus",
          booking_status as "bookingStatus",
          created_at as "createdAt"`,
        [
          bookingReference,
          bookingData.roomId,
          bookingData.checkInDate,
          bookingData.checkOutDate,
          bookingData.customerName,
          bookingData.customerEmail,
          bookingData.customerPhone,
          bookingData.guestCount,
          bookingData.totalAmount,
          bookingData.paymentStatus || 'pending',
          bookingData.bookingStatus || 'confirmed',
        ]
      );

      const booking = result.rows[0];

      // Fetch room details to include in the booking response
      const roomResult = await dbClient.query(
        `SELECT 
          room_number as "roomNumber",
          room_type as "roomType",
          hotel_name as "hotelName"
         FROM rooms
         WHERE room_id = $1`,
        [bookingData.roomId]
      );

      return {
        ...booking,
        ...roomResult.rows[0],
      };
    };

    // If client is provided, use it (already in a transaction)
    // Otherwise, create a new transaction with SERIALIZABLE isolation
    if (client) {
      return executeCreate(client);
    } else {
      return withTransaction(
        executeCreate,
        { 
          isolationLevel: IsolationLevel.SERIALIZABLE,
          timeout: 5000 // 5 second timeout
        }
      );
    }
  }

  /**
   * Get a booking by booking reference
   * Includes room details and payment details if available
   * 
   * @param bookingReference - Unique booking reference
   * @returns Booking details or null if not found
   */
  async getBooking(bookingReference: string): Promise<Booking | null> {
    const result = await query(
      `SELECT 
         b.booking_reference as "bookingReference",
         b.room_id as "roomId",
         r.room_number as "roomNumber",
         r.room_type as "roomType",
         r.hotel_name as "hotelName",
         b.check_in_date as "checkInDate",
         b.check_out_date as "checkOutDate",
         b.customer_name as "customerName",
         b.customer_email as "customerEmail",
         b.customer_phone as "customerPhone",
         b.guest_count as "guestCount",
         b.total_amount as "totalAmount",
         b.payment_status as "paymentStatus",
         b.booking_status as "bookingStatus",
         b.created_at as "createdAt",
         pd.payment_id as "paymentId",
         pd.transaction_id as "transactionId",
         pd.payment_method as "paymentMethod",
         pd.amount as "paymentAmount",
         pd.status as "paymentDetailsStatus",
         pd.paid_at as "paidAt"
       FROM bookings b
       INNER JOIN rooms r ON b.room_id = r.room_id
       LEFT JOIN payment_details pd ON b.booking_id = pd.booking_id
       WHERE b.booking_reference = $1`,
      [bookingReference]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];

    // Build the booking object
    const booking: Booking = {
      bookingReference: row.bookingReference,
      roomId: row.roomId,
      roomNumber: row.roomNumber,
      roomType: row.roomType,
      hotelName: row.hotelName,
      checkInDate: row.checkInDate,
      checkOutDate: row.checkOutDate,
      customerName: row.customerName,
      customerEmail: row.customerEmail,
      customerPhone: row.customerPhone,
      guestCount: row.guestCount,
      totalAmount: parseFloat(row.totalAmount),
      paymentStatus: row.paymentStatus,
      bookingStatus: row.bookingStatus,
      createdAt: row.createdAt,
    };

    // Add payment details if available
    if (row.paymentId) {
      booking.paymentDetails = {
        paymentId: row.paymentId,
        transactionId: row.transactionId,
        paymentMethod: row.paymentMethod,
        amount: parseFloat(row.paymentAmount),
        status: row.paymentDetailsStatus,
        paidAt: row.paidAt,
      };
    }

    return booking;
  }

  /**
   * List bookings with optional filtering
   * 
   * @param filters - Optional filters for room type, booking status, payment status, etc.
   * @returns Array of bookings matching the filters
   */
  async listBookings(filters: BookingFilters = {}): Promise<Booking[]> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (filters.roomType) {
      conditions.push(`r.room_type = $${paramIndex++}`);
      values.push(filters.roomType);
    }
    if (filters.bookingStatus) {
      conditions.push(`b.booking_status = $${paramIndex++}`);
      values.push(filters.bookingStatus);
    }
    if (filters.paymentStatus) {
      conditions.push(`b.payment_status = $${paramIndex++}`);
      values.push(filters.paymentStatus);
    }
    if (filters.customerEmail) {
      conditions.push(`b.customer_email = $${paramIndex++}`);
      values.push(filters.customerEmail);
    }
    if (filters.startDate) {
      conditions.push(`b.check_in_date >= $${paramIndex++}`);
      values.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push(`b.check_out_date <= $${paramIndex++}`);
      values.push(filters.endDate);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT 
         b.booking_reference as "bookingReference",
         b.room_id as "roomId",
         r.room_number as "roomNumber",
         r.room_type as "roomType",
         r.hotel_name as "hotelName",
         b.check_in_date as "checkInDate",
         b.check_out_date as "checkOutDate",
         b.customer_name as "customerName",
         b.customer_email as "customerEmail",
         b.customer_phone as "customerPhone",
         b.guest_count as "guestCount",
         b.total_amount as "totalAmount",
         b.payment_status as "paymentStatus",
         b.booking_status as "bookingStatus",
         b.created_at as "createdAt"
       FROM bookings b
       INNER JOIN rooms r ON b.room_id = r.room_id
       ${whereClause}
       ORDER BY b.created_at DESC`,
      values
    );

    return result.rows.map(row => ({
      bookingReference: row.bookingReference,
      roomId: row.roomId,
      roomNumber: row.roomNumber,
      roomType: row.roomType,
      hotelName: row.hotelName,
      checkInDate: row.checkInDate,
      checkOutDate: row.checkOutDate,
      customerName: row.customerName,
      customerEmail: row.customerEmail,
      customerPhone: row.customerPhone,
      guestCount: row.guestCount,
      totalAmount: parseFloat(row.totalAmount),
      paymentStatus: row.paymentStatus,
      bookingStatus: row.bookingStatus,
      createdAt: row.createdAt,
    }));
  }

  /**
   * Update booking status (confirmed, cancelled)
   * 
   * @param bookingReference - Booking reference to update
   * @param status - New booking status
   * @returns Updated booking
   */
  async updateBookingStatus(
    bookingReference: string,
    status: BookingStatus
  ): Promise<Booking> {
    const result = await query(
      `UPDATE bookings
       SET booking_status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE booking_reference = $2
       RETURNING 
         booking_id as "bookingId",
         booking_reference as "bookingReference",
         room_id as "roomId",
         check_in_date as "checkInDate",
         check_out_date as "checkOutDate",
         customer_name as "customerName",
         customer_email as "customerEmail",
         customer_phone as "customerPhone",
         guest_count as "guestCount",
         total_amount as "totalAmount",
         payment_status as "paymentStatus",
         booking_status as "bookingStatus",
         created_at as "createdAt"`,
      [status, bookingReference]
    );

    if (result.rows.length === 0) {
      throw new Error(`Booking with reference ${bookingReference} not found`);
    }

    const booking = result.rows[0];

    // Fetch room details
    const roomResult = await query(
      `SELECT 
        room_number as "roomNumber",
        room_type as "roomType",
        hotel_name as "hotelName"
       FROM rooms
       WHERE room_id = $1`,
      [booking.roomId]
    );

    return {
      ...booking,
      ...roomResult.rows[0],
    };
  }

  /**
   * Check if a room is available for the given date range
   * 
   * @param roomId - Room ID to check
   * @param checkInDate - Check-in date
   * @param checkOutDate - Check-out date
   * @returns True if room is available, false otherwise
   */
  async isRoomAvailable(
    roomId: string,
    checkInDate: Date,
    checkOutDate: Date
  ): Promise<boolean> {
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
   * Generate a unique booking reference
   * Format: BK-{UUID}
   * 
   * @returns Unique booking reference
   */
  private generateBookingReference(): string {
    return `BK-${uuidv4()}`;
  }
}

export default new BookingRepository();
