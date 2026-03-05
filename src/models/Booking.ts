/**
 * Booking data model interfaces
 * Represents customer bookings for hotel rooms
 */

import { PaymentDetails } from './PaymentDetails';

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  bookingReference: string;
  roomId: string;
  roomNumber: string;
  roomType: string;
  hotelName: string;
  checkInDate: Date;
  checkOutDate: Date;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  guestCount: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  createdAt: Date;
  paymentDetails?: PaymentDetails;
}

export interface BookingRequest {
  roomId: string;
  checkInDate: Date;
  checkOutDate: Date;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  guestCount: number;
}

export interface BookingResult {
  success: boolean;
  bookingReference?: string;
  booking?: Booking;
  error?: string;
}

export interface BookingFilters {
  roomType?: string;
  bookingStatus?: BookingStatus;
  paymentStatus?: PaymentStatus;
  customerEmail?: string;
  startDate?: Date;
  endDate?: Date;
}

export interface CancellationResult {
  success: boolean;
  refundAmount: number;
  refundStatus: 'pending' | 'processed';
  error?: string;
}
