# Database Migrations

This directory contains SQL migration files for the hotel room booking system database schema.

## Migration Files

The migrations are numbered sequentially and should be executed in order:

1. **001_create_rooms_table.sql** - Creates the rooms table with indexes
   - Stores hotel room inventory
   - Includes constraints for capacity and base price validation
   - Unique constraint on room_number + location combination

2. **002_create_bookings_table.sql** - Creates the bookings table with indexes
   - Stores customer bookings
   - Foreign key relationship to rooms table
   - Includes date validation (check_out_date > check_in_date)
   - Status constraints for payment_status and booking_status

3. **003_create_payment_details_table.sql** - Creates the payment_details table with indexes
   - Stores payment transaction details
   - Foreign key relationship to bookings table (CASCADE on delete)
   - Unique constraint on payment_id

4. **004_create_pricing_rules_table.sql** - Creates the pricing_rules table with indexes
   - Stores dynamic pricing rules
   - Includes date range validation
   - Priority-based rule application

5. **005_create_audit_log_table.sql** - Creates the audit_log table with indexes
   - Stores audit trail for all entity changes
   - Uses JSONB for flexible change tracking
   - GIN index for efficient JSON queries

## Running Migrations

### Using psql command line:

```bash
# Run all migrations in order
psql -U your_username -d your_database -f src/migrations/001_create_rooms_table.sql
psql -U your_username -d your_database -f src/migrations/002_create_bookings_table.sql
psql -U your_username -d your_database -f src/migrations/003_create_payment_details_table.sql
psql -U your_username -d your_database -f src/migrations/004_create_pricing_rules_table.sql
psql -U your_username -d your_database -f src/migrations/005_create_audit_log_table.sql
```

### Using the migration runner script:

```bash
npm run migrate
```

### Using Node.js pg client:

```typescript
import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

const pool = new Pool({
  // your database configuration
});

async function runMigrations() {
  const migrationFiles = [
    '001_create_rooms_table.sql',
    '002_create_bookings_table.sql',
    '003_create_payment_details_table.sql',
    '004_create_pricing_rules_table.sql',
    '005_create_audit_log_table.sql'
  ];

  for (const file of migrationFiles) {
    const sql = fs.readFileSync(
      path.join(__dirname, file),
      'utf-8'
    );
    await pool.query(sql);
    console.log(`✓ Executed ${file}`);
  }
}
```

## Database Schema Overview

### Entity Relationships

- **rooms** (1) → (many) **bookings**
- **bookings** (1) → (1) **payment_details**
- **pricing_rules** applies to room types (no direct FK)
- **audit_log** tracks changes to all entities (no direct FK)

### Key Indexes

- Room searches: `idx_rooms_type_location`, `idx_rooms_capacity`
- Booking availability checks: `idx_bookings_room_dates`, `idx_bookings_dates`
- Booking lookups: `idx_bookings_reference`, `idx_bookings_customer_email`
- Pricing rule queries: `idx_pricing_rules_room_type_dates`
- Audit queries: `idx_audit_log_entity`, `idx_audit_log_created`

### Constraints

- **Date validation**: check_out_date must be after check_in_date
- **Status validation**: Enum constraints on payment_status and booking_status
- **Positive values**: Capacity, prices, and amounts must be positive
- **Unique constraints**: room_number+location, booking_reference, payment_id
- **Foreign keys**: Proper referential integrity with CASCADE/RESTRICT policies

## Notes

- All tables use UUID primary keys with `gen_random_uuid()` for better distribution
- Timestamps are automatically set using `DEFAULT CURRENT_TIMESTAMP`
- The schema supports PostgreSQL-specific features (arrays, JSONB, GIN indexes)
- All migrations are idempotent using `IF NOT EXISTS` clauses
