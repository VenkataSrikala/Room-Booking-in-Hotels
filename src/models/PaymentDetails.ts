/**
 * Payment details data model interfaces
 * Represents payment transaction details for bookings
 */

export interface PaymentDetails {
  paymentId: string;
  transactionId: string;
  paymentMethod: string;
  amount: number;
  status: string;
  paidAt: Date;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  bookingReference: string;
  customerEmail: string;
  customerPhone: string;
}

export interface PaymentInitiation {
  paymentId: string;
  paymentUrl: string;
  expiresAt: Date;
}

export interface PaymentVerification {
  paymentId: string;
  status: 'success' | 'failed' | 'pending';
  transactionId?: string;
  paymentMethod?: string;
  paidAt?: Date;
}

export interface RefundResult {
  refundId: string;
  status: 'pending' | 'processed' | 'failed';
  amount: number;
}
