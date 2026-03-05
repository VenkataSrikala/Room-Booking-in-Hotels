/**
 * Data model interfaces for the hotel room booking system
 * 
 * This module exports all TypeScript interfaces that represent the data models
 * used throughout the application. These interfaces match the database schema
 * and are used for type safety across repositories, services, and controllers.
 */

// Room models
export {
  Room,
  RoomInput,
  RoomFilters,
  RemovalResult,
  AvailableRoom,
} from './Room';

// Booking models
export {
  Booking,
  BookingRequest,
  BookingResult,
  BookingFilters,
  CancellationResult,
  PaymentStatus,
  BookingStatus,
} from './Booking';

// Payment models
export {
  PaymentDetails,
  PaymentRequest,
  PaymentInitiation,
  PaymentVerification,
  RefundResult,
} from './PaymentDetails';

// Pricing models
export {
  PricingRule,
  PriceBreakdown,
  PriceAdjustment,
  AdjustmentType,
} from './PricingRule';
