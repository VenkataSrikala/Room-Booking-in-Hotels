# Design Document: Hotel Room Booking System

## Overview

The hotel room booking system is a web-based application that enables customers to search for available hotel rooms, make reservations, process payments, and manage their bookings. The system also provides hotel staff with administrative capabilities to manage room inventory, set dynamic pricing, and generate business reports.

The system is designed with a focus on preventing double bookings through proper concurrency control, ensuring data consistency across all operations, and providing a responsive user experience. The architecture separates concerns into distinct layers: presentation (UI), business logic, data access, and external integrations.

Key design goals:
- Prevent double bookings through database-level locking mechanisms
- Ensure data consistency for all booking operations
- Support high concurrency for multiple simultaneous users
- Provide fast search responses (< 3 seconds) and booking lookups (< 2 seconds)
- Integrate securely with external payment gateways
- Support multiple payment methods common in India (UPI, cards, net banking)
- Enable flexible pricing strategies through a rule-based pricing engine

## Architecture

The system follows a layered architecture pattern with clear separation of concerns:

### Layers

1. **Presentation Layer**
   - Customer-facing web interface for searching, booking, and managing reservations
   - Staff-facing admin interface for inventory and pricing management
   - RESTful API endpoints for all operations

2. **Business Logic Layer**
   - Availability Engine: Determines room availability based on inventory and bookings
   - Pricing Engine: Calculates room rates based on dates, room types, and pricing rules
   - Booking Manager: Orchestrates the booking creation and cancellation workflows
   - Notification Service: Handles email and SMS notifications

3. **Data Access Layer**
   - Repository pattern for database operations
   - Transaction management for atomic operations
   - Database connection pooling

4. **Integration Layer**
   - Payment Gateway adapter for processing payments and refunds
   - Email service adapter for sending notifications
   - SMS service adapter for text notifications

### Technology Stack

- **Backend**: Node.js with Express.js framework
- **Database**: PostgreSQL with row-level locking support
- **Payment Integration**: Razorpay (popular in India, supports UPI, cards, net banking)
- **Email Service**: SendGrid or AWS SES
- **SMS Service**: Twilio or AWS SNS
- **Caching**: Redis for frequently accessed data (room inventory, pricing rules)

### Deployment Architecture

```mermaid
graph TB
    Client[Web Browser]
    LB[Load Balancer]
    API1[API Server 1]
    API2[API Server 2]
    Cache[Redis Cache]
    DB[(PostgreSQL)]
    PG[Payment Gateway]
    Email[Email Service]
    SMS[SMS Service]
    
    Client --> LB
    LB --> API1
    LB --> API2
    API1 --> Cache
    API2 --> Cache
    API1 --> DB
    API2 --> DB
    API1 --> PG
    API2 --> PG
    API1 --> Email
    API2 --> Email
    API1 --> SMS
    API2 --> SMS
```

## Components and Interfaces

### 1. Availability Engine

**Responsibility**: Determine which rooms are available for a given date range and criteria.

**Interface**:
```typescript
interface AvailabilityEngine {
  searchAvailableRooms(
    location: string,
    checkInDate: Date,
    checkOutDate: Date,
    guestCount: number
  ): Promise<AvailableRoom[]>;
  
  isRoomAvailable(
    roomId: string,
    checkInDate: Date,
    checkOutDate: Date
  ): Promise<boolean>;
}

interface AvailableRoom {
  roomId: string;
  roomNumber: string;
  roomType: string;
  capacity: number;
  amenities: string[];
  pricePerNight: number;
  totalPrice: number;
}
```

**Implementation Notes**:
- Queries the database for rooms not booked during the requested date range
- Uses date range overlap logic: a room is unavailable if there exists a booking where `(checkIn < requestedCheckOut) AND (checkOut > requestedCheckIn)`
- Filters results by guest capacity
- Caches room inventory data in Redis with TTL of 5 minutes
- Calls Pricing Engine to calculate prices for each available room

### 2. Pricing Engine

**Responsibility**: Calculate room rates based on dates, room types, and pricing rules.

**Interface**:
```typescript
interface PricingEngine {
  calculatePrice(
    roomType: string,
    checkInDate: Date,
    checkOutDate: Date
  ): Promise<PriceBreakdown>;
  
  addPricingRule(rule: PricingRule): Promise<void>;
  updatePricingRule(ruleId: string, rule: PricingRule): Promise<void>;
  deletePricingRule(ruleId: string): Promise<void>;
}

interface PriceBreakdown {
  basePrice: number;
  adjustments: PriceAdjustment[];
  totalPrice: number;
  pricePerNight: number;
}

interface PriceAdjustment {
  date: Date;
  ruleName: string;
  adjustmentType: 'percentage' | 'fixed';
  adjustmentValue: number;
  appliedAmount: number;
}

interface PricingRule {
  ruleId?: string;
  roomType: string;
  startDate: Date;
  endDate: Date;
  adjustmentType: 'percentage' | 'fixed';
  adjustmentValue: number;
  priority: number; // Higher priority rules override lower priority
  description: string;
}
```

**Implementation Notes**:
- Stores pricing rules in the database with date ranges
- When multiple rules apply to the same date, uses the rule with highest priority
- Calculates price for each night in the date range
- Caches active pricing rules in Redis
- Returns detailed breakdown showing base price and all adjustments

### 3. Booking Manager

**Responsibility**: Orchestrate booking creation, cancellation, and retrieval operations.

**Interface**:
```typescript
interface BookingManager {
  createBooking(request: BookingRequest): Promise<BookingResult>;
  getBooking(bookingReference: string): Promise<Booking>;
  cancelBooking(bookingReference: string): Promise<CancellationResult>;
  listBookings(filters: BookingFilters): Promise<Booking[]>;
}

interface BookingRequest {
  roomId: string;
  checkInDate: Date;
  checkOutDate: Date;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  guestCount: number;
}

interface BookingResult {
  success: boolean;
  bookingReference?: string;
  booking?: Booking;
  error?: string;
}

interface Booking {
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
  paymentStatus: 'pending' | 'completed' | 'failed' | 'refunded';
  bookingStatus: 'confirmed' | 'cancelled';
  createdAt: Date;
  paymentDetails?: PaymentDetails;
}

interface CancellationResult {
  success: boolean;
  refundAmount: number;
  refundStatus: 'pending' | 'processed';
  error?: string;
}
```

**Implementation Notes**:
- Uses database transactions to ensure atomicity
- Implements pessimistic locking (SELECT FOR UPDATE) when checking availability during booking creation
- Generates unique booking references using UUID v4
- Coordinates with Payment Gateway and Notification Service
- Implements cancellation policy logic (e.g., full refund if cancelled 7+ days before check-in, 50% if 3-7 days, no refund if < 3 days)

### 4. Payment Gateway Adapter

**Responsibility**: Interface with external payment service (Razorpay).

**Interface**:
```typescript
interface PaymentGatewayAdapter {
  initiatePayment(request: PaymentRequest): Promise<PaymentInitiation>;
  verifyPayment(paymentId: string): Promise<PaymentVerification>;
  processRefund(paymentId: string, amount: number): Promise<RefundResult>;
}

interface PaymentRequest {
  amount: number;
  currency: string;
  bookingReference: string;
  customerEmail: string;
  customerPhone: string;
}

interface PaymentInitiation {
  paymentId: string;
  paymentUrl: string;
  expiresAt: Date;
}

interface PaymentVerification {
  paymentId: string;
  status: 'success' | 'failed' | 'pending';
  transactionId?: string;
  paymentMethod?: string;
  paidAt?: Date;
}

interface PaymentDetails {
  paymentId: string;
  transactionId: string;
  paymentMethod: string;
  amount: number;
  status: string;
  paidAt: Date;
}

interface RefundResult {
  refundId: string;
  status: 'pending' | 'processed' | 'failed';
  amount: number;
}
```

**Implementation Notes**:
- Wraps Razorpay API calls
- Handles webhook callbacks for payment status updates
- Implements retry logic for failed API calls
- Stores payment credentials securely in environment variables
- Logs all payment transactions for audit purposes

### 5. Notification Service

**Responsibility**: Send email and SMS notifications to customers.

**Interface**:
```typescript
interface NotificationService {
  sendBookingConfirmation(booking: Booking): Promise<void>;
  sendCancellationConfirmation(booking: Booking, refundAmount: number): Promise<void>;
  sendCheckInReminder(booking: Booking): Promise<void>;
  sendPaymentFailureNotification(booking: Booking): Promise<void>;
}
```

**Implementation Notes**:
- Uses template-based email generation
- Sends both email and SMS for critical notifications (confirmation, cancellation)
- Implements async/queue-based sending to avoid blocking main operations
- Handles notification failures gracefully (logs errors but doesn't fail the main operation)
- Schedules check-in reminders using a background job scheduler (e.g., node-cron)

### 6. Room Inventory Manager

**Responsibility**: Manage room inventory for hotel staff.

**Interface**:
```typescript
interface RoomInventoryManager {
  addRoom(room: RoomInput): Promise<Room>;
  updateRoom(roomId: string, updates: Partial<RoomInput>): Promise<Room>;
  removeRoom(roomId: string): Promise<RemovalResult>;
  getRoom(roomId: string): Promise<Room>;
  listRooms(filters: RoomFilters): Promise<Room[]>;
}

interface RoomInput {
  roomNumber: string;
  roomType: string;
  capacity: number;
  floor: number;
  amenities: string[];
  basePrice: number;
  location: string;
  hotelName: string;
}

interface Room extends RoomInput {
  roomId: string;
  createdAt: Date;
  updatedAt: Date;
}

interface RemovalResult {
  success: boolean;
  error?: string;
  affectedBookings?: Booking[];
}
```

**Implementation Notes**:
- Validates room data before persistence
- Checks for future bookings before allowing room removal
- Invalidates cache entries when room data changes
- Maintains audit log of all inventory changes

### 7. Report Generator

**Responsibility**: Generate business reports for hotel staff.

**Interface**:
```typescript
interface ReportGenerator {
  generateBookingReport(
    startDate: Date,
    endDate: Date,
    filters: ReportFilters
  ): Promise<BookingReport>;
  
  exportReport(report: BookingReport, format: 'pdf' | 'csv'): Promise<Buffer>;
}

interface ReportFilters {
  roomType?: string;
  bookingStatus?: string;
}

interface BookingReport {
  startDate: Date;
  endDate: Date;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  occupancyRate: number;
  cancellationRate: number;
  bookingsByRoomType: Map<string, number>;
  revenueByRoomType: Map<string, number>;
}
```

**Implementation Notes**:
- Uses aggregation queries for efficient report generation
- Caches report results for 1 hour if the date range is in the past
- Uses PDF generation library (e.g., pdfkit) for PDF exports
- Uses CSV generation library (e.g., csv-writer) for CSV exports
- Calculates occupancy rate as: (booked room-nights / total available room-nights) * 100

## Data Models

### Database Schema

```sql
-- Rooms table
CREATE TABLE rooms (
  room_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_number VARCHAR(20) NOT NULL,
  room_type VARCHAR(50) NOT NULL,
  capacity INTEGER NOT NULL,
  floor INTEGER NOT NULL,
  amenities TEXT[] NOT NULL,
  base_price DECIMAL(10, 2) NOT NULL,
  location VARCHAR(100) NOT NULL,
  hotel_name VARCHAR(200) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(room_number, location)
);

CREATE INDEX idx_rooms_type_location ON rooms(room_type, location);
CREATE INDEX idx_rooms_capacity ON rooms(capacity);

-- Bookings table
CREATE TABLE bookings (
  booking_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference VARCHAR(20) UNIQUE NOT NULL,
  room_id UUID NOT NULL REFERENCES rooms(room_id),
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  customer_name VARCHAR(200) NOT NULL,
  customer_email VARCHAR(200) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  guest_count INTEGER NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_status VARCHAR(20) NOT NULL,
  booking_status VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK (check_out_date > check_in_date),
  CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  CHECK (booking_status IN ('confirmed', 'cancelled'))
);

CREATE INDEX idx_bookings_reference ON bookings(booking_reference);
CREATE INDEX idx_bookings_room_dates ON bookings(room_id, check_in_date, check_out_date);
CREATE INDEX idx_bookings_dates ON bookings(check_in_date, check_out_date);
CREATE INDEX idx_bookings_status ON bookings(booking_status);
CREATE INDEX idx_bookings_customer_email ON bookings(customer_email);

-- Payment details table
CREATE TABLE payment_details (
  payment_detail_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(booking_id),
  payment_id VARCHAR(100) NOT NULL,
  transaction_id VARCHAR(100),
  payment_method VARCHAR(50),
  amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(20) NOT NULL,
  paid_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(payment_id)
);

CREATE INDEX idx_payment_details_booking ON payment_details(booking_id);

-- Pricing rules table
CREATE TABLE pricing_rules (
  rule_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  adjustment_type VARCHAR(20) NOT NULL,
  adjustment_value DECIMAL(10, 2) NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK (end_date >= start_date),
  CHECK (adjustment_type IN ('percentage', 'fixed'))
);

CREATE INDEX idx_pricing_rules_dates ON pricing_rules(start_date, end_date);
CREATE INDEX idx_pricing_rules_room_type ON pricing_rules(room_type);

-- Audit log table for tracking changes
CREATE TABLE audit_log (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID NOT NULL,
  action VARCHAR(50) NOT NULL,
  user_type VARCHAR(20) NOT NULL,
  user_id VARCHAR(100),
  changes JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_created ON audit_log(created_at);
```

### Entity Relationships

```mermaid
erDiagram
    ROOMS ||--o{ BOOKINGS : "has"
    BOOKINGS ||--|| PAYMENT_DETAILS : "has"
    ROOMS ||--o{ PRICING_RULES : "applies to"
    
    ROOMS {
        uuid room_id PK
        string room_number
        string room_type
        int capacity
        int floor
        array amenities
        decimal base_price
        string location
        string hotel_name
    }
    
    BOOKINGS {
        uuid booking_id PK
        string booking_reference UK
        uuid room_id FK
        date check_in_date
        date check_out_date
        string customer_name
        string customer_email
        string customer_phone
        int guest_count
        decimal total_amount
        string payment_status
        string booking_status
    }
    
    PAYMENT_DETAILS {
        uuid payment_detail_id PK
        uuid booking_id FK
        string payment_id
        string transaction_id
        string payment_method
        decimal amount
        string status
        timestamp paid_at
    }
    
    PRICING_RULES {
        uuid rule_id PK
        string room_type
        date start_date
        date end_date
        string adjustment_type
        decimal adjustment_value
        int priority
        string description
    }
```

### Data Validation Rules

1. **Date Validation**:
   - Check-out date must be after check-in date
   - Check-in date must not be in the past (at time of booking creation)
   - Date ranges must be valid calendar dates

2. **Room Validation**:
   - Room capacity must be positive integer
   - Base price must be positive decimal
   - Room number must be unique within a location
   - Amenities array must not be empty

3. **Booking Validation**:
   - Guest count must not exceed room capacity
   - Customer email must be valid email format
   - Customer phone must be valid phone number format
   - Booking reference must be unique

4. **Pricing Rule Validation**:
   - Adjustment value must be positive
   - For percentage adjustments, value should typically be between -100 and 500
   - Priority must be non-negative integer
   - Date range must be valid

### Concurrency Control

To prevent double bookings, the system implements the following concurrency control mechanism:

1. **Pessimistic Locking**: When creating a booking, use `SELECT FOR UPDATE` to lock the room record:
   ```sql
   BEGIN TRANSACTION;
   
   -- Lock the room and check availability
   SELECT room_id FROM rooms WHERE room_id = $1 FOR UPDATE;
   
   -- Check for overlapping bookings
   SELECT COUNT(*) FROM bookings 
   WHERE room_id = $1 
     AND booking_status = 'confirmed'
     AND check_in_date < $3 
     AND check_out_date > $2;
   
   -- If count is 0, proceed with booking creation
   INSERT INTO bookings (...) VALUES (...);
   
   COMMIT;
   ```

2. **Transaction Isolation**: Use `SERIALIZABLE` isolation level for booking transactions to prevent phantom reads

3. **Timeout Handling**: Set transaction timeout to 5 seconds to prevent long-held locks

4. **Retry Logic**: If a transaction fails due to lock timeout, retry up to 3 times with exponential backoff



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Search Results Match Criteria

*For any* search query with location, check-in date, check-out date, and guest count, all returned rooms must match the location, have capacity greater than or equal to the guest count, and have no confirmed bookings that overlap with the requested date range.

**Validates: Requirements 1.1**

### Property 2: Check-Out After Check-In Validation

*For any* date pair where check-out date is before or equal to check-in date, the system must reject the search or booking request with a validation error.

**Validates: Requirements 1.2**

### Property 3: No Past Check-In Dates

*For any* check-in date that is in the past (before the current date), the system must reject the search or booking request with a validation error.

**Validates: Requirements 1.3**

### Property 4: Search Results Completeness

*For any* room returned in search results, the result must include room type, capacity, amenities array, and price information.

**Validates: Requirements 1.4**

### Property 5: Unique Booking References

*For any* two bookings created by the system, their booking references must be unique.

**Validates: Requirements 2.1**

### Property 6: Concurrent Booking Prevention

*For any* room and date range, when multiple booking attempts are made concurrently for overlapping dates, at most one booking must succeed and be confirmed.

**Validates: Requirements 2.2, 9.1**

### Property 7: Required Booking Fields

*For any* booking creation attempt that is missing customer name, contact number, email address, or guest count, the system must reject the request with a validation error.

**Validates: Requirements 2.3**

### Property 8: Booking Amount Matches Pricing Engine

*For any* booking, the total amount stored in the booking must equal the amount calculated by the pricing engine for the same room type and date range.

**Validates: Requirements 2.4**

### Property 9: Payment Initiation

*For any* booking created, a payment record must be initiated through the payment gateway.

**Validates: Requirements 3.1**

### Property 10: Successful Payment Confirmation

*For any* booking where payment succeeds, the booking status must be set to 'confirmed' and a confirmation notification must be sent to the customer.

**Validates: Requirements 3.3, 10.1**

### Property 11: Failed Payment Room Release

*For any* booking where payment fails, the room must become available again for the same date range, and the booking status must reflect the failure.

**Validates: Requirements 3.4**

### Property 12: Payment Details Persistence

*For any* booking with a completed payment, retrieving the booking must return the associated payment details including payment ID, transaction ID, payment method, and amount.

**Validates: Requirements 3.5**

### Property 13: Booking Retrieval Round Trip

*For any* booking created in the system, retrieving it by its booking reference must return all the original booking details including hotel name, room details, dates, guest information, and payment status.

**Validates: Requirements 4.1, 4.2**

### Property 14: Invalid Booking Reference Error

*For any* booking reference that does not exist in the system, retrieval attempts must return an error indicating the booking was not found.

**Validates: Requirements 4.3**

### Property 15: Cancellation Releases Room

*For any* confirmed booking that is cancelled, the room must become available for booking again for the same date range.

**Validates: Requirements 5.1**

### Property 16: Refund Calculation Matches Policy

*For any* booking cancellation, the refund amount must match the cancellation policy calculation based on the number of days between cancellation and check-in date.

**Validates: Requirements 5.2**

### Property 17: Refund Processing

*For any* cancelled booking with a completed payment, a refund must be initiated through the payment gateway.

**Validates: Requirements 5.3**

### Property 18: Cancellation Notification

*For any* booking cancellation, a cancellation confirmation notification must be sent to the customer via email and SMS.

**Validates: Requirements 5.4, 10.3, 10.4**

### Property 19: Room Data Persistence Round Trip

*For any* room added to the system with room number, room type, capacity, floor, amenities, and base price, retrieving the room must return all the original data.

**Validates: Requirements 6.1**

### Property 20: Room Updates Preserve Bookings

*For any* room with existing confirmed bookings, updating the room details must not modify or delete the existing booking records.

**Validates: Requirements 6.2**

### Property 21: Room Removal Validation

*For any* room with future confirmed bookings (check-in date >= current date), attempting to remove the room must fail and return the list of affected bookings.

**Validates: Requirements 6.3, 6.4**

### Property 22: Pricing Rule Application

*For any* pricing rule defined for a room type and date range, calculating the price for a booking matching that room type and overlapping date range must apply the rule's adjustment.

**Validates: Requirements 7.1**

### Property 23: Pricing Adjustment Types

*For any* pricing rule with adjustment type 'percentage', the adjustment must be calculated as a percentage of the base price; for adjustment type 'fixed', the adjustment must be added/subtracted as an absolute amount.

**Validates: Requirements 7.2**

### Property 24: Pricing Rule Priority

*For any* date where multiple pricing rules apply to the same room type, only the rule with the highest priority value must be applied to the price calculation.

**Validates: Requirements 7.3**

### Property 25: Report Data Accuracy

*For any* date range, the generated report must accurately calculate total bookings (count of all bookings), total revenue (sum of all booking amounts), occupancy rate (booked room-nights / available room-nights), and cancellation rate (cancelled bookings / total bookings).

**Validates: Requirements 8.1, 8.2**

### Property 26: Report Filtering

*For any* report filter criteria (room type, date range, or booking status), the report must include only bookings that match all specified filter criteria.

**Validates: Requirements 8.3**

### Property 27: Concurrent Booking Failure Notification

*For any* booking attempt that fails due to concurrent booking of the same room, the response must include an error message and a list of alternative available rooms for the same criteria.

**Validates: Requirements 9.3**

### Property 28: Booking Confirmation Notification

*For any* confirmed booking, a confirmation notification must be sent via both email and SMS, containing the booking details and booking reference.

**Validates: Requirements 10.1, 10.4**

## Error Handling

The system implements comprehensive error handling across all layers:

### Error Categories

1. **Validation Errors** (HTTP 400)
   - Invalid date ranges (check-out before check-in, past check-in dates)
   - Missing required fields
   - Invalid data formats (email, phone number)
   - Guest count exceeding room capacity
   - Invalid booking references

2. **Business Logic Errors** (HTTP 409)
   - Room not available (concurrent booking)
   - Room already booked for requested dates
   - Cannot cancel already cancelled booking
   - Cannot remove room with future bookings

3. **Payment Errors** (HTTP 402)
   - Payment gateway timeout
   - Payment declined
   - Insufficient funds
   - Invalid payment method

4. **System Errors** (HTTP 500)
   - Database connection failures
   - External service unavailability (payment gateway, email, SMS)
   - Transaction deadlocks
   - Unexpected exceptions

### Error Response Format

All errors return a consistent JSON structure:

```typescript
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    requestId: string;
  };
}
```

### Error Handling Strategies

1. **Validation Errors**: Return immediately with descriptive error message
2. **Concurrent Booking Conflicts**: Retry transaction up to 3 times with exponential backoff
3. **Payment Gateway Failures**: Implement circuit breaker pattern; fallback to manual payment processing
4. **Database Failures**: Retry transient errors; alert on persistent failures
5. **Notification Failures**: Log error but don't fail the main operation; implement retry queue

### Logging and Monitoring

- Log all errors with full context (request ID, user ID, timestamp, stack trace)
- Set up alerts for:
  - High error rates (> 5% of requests)
  - Payment gateway failures
  - Database connection pool exhaustion
  - Concurrent booking conflicts (> 10% of booking attempts)
- Track error metrics in monitoring dashboard

## Testing Strategy

The system employs a dual testing approach combining unit tests and property-based tests to ensure comprehensive coverage and correctness.

### Unit Testing

Unit tests focus on specific examples, edge cases, and integration points:

1. **Component-Level Tests**
   - Test individual functions and methods with specific inputs
   - Mock external dependencies (database, payment gateway, notification services)
   - Verify error handling for edge cases

2. **Integration Tests**
   - Test interactions between components
   - Use test database with known data
   - Verify end-to-end workflows (search → book → pay → confirm)

3. **Edge Cases to Test**
   - Empty search results
   - Booking on the same day as check-in
   - Cancelling a booking on the check-in date
   - Room removal with no bookings
   - Multiple pricing rules with same priority
   - Payment gateway timeout scenarios
   - Notification service failures

4. **Example-Based Tests**
   - No rooms available message (Requirement 1.5)
   - Supported payment methods (Requirement 3.2)
   - Report export formats (Requirement 8.4)
   - Check-in reminder scheduling (Requirement 10.2)

### Property-Based Testing

Property-based tests verify universal properties across randomly generated inputs using a property-based testing library (fast-check for Node.js).

**Configuration**:
- Minimum 100 iterations per property test
- Each test tagged with: **Feature: hotel-room-booking, Property {number}: {property_text}**

**Property Test Implementation**:

Each of the 28 correctness properties defined above must be implemented as a property-based test. The tests should:

1. Generate random valid inputs (rooms, bookings, dates, pricing rules)
2. Execute the system operation
3. Verify the property holds for all generated inputs

**Example Property Test Structure**:

```typescript
// Feature: hotel-room-booking, Property 2: Check-Out After Check-In Validation
test('check-out date must be after check-in date', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.date(), // check-in date
      fc.integer({ min: -30, max: 0 }), // days offset (negative or zero)
      async (checkIn, offset) => {
        const checkOut = new Date(checkIn);
        checkOut.setDate(checkOut.getDate() + offset);
        
        const result = await searchRooms({
          location: 'Mumbai',
          checkInDate: checkIn,
          checkOutDate: checkOut,
          guestCount: 2
        });
        
        // Property: invalid date range must be rejected
        expect(result.error).toBeDefined();
        expect(result.error.code).toBe('INVALID_DATE_RANGE');
      }
    ),
    { numRuns: 100 }
  );
});
```

**Generator Strategies**:

- **Dates**: Generate valid date ranges, past dates, future dates
- **Rooms**: Generate rooms with various types, capacities, amenities
- **Bookings**: Generate bookings with overlapping and non-overlapping date ranges
- **Pricing Rules**: Generate rules with different priorities and date ranges
- **Customer Data**: Generate valid and invalid email/phone formats

**Edge Case Handling in Generators**:

The property test generators must include edge cases:
- Empty strings and whitespace-only strings
- Boundary dates (today, far future)
- Minimum and maximum capacities
- Empty amenities arrays
- Zero and negative prices (should be rejected)
- Concurrent booking scenarios (Requirement 2.5, 9.1)
- Already cancelled bookings (Requirement 5.5)

### Test Coverage Goals

- Unit test coverage: > 80% of code lines
- Property test coverage: 100% of correctness properties
- Integration test coverage: All critical user workflows
- Edge case coverage: All identified edge cases from requirements

### Testing Tools

- **Unit Testing**: Jest or Mocha
- **Property-Based Testing**: fast-check
- **Integration Testing**: Supertest for API testing
- **Database Testing**: In-memory PostgreSQL or Docker containers
- **Mocking**: Sinon.js or Jest mocks
- **Coverage**: Istanbul/nyc

### Continuous Integration

- Run all tests on every commit
- Fail build if any test fails or coverage drops below threshold
- Run property tests with increased iterations (1000+) in nightly builds
- Performance tests for search and booking operations

