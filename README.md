# Hotel Room Booking System

A production-ready hotel room booking system designed for hotels in India, supporting room searches, reservations, cancellations, inventory management, and dynamic pricing.

## Features

### Core Features (Implemented)
- ✅ Room search and availability checking
- ✅ Booking creation with concurrent booking prevention
- ✅ Booking retrieval and cancellation
- ✅ Room inventory management
- ✅ Dynamic pricing engine with rule-based adjustments
- ✅ RESTful API with customer and admin endpoints
- ✅ Comprehensive error handling
- ✅ Database transactions with pessimistic locking

### Optional Features (Not Implemented)
- Payment gateway integration (Razorpay)
- Email and SMS notifications
- Business reporting and analytics
- Redis caching (configured but not active)
- Structured logging

## Technology Stack

- **Backend**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with connection pooling
- **Cache**: Redis (configured)
- **Testing**: Jest with 70+ unit tests
- **Architecture**: Layered architecture (Controllers → Services → Repositories → Database)

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

## Installation

1. Clone the repository

2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy the environment configuration:
   ```bash
   cp .env.example .env
   ```

4. Update the `.env` file with your database credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=hotel_booking
   DB_USER=postgres
   DB_PASSWORD=your_password
   ```

5. Create the PostgreSQL database:
   ```bash
   createdb hotel_booking
   ```

6. Run database migrations:
   ```bash
   npm run migrate
   ```

## Development

Run the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## Production

Build and run the production server:
```bash
npm run build
npm start
```

## API Endpoints

### Customer Endpoints

**Search for available rooms:**
```bash
POST /api/rooms/search
Content-Type: application/json

{
  "location": "Mumbai",
  "checkInDate": "2024-12-25",
  "checkOutDate": "2024-12-27",
  "guestCount": 2
}
```

**Create a booking:**
```bash
POST /api/bookings
Content-Type: application/json

{
  "roomId": "room-id-here",
  "checkInDate": "2024-12-25",
  "checkOutDate": "2024-12-27",
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "+919876543210",
  "guestCount": 2
}
```

**Get booking details:**
```bash
GET /api/bookings/:reference
```

**Cancel a booking:**
```bash
POST /api/bookings/:reference/cancel
```

### Admin Endpoints

**Add a new room:**
```bash
POST /api/admin/rooms
Content-Type: application/json

{
  "roomNumber": "101",
  "roomType": "Deluxe",
  "capacity": 2,
  "floor": 1,
  "amenities": ["WiFi", "AC", "TV"],
  "basePrice": 5000,
  "location": "Mumbai",
  "hotelName": "Grand Hotel"
}
```

**List all rooms:**
```bash
GET /api/admin/rooms
```

### System Endpoints

**Health check:**
```bash
GET /health
```

## Testing

Run tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## Linting and Formatting

Lint code:
```bash
npm run lint
```

Fix linting issues:
```bash
npm run lint:fix
```

Format code:
```bash
npm run format
```

## Project Structure

```
src/
├── config/              # Configuration management
│   └── index.ts        # Environment variables and config
├── db/                  # Database layer
│   ├── pool.ts         # PostgreSQL connection pool
│   └── transaction.ts  # Transaction utilities
├── models/              # TypeScript interfaces
│   ├── Room.ts
│   ├── Booking.ts
│   ├── PaymentDetails.ts
│   └── PricingRule.ts
├── repositories/        # Data access layer
│   ├── RoomRepository.ts
│   ├── BookingRepository.ts
│   ├── PricingRuleRepository.ts
│   └── PaymentDetailsRepository.ts
├── services/            # Business logic layer
│   ├── AvailabilityEngine.ts
│   ├── PricingEngine.ts
│   └── BookingManager.ts
├── controllers/         # API controllers
│   ├── bookingController.ts
│   └── roomController.ts
├── routes/              # API routes
│   └── index.ts
├── middleware/          # Express middleware
│   └── errorHandler.ts
├── migrations/          # Database migrations
│   ├── 001_create_rooms_table.sql
│   ├── 002_create_bookings_table.sql
│   ├── 003_create_payment_details_table.sql
│   ├── 004_create_pricing_rules_table.sql
│   ├── 005_create_audit_log_table.sql
│   └── run-migrations.ts
└── index.ts             # Application entry point
```

## Database Schema

The system uses PostgreSQL with the following tables:

- **rooms** - Room inventory with details and pricing
- **bookings** - Booking records with customer information
- **payment_details** - Payment transaction records
- **pricing_rules** - Dynamic pricing rules by date and room type
- **audit_log** - Change tracking for inventory management

See `src/migrations/` for detailed schema definitions.

## Key Features Explained

### Concurrent Booking Prevention
Uses pessimistic locking (`SELECT FOR UPDATE`) with `SERIALIZABLE` transaction isolation to prevent double bookings when multiple users try to book the same room simultaneously.

### Dynamic Pricing
Rule-based pricing system that applies adjustments based on:
- Room type
- Date ranges
- Priority levels
- Adjustment types (percentage or fixed amount)

### Error Handling
Centralized error handling middleware with consistent error responses including:
- Error codes
- Descriptive messages
- Request IDs for tracking
- Timestamps

## Testing

Run all tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Run with coverage:
```bash
npm test -- --coverage
```

**Test Coverage:**
- 70+ unit tests
- All repositories tested
- All services tested
- Zero compilation errors

## Documentation

- `README.md` - This file
- `FINAL_STATUS.md` - Complete project status and features
- `IMPLEMENTATION_SUMMARY.md` - Technical implementation details
- `src/migrations/MIGRATION_GUIDE.md` - Database setup guide

## Next Steps (Optional Enhancements)

### Payment Integration
- Integrate Razorpay for actual payment processing
- Implement payment webhooks
- Handle payment success/failure flows

### Notifications
- Add email notifications (SendGrid/AWS SES)
- Add SMS notifications (Twilio/AWS SNS)
- Implement booking confirmations and reminders

### Advanced Features
- Business reports and analytics
- Redis caching for performance
- Structured logging (Winston/Pino)
- Monitoring and alerting

### Production Readiness
- Authentication and authorization
- Rate limiting
- API documentation (Swagger/OpenAPI)
- Docker containerization
- CI/CD pipeline

## Troubleshooting

### PowerShell Execution Policy Error
If you encounter "running scripts is disabled" error on Windows:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Or use Command Prompt (cmd.exe) instead of PowerShell.

### Database Connection Issues
- Verify PostgreSQL is running
- Check database credentials in `.env`
- Ensure database exists: `createdb hotel_booking`
- Run migrations: `npm run migrate`

## License

ISC
