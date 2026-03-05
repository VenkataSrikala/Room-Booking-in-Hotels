# Implementation Plan: Hotel Room Booking System

## Overview

This implementation plan breaks down the hotel room booking system into discrete coding tasks. The system will be built using Node.js with TypeScript, Express.js for the API layer, PostgreSQL for data persistence, and Redis for caching. The implementation follows a layered architecture with clear separation between data access, business logic, and API layers.

The tasks are organized to build incrementally, starting with foundational data models and database setup, then implementing core business logic components, followed by API endpoints, and finally integration with external services. Each major component includes corresponding test tasks to validate functionality.

## Tasks

- [x] 1. Set up project structure and dependencies
  - Initialize Node.js project with TypeScript configuration
  - Install dependencies: Express.js, PostgreSQL client (pg), Redis client, TypeScript types
  - Set up ESLint and Prettier for code quality
  - Create directory structure: src/models, src/repositories, src/services, src/controllers, src/middleware, src/utils, src/config
  - Configure environment variables for database, Redis, and external services
  - _Requirements: All requirements (foundational setup)_

- [x] 2. Implement database schema and migrations
  - [x] 2.1 Create database migration files for all tables
    - Write SQL migrations for rooms, bookings, payment_details, pricing_rules, and audit_log tables
    - Include all indexes, constraints, and foreign key relationships as specified in design
    - _Requirements: 1.1, 2.1, 3.5, 6.1, 7.1_
  
  - [x] 2.2 Create TypeScript interfaces for data models
    - Define interfaces for Room, Booking, PaymentDetails, PricingRule, and related types
    - Match the interface definitions from the design document
    - _Requirements: 1.4, 2.1, 3.5, 6.1, 7.1_
  
  - [x] 2.3 Set up database connection pool and transaction utilities
    - Configure PostgreSQL connection pool with proper settings
    - Create transaction wrapper utilities for atomic operations
    - Implement connection health check
    - _Requirements: 2.2, 9.1_

- [x] 3. Implement data access layer (repositories)
  - [x] 3.1 Create RoomRepository with CRUD operations
    - Implement methods: addRoom, updateRoom, removeRoom, getRoom, listRooms
    - Include validation for room removal (check for future bookings)
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  
  - [ ]* 3.2 Write property test for RoomRepository
    - **Property 19: Room Data Persistence Round Trip**
    - **Validates: Requirements 6.1**
  
  - [x] 3.3 Create BookingRepository with booking operations
    - Implement methods: createBooking, getBooking, listBookings, updateBookingStatus
    - Include pessimistic locking (SELECT FOR UPDATE) for concurrent booking prevention
    - Implement query for checking overlapping bookings
    - _Requirements: 2.1, 2.2, 4.1, 5.1, 9.1_
  
  - [ ]* 3.4 Write property test for BookingRepository
    - **Property 5: Unique Booking References**
    - **Validates: Requirements 2.1**
  
  - [x] 3.5 Create PricingRuleRepository with rule management
    - Implement methods: addPricingRule, updatePricingRule, deletePricingRule, getPricingRulesForDateRange
    - Include query to fetch rules by room type and date range with priority ordering
    - _Requirements: 7.1, 7.3_
  
  - [x] 3.6 Create PaymentDetailsRepository
    - Implement methods: savePaymentDetails, getPaymentDetailsByBooking, updatePaymentStatus
    - _Requirements: 3.1, 3.5_

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement Pricing Engine
  - [x] 5.1 Create PricingEngine service
    - Implement calculatePrice method with base price calculation
    - Implement logic to fetch and apply pricing rules based on date range and room type
    - Handle percentage and fixed adjustment types
    - Apply highest priority rule when multiple rules match
    - Return detailed PriceBreakdown with adjustments
    - _Requirements: 7.1, 7.2, 7.3, 7.4_
  
  - [ ]* 5.2 Write property test for PricingEngine
    - **Property 22: Pricing Rule Application**
    - **Validates: Requirements 7.1**
  
  - [ ]* 5.3 Write property test for pricing adjustment types
    - **Property 23: Pricing Adjustment Types**
    - **Validates: Requirements 7.2**
  
  - [ ]* 5.4 Write property test for pricing rule priority
    - **Property 24: Pricing Rule Priority**
    - **Validates: Requirements 7.3**
  
  - [x] 5.5 Implement pricing rule management methods
    - Implement addPricingRule, updatePricingRule, deletePricingRule
    - Add validation for pricing rule data
    - _Requirements: 7.1, 7.4_
  
  - [x] 5.6 Add Redis caching for pricing rules
    - Cache active pricing rules with 5-minute TTL
    - Invalidate cache when rules are added, updated, or deleted
    - _Requirements: 7.1_

- [x] 6. Implement Availability Engine
  - [x] 6.1 Create AvailabilityEngine service
    - Implement searchAvailableRooms method with date range overlap logic
    - Query rooms not booked during requested dates: (checkIn < requestedCheckOut) AND (checkOut > requestedCheckIn)
    - Filter by location and guest capacity
    - Integrate with PricingEngine to calculate prices for each available room
    - Return AvailableRoom array with all required fields
    - _Requirements: 1.1, 1.4_
  
  - [ ]* 6.2 Write property test for search results
    - **Property 1: Search Results Match Criteria**
    - **Validates: Requirements 1.1**
  
  - [ ]* 6.3 Write property test for search results completeness
    - **Property 4: Search Results Completeness**
    - **Validates: Requirements 1.4**
  
  - [x] 6.4 Implement isRoomAvailable method
    - Check if specific room is available for given date range
    - Use same overlap logic as searchAvailableRooms
    - _Requirements: 2.2_
  
  - [x] 6.5 Add Redis caching for room inventory
    - Cache room inventory data with 5-minute TTL
    - Invalidate cache when rooms are added, updated, or removed
    - _Requirements: 1.1_
  
  - [x] 6.6 Implement date validation utilities
    - Validate check-out date is after check-in date
    - Validate check-in date is not in the past
    - Return appropriate validation errors
    - _Requirements: 1.2, 1.3_
  
  - [ ]* 6.7 Write property test for date validation
    - **Property 2: Check-Out After Check-In Validation**
    - **Property 3: No Past Check-In Dates**
    - **Validates: Requirements 1.2, 1.3**

- [x] 7. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement Payment Gateway Adapter
  - [x] 8.1 Create PaymentGatewayAdapter for Razorpay integration
    - Implement initiatePayment method to create Razorpay order
    - Implement verifyPayment method to verify payment signature
    - Implement processRefund method for cancellation refunds
    - Store Razorpay credentials in environment variables
    - Add error handling and retry logic for API failures
    - _Requirements: 3.1, 3.2, 5.3_
  
  - [x] 8.2 Implement webhook handler for payment status updates
    - Create endpoint to receive Razorpay webhook callbacks
    - Verify webhook signature for security
    - Update booking and payment status based on webhook data
    - _Requirements: 3.1, 3.3, 3.4_
  
  - [ ]* 8.3 Write unit tests for PaymentGatewayAdapter
    - Test payment initiation with mock Razorpay responses
    - Test payment verification with valid and invalid signatures
    - Test refund processing
    - Test error handling and retry logic
    - _Requirements: 3.1, 3.2, 5.3_

- [x] 9. Implement Notification Service
  - [x] 9.1 Create NotificationService with email and SMS capabilities
    - Set up email service adapter (SendGrid or AWS SES)
    - Set up SMS service adapter (Twilio or AWS SNS)
    - Implement sendBookingConfirmation method (email + SMS)
    - Implement sendCancellationConfirmation method (email + SMS)
    - Implement sendCheckInReminder method (email)
    - Implement sendPaymentFailureNotification method (email)
    - Use template-based email generation
    - _Requirements: 3.3, 3.4, 5.4, 10.1, 10.2, 10.3, 10.4_
  
  - [x] 9.2 Implement async notification queue
    - Set up queue mechanism (e.g., Bull with Redis)
    - Process notifications asynchronously to avoid blocking main operations
    - Handle notification failures gracefully (log errors, don't fail main operation)
    - _Requirements: 10.1, 10.3, 10.4_
  
  - [x] 9.3 Implement check-in reminder scheduler
    - Set up background job scheduler (node-cron)
    - Create job to find bookings with check-in date = tomorrow
    - Send reminder emails 24 hours before check-in
    - _Requirements: 10.2_
  
  - [ ]* 9.4 Write property test for notification service
    - **Property 28: Booking Confirmation Notification**
    - **Validates: Requirements 10.1, 10.4**

- [x] 10. Implement Booking Manager
  - [x] 10.1 Create BookingManager service with createBooking method
    - Implement transaction-based booking creation with pessimistic locking
    - Generate unique booking reference using UUID v4
    - Verify room availability within transaction (SELECT FOR UPDATE)
    - Check for overlapping bookings
    - Calculate total amount using PricingEngine
    - Create booking record
    - Initiate payment through PaymentGatewayAdapter
    - Handle concurrent booking conflicts with retry logic (up to 3 attempts)
    - Return BookingResult with success/error status
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 9.1_
  
  - [ ]* 10.2 Write property test for concurrent booking prevention
    - **Property 6: Concurrent Booking Prevention**
    - **Validates: Requirements 2.2, 9.1**
  
  - [ ]* 10.3 Write property test for booking amount calculation
    - **Property 8: Booking Amount Matches Pricing Engine**
    - **Validates: Requirements 2.4**
  
  - [ ]* 10.4 Write property test for required booking fields
    - **Property 7: Required Booking Fields**
    - **Validates: Requirements 2.3**
  
  - [x] 10.5 Implement getBooking method
    - Retrieve booking by booking reference
    - Include room details, hotel name, and payment details
    - Return error for invalid booking references
    - _Requirements: 4.1, 4.2, 4.3_
  
  - [ ]* 10.6 Write property test for booking retrieval
    - **Property 13: Booking Retrieval Round Trip**
    - **Validates: Requirements 4.1, 4.2**
  
  - [ ]* 10.7 Write property test for invalid booking reference
    - **Property 14: Invalid Booking Reference Error**
    - **Validates: Requirements 4.3**
  
  - [x] 10.8 Implement cancelBooking method
    - Validate booking exists and is not already cancelled
    - Update booking status to 'cancelled'
    - Calculate refund amount based on cancellation policy (days before check-in)
    - Process refund through PaymentGatewayAdapter
    - Send cancellation notification through NotificationService
    - Return CancellationResult with refund details
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_
  
  - [ ]* 10.9 Write property test for cancellation room release
    - **Property 15: Cancellation Releases Room**
    - **Validates: Requirements 5.1**
  
  - [ ]* 10.10 Write property test for refund calculation
    - **Property 16: Refund Calculation Matches Policy**
    - **Validates: Requirements 5.2**
  
  - [x] 10.11 Implement payment completion handler
    - Update booking status to 'confirmed' when payment succeeds
    - Send booking confirmation notification
    - Handle payment failure: release room, update status, notify customer
    - _Requirements: 3.3, 3.4_
  
  - [ ]* 10.12 Write property test for payment confirmation
    - **Property 10: Successful Payment Confirmation**
    - **Validates: Requirements 3.3, 10.1**
  
  - [ ]* 10.13 Write property test for failed payment room release
    - **Property 11: Failed Payment Room Release**
    - **Validates: Requirements 3.4**

- [x] 11. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Implement Room Inventory Manager
  - [x] 12.1 Create RoomInventoryManager service
    - Implement addRoom method with data validation
    - Implement updateRoom method (preserve existing bookings)
    - Implement removeRoom method with future booking check
    - Implement getRoom and listRooms methods
    - Invalidate Redis cache on inventory changes
    - Log all changes to audit_log table
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  
  - [ ]* 12.2 Write property test for room updates preserving bookings
    - **Property 20: Room Updates Preserve Bookings**
    - **Validates: Requirements 6.2**
  
  - [ ]* 12.3 Write property test for room removal validation
    - **Property 21: Room Removal Validation**
    - **Validates: Requirements 6.3, 6.4**

- [x] 13. Implement Report Generator
  - [x] 13.1 Create ReportGenerator service
    - Implement generateBookingReport method with aggregation queries
    - Calculate total bookings, confirmed bookings, cancelled bookings
    - Calculate total revenue (sum of booking amounts)
    - Calculate occupancy rate: (booked room-nights / available room-nights) * 100
    - Calculate cancellation rate: (cancelled bookings / total bookings) * 100
    - Group bookings and revenue by room type
    - Apply filters for room type and booking status
    - Cache report results for past date ranges (1 hour TTL)
    - _Requirements: 8.1, 8.2, 8.3_
  
  - [ ]* 13.2 Write property test for report data accuracy
    - **Property 25: Report Data Accuracy**
    - **Validates: Requirements 8.1, 8.2**
  
  - [ ]* 13.3 Write property test for report filtering
    - **Property 26: Report Filtering**
    - **Validates: Requirements 8.3**
  
  - [x] 13.4 Implement exportReport method
    - Implement PDF export using pdfkit library
    - Implement CSV export using csv-writer library
    - Format report data appropriately for each format
    - _Requirements: 8.4_
  
  - [ ]* 13.5 Write unit tests for report export
    - Test PDF generation with sample report data
    - Test CSV generation with sample report data
    - Verify file format and content structure
    - _Requirements: 8.4_

- [x] 14. Implement API endpoints (controllers and routes)
  - [x] 14.1 Create customer-facing API endpoints
    - POST /api/rooms/search - Search available rooms
    - POST /api/bookings - Create new booking
    - GET /api/bookings/:reference - Get booking details
    - POST /api/bookings/:reference/cancel - Cancel booking
    - POST /api/payments/webhook - Handle payment webhook callbacks
    - Add request validation middleware for all endpoints
    - Add error handling middleware
    - _Requirements: 1.1, 2.1, 4.1, 5.1, 3.1_
  
  - [x] 14.2 Create staff-facing API endpoints
    - POST /api/admin/rooms - Add new room
    - PUT /api/admin/rooms/:id - Update room
    - DELETE /api/admin/rooms/:id - Remove room
    - GET /api/admin/rooms - List rooms
    - POST /api/admin/pricing-rules - Add pricing rule
    - PUT /api/admin/pricing-rules/:id - Update pricing rule
    - DELETE /api/admin/pricing-rules/:id - Delete pricing rule
    - POST /api/admin/reports - Generate booking report
    - POST /api/admin/reports/export - Export report
    - Add authentication middleware for admin endpoints
    - _Requirements: 6.1, 6.2, 6.3, 7.1, 8.1, 8.4_
  
  - [ ]* 14.3 Write integration tests for customer API endpoints
    - Test complete booking flow: search → book → pay → confirm
    - Test booking retrieval and cancellation
    - Test validation errors and edge cases
    - _Requirements: 1.1, 2.1, 4.1, 5.1_
  
  - [ ]* 14.4 Write integration tests for staff API endpoints
    - Test room inventory management flow
    - Test pricing rule management
    - Test report generation and export
    - _Requirements: 6.1, 7.1, 8.1_

- [x] 15. Implement error handling and validation
  - [x] 15.1 Create centralized error handling middleware
    - Define error response format with code, message, details, timestamp, requestId
    - Handle validation errors (HTTP 400)
    - Handle business logic errors (HTTP 409)
    - Handle payment errors (HTTP 402)
    - Handle system errors (HTTP 500)
    - Log all errors with full context
    - _Requirements: All requirements (cross-cutting concern)_
  
  - [x] 15.2 Create validation utilities
    - Validate email format
    - Validate phone number format (Indian phone numbers)
    - Validate date ranges
    - Validate required fields
    - Validate guest count against room capacity
    - _Requirements: 1.2, 1.3, 2.3_
  
  - [x] 15.3 Implement circuit breaker for payment gateway
    - Add circuit breaker pattern for Razorpay API calls
    - Configure failure threshold and timeout
    - Implement fallback behavior
    - _Requirements: 3.1_

- [x] 16. Implement logging and monitoring
  - [x] 16.1 Set up structured logging
    - Configure Winston or Pino for structured logging
    - Log all API requests with request ID, method, path, duration
    - Log all errors with stack traces and context
    - Log all payment transactions for audit
    - Log all booking operations (create, cancel)
    - _Requirements: All requirements (cross-cutting concern)_
  
  - [x] 16.2 Add monitoring and alerting setup
    - Set up health check endpoint (/health)
    - Add metrics collection for error rates, response times, booking success rate
    - Configure alerts for high error rates, payment failures, database issues
    - _Requirements: All requirements (cross-cutting concern)_

- [x] 17. Final integration and wiring
  - [x] 17.1 Wire all components together in main application
    - Initialize database connection pool
    - Initialize Redis client
    - Initialize all repositories, services, and controllers
    - Set up Express app with all routes and middleware
    - Configure CORS and security headers
    - Set up graceful shutdown handlers
    - _Requirements: All requirements_
  
  - [x] 17.2 Create application configuration management
    - Load configuration from environment variables
    - Validate required configuration on startup
    - Provide sensible defaults for optional configuration
    - _Requirements: All requirements_
  
  - [ ]* 17.3 Write end-to-end integration tests
    - Test complete customer journey: search → book → pay → view → cancel
    - Test concurrent booking scenarios
    - Test staff operations: add room → set pricing → generate report
    - Test error scenarios and edge cases
    - _Requirements: All requirements_

- [x] 18. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Integration tests validate end-to-end workflows
- The implementation uses TypeScript with Node.js, Express.js, PostgreSQL, and Redis as specified in the design
- All 28 correctness properties from the design document are covered by property test tasks
- Checkpoints ensure incremental validation at key milestones
