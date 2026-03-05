import { PoolClient } from 'pg';
import { query } from '../db/pool';
import { PaymentDetails } from '../models/PaymentDetails';

/**
 * PaymentDetailsRepository - Data access layer for payment transaction management
 * Implements operations for storing and retrieving payment details
 */
export class PaymentDetailsRepository {
  /**
   * Save payment details for a booking
   * @param bookingId - Booking ID associated with the payment
   * @param paymentData - Payment details to save
   * @param client - Optional database client (for use within existing transaction)
   * @returns Saved payment details with generated ID
   */
  async savePaymentDetails(
    bookingId: string,
    paymentData: {
      paymentId: string;
      transactionId?: string;
      paymentMethod?: string;
      amount: number;
      status: string;
      paidAt?: Date;
    },
    client?: PoolClient
  ): Promise<PaymentDetails> {
    const executeQuery = async (dbClient: PoolClient | typeof query) => {
      const queryFn = typeof dbClient === 'function' ? dbClient : dbClient.query.bind(dbClient);
      
      const result = await queryFn(
        `INSERT INTO payment_details (
          booking_id, payment_id, transaction_id, payment_method,
          amount, status, paid_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING 
          payment_id as "paymentId",
          transaction_id as "transactionId",
          payment_method as "paymentMethod",
          amount,
          status,
          paid_at as "paidAt"`,
        [
          bookingId,
          paymentData.paymentId,
          paymentData.transactionId || null,
          paymentData.paymentMethod || null,
          paymentData.amount,
          paymentData.status,
          paymentData.paidAt || null,
        ]
      );

      const row = result.rows[0];
      return {
        paymentId: row.paymentId,
        transactionId: row.transactionId,
        paymentMethod: row.paymentMethod,
        amount: parseFloat(row.amount),
        status: row.status,
        paidAt: row.paidAt,
      };
    };

    // If client is provided, use it (already in a transaction)
    // Otherwise, use the regular query function
    if (client) {
      return executeQuery(client);
    } else {
      return executeQuery(query);
    }
  }

  /**
   * Get payment details by booking ID
   * @param bookingId - Booking ID to retrieve payment details for
   * @returns Payment details or null if not found
   */
  async getPaymentDetailsByBooking(bookingId: string): Promise<PaymentDetails | null> {
    const result = await query(
      `SELECT 
         payment_id as "paymentId",
         transaction_id as "transactionId",
         payment_method as "paymentMethod",
         amount,
         status,
         paid_at as "paidAt"
       FROM payment_details
       WHERE booking_id = $1`,
      [bookingId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      paymentId: row.paymentId,
      transactionId: row.transactionId,
      paymentMethod: row.paymentMethod,
      amount: parseFloat(row.amount),
      status: row.status,
      paidAt: row.paidAt,
    };
  }

  /**
   * Update payment status for a booking
   * @param paymentId - Payment ID to update
   * @param status - New payment status
   * @param additionalData - Optional additional data to update (transactionId, paymentMethod, paidAt)
   * @returns Updated payment details
   */
  async updatePaymentStatus(
    paymentId: string,
    status: string,
    additionalData?: {
      transactionId?: string;
      paymentMethod?: string;
      paidAt?: Date;
    }
  ): Promise<PaymentDetails> {
    // Build dynamic update query based on provided fields
    const fields: string[] = ['status = $2'];
    const values: any[] = [paymentId, status];
    let paramIndex = 3;

    if (additionalData?.transactionId !== undefined) {
      fields.push(`transaction_id = $${paramIndex++}`);
      values.push(additionalData.transactionId);
    }
    if (additionalData?.paymentMethod !== undefined) {
      fields.push(`payment_method = $${paramIndex++}`);
      values.push(additionalData.paymentMethod);
    }
    if (additionalData?.paidAt !== undefined) {
      fields.push(`paid_at = $${paramIndex++}`);
      values.push(additionalData.paidAt);
    }

    const result = await query(
      `UPDATE payment_details
       SET ${fields.join(', ')}
       WHERE payment_id = $1
       RETURNING 
         payment_id as "paymentId",
         transaction_id as "transactionId",
         payment_method as "paymentMethod",
         amount,
         status,
         paid_at as "paidAt"`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error(`Payment with ID ${paymentId} not found`);
    }

    const row = result.rows[0];
    return {
      paymentId: row.paymentId,
      transactionId: row.transactionId,
      paymentMethod: row.paymentMethod,
      amount: parseFloat(row.amount),
      status: row.status,
      paidAt: row.paidAt,
    };
  }
}

export default new PaymentDetailsRepository();
