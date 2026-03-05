-- Migration: Create rooms table
-- Description: Stores hotel room inventory with details like room number, type, capacity, amenities, and pricing

CREATE TABLE IF NOT EXISTS rooms (
  room_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_number VARCHAR(20) NOT NULL,
  room_type VARCHAR(50) NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  floor INTEGER NOT NULL,
  amenities TEXT[] NOT NULL,
  base_price DECIMAL(10, 2) NOT NULL CHECK (base_price > 0),
  location VARCHAR(100) NOT NULL,
  hotel_name VARCHAR(200) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_room_number_location UNIQUE(room_number, location)
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_rooms_type_location ON rooms(room_type, location);
CREATE INDEX IF NOT EXISTS idx_rooms_capacity ON rooms(capacity);
CREATE INDEX IF NOT EXISTS idx_rooms_location ON rooms(location);

-- Comments for documentation
COMMENT ON TABLE rooms IS 'Hotel room inventory with details and pricing information';
COMMENT ON COLUMN rooms.room_id IS 'Unique identifier for the room';
COMMENT ON COLUMN rooms.room_number IS 'Room number (e.g., 101, 202)';
COMMENT ON COLUMN rooms.room_type IS 'Type of room (e.g., Standard, Deluxe, Suite)';
COMMENT ON COLUMN rooms.capacity IS 'Maximum number of guests the room can accommodate';
COMMENT ON COLUMN rooms.floor IS 'Floor number where the room is located';
COMMENT ON COLUMN rooms.amenities IS 'Array of amenities available in the room';
COMMENT ON COLUMN rooms.base_price IS 'Base price per night for the room';
COMMENT ON COLUMN rooms.location IS 'Location/city of the hotel';
COMMENT ON COLUMN rooms.hotel_name IS 'Name of the hotel';
