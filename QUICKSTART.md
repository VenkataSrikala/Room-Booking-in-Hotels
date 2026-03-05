# Quick Start Guide

Get the Hotel Room Booking System running in 5 minutes!

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js v18+ installed (`node --version`)
- ✅ PostgreSQL v14+ installed and running
- ✅ npm or yarn installed

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Setup Database

Create the database:
```bash
createdb hotel_booking
```

Or using psql:
```bash
psql -U postgres
CREATE DATABASE hotel_booking;
\q
```

## Step 3: Configure Environment

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` with your database credentials:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hotel_booking
DB_USER=postgres
DB_PASSWORD=your_password
```

## Step 4: Run Migrations

```bash
npm run migrate
```

You should see:
```
✓ Migration 001_create_rooms_table.sql completed
✓ Migration 002_create_bookings_table.sql completed
✓ Migration 003_create_payment_details_table.sql completed
✓ Migration 004_create_pricing_rules_table.sql completed
✓ Migration 005_create_audit_log_table.sql completed
All migrations completed successfully!
```

## Step 5: Start the Server

Development mode:
```bash
npm run dev
```

You should see:
```
Hotel Booking System API running on port 3000
Environment: development
Database: Connected
```

## Step 6: Test the API

Open a new terminal and test the health endpoint:
```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2024-03-04T10:30:00.000Z"
}
```

## Step 7: Add Sample Data

Add a room:
```bash
curl -X POST http://localhost:3000/api/admin/rooms \
  -H "Content-Type: application/json" \
  -d '{
    "roomNumber": "101",
    "roomType": "Deluxe",
    "capacity": 2,
    "floor": 1,
    "amenities": ["WiFi", "AC", "TV"],
    "basePrice": 5000,
    "location": "Mumbai",
    "hotelName": "Grand Hotel"
  }'
```

## Step 8: Search for Rooms

```bash
curl -X POST http://localhost:3000/api/rooms/search \
  -H "Content-Type: application/json" \
  -d '{
    "location": "Mumbai",
    "checkInDate": "2024-12-25",
    "checkOutDate": "2024-12-27",
    "guestCount": 2
  }'
```

## 🎉 You're Ready!

The system is now running and ready for development. Check out:
- `README.md` for complete documentation
- `FINAL_STATUS.md` for feature details
- `src/migrations/MIGRATION_GUIDE.md` for database info

## Troubleshooting

### Windows PowerShell Issues

If you get "running scripts is disabled" error:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Or use Command Prompt (cmd.exe) instead.

### Database Connection Failed

1. Check PostgreSQL is running:
   ```bash
   pg_isready
   ```

2. Verify credentials in `.env`

3. Test connection:
   ```bash
   psql -U postgres -d hotel_booking -c "SELECT 1;"
   ```

### Port Already in Use

Change the port in `.env`:
```env
PORT=3001
```

## Next Steps

- Run tests: `npm test`
- Read API documentation in `README.md`
- Explore the codebase in `src/`
- Add more rooms and test bookings
