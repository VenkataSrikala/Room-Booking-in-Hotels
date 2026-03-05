-- Migration: Create payment_details table
-- Description: Stores payment transaction details for bookings

CREATE TABLE IF NOT EXISTS payment_details (
  payment_detail_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL,
  payment_id VARCHAR(100) NOT NULL,
  transaction_id VARCHAR(100),
  payment_method VARCHAR(50),
  amount DECIMAL(10, 2) NOT NULL CHECK (amount >= 0),
  status VARCHAR(20) NOT NULL,
  paid_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT fk_payment_details_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE,
  CONSTRAINT unique_payment_id UNIQUE(payment_id)
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_payment_details_booking ON payment_details(booking_id);
CREATE INDEX IF NOT EXISTS idx_payment_details_payment_id ON payment_details(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_details_transaction_id ON payment_details(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payment_details_status ON payment_details(status);

-- Comments for documentation
COMMENT ON TABLE payment_details IS 'Payment transaction details for bookings';
COMMENT ON COLUMN payment_details.payment_detail_id IS 'Unique identifier for the payment detail record';
COMMENT ON COLUMN payment_details.booking_id IS 'Reference to the associated booking';
COMMENT ON COLUMN payment_details.payment_id IS 'Payment ID from the payment gateway';
COMMENT ON COLUMN payment_details.transaction_id IS 'Transaction ID from the payment gateway';
COMMENT ON COLUMN payment_details.payment_method IS 'Payment method used (UPI, credit card, debit card, net banking)';
COMMENT ON COLUMN payment_details.amount IS 'Payment amount';
COMMENT ON COLUMN payment_details.status IS 'Payment status';
COMMENT ON COLUMN payment_details.paid_at IS 'Timestamp when payment was completed';
