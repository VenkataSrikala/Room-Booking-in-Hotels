# Database Migration Guide

## Overview

This guide provides detailed instructions for setting up and managing the database schema for the hotel room booking system.

## Prerequisites

- PostgreSQL 12 or higher installed
- Node.js 16 or higher
- Database credentials configured in `.env` file

## Quick Start

1. **Create the database** (if it doesn't exist):
   ```bash
   createdb hotel_booking
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and update the database credentials:
   ```bash
   cp .env.example .env
   ```

3. **Run migrations**:
   ```bash
   npm run migrate
   ```

## Migration Files

### 001_create_rooms_table.sql

Creates the `rooms` table to store hotel room inventory.

**Key Features:**
- UUID primary key with automatic generation
- Unique constraint on `room_number` + `location` combination
- Check constraints for positive capacity and base_price
- Indexes on `room_type`, `location`, and `capacity` for efficient searches

**Columns:**
- `room_id`: UUID primary key
- `room_number`: Room identifier (e.g., "101", "202")
- `room_type`: Type of room (e.g., "Standard", "Deluxe", "Suite")
- `capacity`: Maximum guest count (must be > 0)
- `floor`: Floor number
- `amenities`: Array of amenity strings
- `base_price`: Base price per night (must be > 0)
- `location`: City/location of the hotel
- `hotel_name`: Name of the hotel
- `created_at`, `updated_at`: Timestamps

### 002_create_bookings_table.sql

Creates the `bookings` table to store customer reservations.

**Key Features:**
- Foreign key to `rooms` table with RESTRICT on delete
- Check constraint ensuring `check_out_date > check_in_date`
- Enum constraints for `payment_status` and `booking_status`
- Multiple indexes for efficient queries on dates, status, and customer info

**Columns:**
- `booking_id`: UUID primary key
- `booking_reference`: Unique human-readable reference (e.g., "BK123456")
- `room_id`: Foreign key to rooms table
- `check_in_date`, `check_out_date`: Booking date range
- `customer_name`, `customer_email`, `customer_phone`: Customer details
- `guest_count`: Number of guests (must be > 0)
- `total_amount`: Total booking amount (must be >= 0)
- `payment_status`: One of: pending, completed, failed, refunded
- `booking_status`: One of: confirmed, cancelled
- `created_at`, `updated_at`: Timestamps

**Important Indexes:**
- `idx_bookings_room_dates`: Critical for availability checks
- `idx_bookings_reference`: Fast booking lookups
- `idx_bookings_customer_email`: Customer booking history

### 003_create_payment_details_table.sql

Creates the `payment_details` table to store payment transactions.

**Key Features:**
- Foreign key to `bookings` table with CASCADE on delete
- Unique constraint on `payment_id` from payment gateway
- Indexes on booking_id, payment_id, and transaction_id

**Columns:**
- `payment_detail_id`: UUID primary key
- `booking_id`: Foreign key to bookings table
- `payment_id`: Payment ID from Razorpay
- `transaction_id`: Transaction ID from payment gateway
- `payment_method`: Method used (UPI, credit card, etc.)
- `amount`: Payment amount (must be >= 0)
- `status`: Payment status
- `paid_at`: Timestamp of successful payment
- `created_at`: Record creation timestamp

### 004_create_pricing_rules_table.sql

Creates the `pricing_rules` table for dynamic pricing.

**Key Features:**
- Check constraint ensuring `end_date >= start_date`
- Enum constraint for `adjustment_type` (percentage or fixed)
- Priority field for rule precedence
- Composite index on `room_type`, `start_date`, `end_date`

**Columns:**
- `rule_id`: UUID primary key
- `room_type`: Type of room this rule applies to
- `start_date`, `end_date`: Date range for the rule
- `adjustment_type`: Either "percentage" or "fixed"
- `adjustment_value`: Adjustment amount (must be > 0)
- `priority`: Rule priority (higher values take precedence)
- `description`: Human-readable description
- `created_at`, `updated_at`: Timestamps

### 005_create_audit_log_table.sql

Creates the `audit_log` table for tracking all system changes.

**Key Features:**
- JSONB column for flexible change tracking
- GIN index on JSONB column for efficient JSON queries
- Indexes on entity type, entity ID, and timestamp

**Columns:**
- `log_id`: UUID primary key
- `entity_type`: Type of entity (room, booking, etc.)
- `entity_id`: ID of the changed entity
- `action`: Action performed (create, update, delete)
- `user_type`: Type of user (customer, staff, system)
- `user_id`: ID of the user who made the change
- `changes`: JSONB object with change details
- `created_at`: Timestamp of the action

## Database Schema Diagram

```
┌─────────────┐
│   rooms     │
│─────────────│
│ room_id (PK)│
│ room_number │
│ room_type   │
│ capacity    │
│ ...         │
└──────┬──────┘
       │
       │ 1:N
       │
┌──────▼──────────┐      ┌──────────────────┐
│   bookings      │ 1:1  │ payment_details  │
│─────────────────│◄─────┤──────────────────│
│ booking_id (PK) │      │ payment_detail_id│
│ booking_ref (UK)│      │ booking_id (FK)  │
│ room_id (FK)    │      │ payment_id (UK)  │
│ check_in_date   │      │ transaction_id   │
│ check_out_date  │      │ ...              │
│ ...             │      └──────────────────┘
└─────────────────┘

┌─────────────────┐      ┌──────────────┐
│ pricing_rules   │      │  audit_log   │
│─────────────────│      │──────────────│
│ rule_id (PK)    │      │ log_id (PK)  │
│ room_type       │      │ entity_type  │
│ start_date      │      │ entity_id    │
│ end_date        │      │ action       │
│ ...             │      │ changes      │
└─────────────────┘      └──────────────┘
```

## Running Migrations

### Method 1: Using npm script (Recommended)

```bash
npm run migrate
```

This executes the TypeScript migration runner which:
- Tests database connectivity
- Runs all migrations in order
- Provides detailed progress output
- Handles errors gracefully

### Method 2: Using psql directly

```bash
psql -U postgres -d hotel_booking -f src/migrations/001_create_rooms_table.sql
psql -U postgres -d hotel_booking -f src/migrations/002_create_bookings_table.sql
psql -U postgres -d hotel_booking -f src/migrations/003_create_payment_details_table.sql
psql -U postgres -d hotel_booking -f src/migrations/004_create_pricing_rules_table.sql
psql -U postgres -d hotel_booking -f src/migrations/005_create_audit_log_table.sql
```

### Method 3: Using a single command

```bash
cat src/migrations/*.sql | psql -U postgres -d hotel_booking
```

## Rolling Back Migrations

**WARNING:** This will delete all data in the database!

```bash
npm run migrate:rollback
```

Or manually:

```bash
psql -U postgres -d hotel_booking -f src/migrations/rollback-migrations.sql
```

## Verifying Migrations

After running migrations, verify the schema:

```bash
psql -U postgres -d hotel_booking -c "\dt"
```

Expected output:
```
              List of relations
 Schema |      Name       | Type  |  Owner   
--------+-----------------+-------+----------
 public | audit_log       | table | postgres
 public | bookings        | table | postgres
 public | payment_details | table | postgres
 public | pricing_rules   | table | postgres
 public | rooms           | table | postgres
```

Check indexes:

```bash
psql -U postgres -d hotel_booking -c "\di"
```

## Troubleshooting

### Error: Database does not exist

```bash
createdb -U postgres hotel_booking
```

### Error: Permission denied

Ensure your database user has CREATE privileges:

```sql
GRANT CREATE ON DATABASE hotel_booking TO your_user;
```

### Error: Table already exists

The migrations use `IF NOT EXISTS` clauses, so they're idempotent. If you need to recreate tables, run the rollback script first.

### Error: Connection refused

Check that PostgreSQL is running:

```bash
pg_isready
```

Verify connection settings in `.env` file.

## Best Practices

1. **Always backup before migrations** in production:
   ```bash
   pg_dump -U postgres hotel_booking > backup_$(date +%Y%m%d_%H%M%S).sql
   ```

2. **Test migrations** in a development environment first

3. **Run migrations during maintenance windows** in production

4. **Monitor migration execution** for any errors or warnings

5. **Keep migration files immutable** - never modify existing migration files

6. **Document schema changes** in this guide when adding new migrations

## Adding New Migrations

When adding new migrations:

1. Create a new file with the next sequential number: `006_description.sql`
2. Add the filename to `migrationFiles` array in `run-migrations.ts`
3. Update this guide with the new migration details
4. Test the migration in development
5. Update the rollback script if necessary

## Production Deployment

For production deployments:

1. Review all migration files
2. Create a database backup
3. Run migrations during a maintenance window
4. Verify schema after migration
5. Test critical application functionality
6. Monitor application logs for any issues

## Support

For issues or questions about migrations, refer to:
- Design document: `.kiro/specs/hotel-room-booking/design.md`
- Requirements document: `.kiro/specs/hotel-room-booking/requirements.md`
- PostgreSQL documentation: https://www.postgresql.org/docs/
