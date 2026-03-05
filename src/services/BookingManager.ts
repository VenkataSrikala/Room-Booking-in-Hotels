import { BookingRequest, BookingResult, Booking, CancellationResult } from '../models/Booking';
import bookingRepository from '../repositories/BookingRepository';
import availabilityEngine from './AvailabilityEngine';
import pricingEngine from './PricingEngine';
import { withTransaction, IsolationLevel } from '../db/transaction';
import { PoolClient } from 'pg';

/**
 * BookingManager - Core booking business logic
 * Handles booking creation, retrieval, and cancellation
 */
export class BookingManager {
  /**
   * Create a new booking with transaction support
   */
  async createBooking(request: BookingRequest): Promise<BookingResult> {
    try {
      return await withTransaction(async (client: PoolClient) => {
        // Check room availability with pessimistic locking
        const isAvailable = await availabilityEngine.isRoomAvailable(
          request.roomId,
          request.checkInDate,
          request.checkOutDate
        );

        if (!isAvailable) {
          return {
            success: false,
            error: 'Room is not available for the selected dates',
          };
        }

        // Calculate total amount
        const roomResult = await client.query(
          'SELECT room_type, base_price FROM rooms WHERE room_id = $1',
          [request.roomId]
        );
        
        if (roomResult.rows.length === 0) {
          return { success: false, error: 'Room not found' };
        }

        const { room_type, base_price } = roomResult.rows[0];
        const priceBreakdown = await pricingEngine.calculatePrice(
          room_type,
          request.checkInDate,
          request.checkOutDate,
          parseFloat(base_price)
        );

        // Create booking (repository will generate booking reference)
        const booking = await bookingRepository.createBooking(
          {
            ...request,
            totalAmount: priceBreakdown.totalPrice,
            paymentStatus: 'pending',
            bookingStatus: 'confirmed',
          },
          client
        );

        return {
          success: true,
          bookingReference: booking.bookingReference,
          booking,
        };
      }, { isolationLevel: IsolationLevel.SERIALIZABLE });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to create booking',
      };
    }
  }

  /**
   * Get booking by reference
   */
  async getBooking(bookingReference: string): Promise<Booking | null> {
    return bookingRepository.getBooking(bookingReference);
  }

  /**
   * Cancel booking with refund calculation
   */
  async cancelBooking(bookingReference: string): Promise<CancellationResult> {
    try {
      const booking = await this.getBooking(bookingReference);
      
      if (!booking) {
        return { success: false, refundAmount: 0, refundStatus: 'pending', error: 'Booking not found' };
      }

      if (booking.bookingStatus === 'cancelled') {
        return { success: false, refundAmount: 0, refundStatus: 'pending', error: 'Booking already cancelled' };
      }

      // Calculate refund based on days before check-in
      const daysBeforeCheckIn = Math.floor(
        (new Date(booking.checkInDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      );

      let refundAmount = 0;
      if (daysBeforeCheckIn >= 7) {
        refundAmount = booking.totalAmount; // Full refund
      } else if (daysBeforeCheckIn >= 3) {
        refundAmount = booking.totalAmount * 0.5; // 50% refund
      }
      // No refund if < 3 days

      // Update booking status
      await bookingRepository.updateBookingStatus(bookingReference, 'cancelled');

      return {
        success: true,
        refundAmount,
        refundStatus: 'processed',
      };
    } catch (error: any) {
      return {
        success: false,
        refundAmount: 0,
        refundStatus: 'pending',
        error: error.message,
      };
    }
  }
}

export default new BookingManager();
