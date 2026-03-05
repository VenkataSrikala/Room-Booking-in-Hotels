/**
 * Room data model interfaces
 * Represents hotel room inventory with details and pricing
 */

export interface Room {
  roomId: string;
  roomNumber: string;
  roomType: string;
  capacity: number;
  floor: number;
  amenities: string[];
  basePrice: number;
  location: string;
  hotelName: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoomInput {
  roomNumber: string;
  roomType: string;
  capacity: number;
  floor: number;
  amenities: string[];
  basePrice: number;
  location: string;
  hotelName: string;
}

export interface RoomFilters {
  roomType?: string;
  location?: string;
  minCapacity?: number;
  maxCapacity?: number;
  minPrice?: number;
  maxPrice?: number;
}

export interface RemovalResult {
  success: boolean;
  error?: string;
  affectedBookings?: Array<{
    bookingReference: string;
    checkInDate: Date;
    checkOutDate: Date;
  }>;
}

export interface AvailableRoom {
  roomId: string;
  roomNumber: string;
  roomType: string;
  capacity: number;
  amenities: string[];
  pricePerNight: number;
  totalPrice: number;
}
