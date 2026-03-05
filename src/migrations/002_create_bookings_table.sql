-- Migration: Create bookings table
-- Description: Stores customer bookings with room, date, guest, and payment information

CREATE TABLE IF NOT EXISTS bookings (
  booking_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference VARCHAR(20) UNIQUE NOT NULL,
  room_id UUID NOT NULL,
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  customer_name VARCHAR(200) NOT NULL,
  customer_email VARCHAR(200) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  guest_count INTEGER NOT NULL CHECK (guest_count > 0),
  total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
  payment_status VARCHAR(20) NOT NULL,
  booking_status VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT fk_bookings_room FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE RESTRICT,
  CONSTRAINT check_dates CHECK (check_out_date > check_in_date),
  CONSTRAINT check_payment_status CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  CONSTRAINT check_booking_status CHECK (booking_status IN ('confirmed', 'cancelled'))
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_bookings_reference ON bookings(booking_reference);
CREATE INDEX IF NOT EXISTS idx_bookings_room_dates ON bookings(room_id, check_in_date, check_out_date);
CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(check_in_date, check_out_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(booking_status);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_email ON bookings(customer_email);
CREATE INDEX IF NOT EXISTS idx_bookings_payment_status ON bookings(payment_status);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at);

-- Comments for documentation
COMMENT ON TABLE bookings IS 'Customer bookings for hotel rooms';
COMMENT ON COLUMN bookings.booking_id IS 'Unique identifier for the booking';
COMMENT ON COLUMN bookings.booking_reference IS 'Human-readable unique booking reference code';
COMMENT ON COLUMN bookings.room_id IS 'Reference to the booked room';
COMMENT ON COLUMN bookings.check_in_date IS 'Date when the customer checks in';
COMMENT ON COLUMN bookings.check_out_date IS 'Date when the customer checks out';
COMMENT ON COLUMN bookings.customer_name IS 'Name of the customer making the booking';
COMMENT ON COLUMN bookings.customer_email IS 'Email address of the customer';
COMMENT ON COLUMN bookings.customer_phone IS 'Phone number of the customer';
COMMENT ON COLUMN bookings.guest_count IS 'Number of guests for the booking';
COMMENT ON COLUMN bookings.total_amount IS 'Total amount for the booking';
COMMENT ON COLUMN bookings.payment_status IS 'Status of payment: pending, completed, failed, refunded';
COMMENT ON COLUMN bookings.booking_status IS 'Status of booking: confirmed, cancelled';
