# Hotel Booking System - Testing Guide

## System Status
✅ Server running on http://localhost:3000
✅ Database connected
✅ Frontend UI active
✅ All APIs functional

## Quick Test Flow

### 1. Access the Application
Open your browser and go to: **http://localhost:3000**

### 2. Test Customer Interface (Search & Book)

#### Search for Rooms:
- Location: Mumbai
- Check-in: Any future date (e.g., 2026-03-10)
- Check-out: A few days later (e.g., 2026-03-12)
- Guests: 2

Click "Search Rooms" - You should see:
- Room 101 (Deluxe)
- Capacity: 2 guests
- Amenities: WiFi, AC, TV
- Price: ₹10,000 for 2 nights

#### Make a Booking:
1. Click "Book Now" on any room
2. Fill in customer details:
   - Name: Test Customer
   - Email: test@example.com
   - Phone: 9876543210
3. Click "Confirm Booking"
4. You should see a confirmation with a booking reference (e.g., BK-ABC123)

### 3. Test Admin Interface

Click "Admin Panel" in the navigation.

#### Add a New Room:
- Room Number: 102
- Room Type: Suite
- Hotel Name: Grand Hotel
- Location: Mumbai
- Capacity: 4
- Floor: 1
- Base Price: 8000
- Amenities: WiFi, AC, TV, Mini Bar (comma-separated)

Click "Add Room" - You should see success message.

#### View All Rooms:
The rooms list will automatically refresh showing:
- Room 101 (Deluxe) - ₹5,000
- Room 102 (Suite) - ₹8,000

### 4. Test Search with New Room

Go back to "Customer" tab and search again:
- Location: Mumbai
- Check-in: 2026-03-15
- Check-out: 2026-03-17
- Guests: 4

You should now see Room 102 (Suite) in the results since it has capacity for 4 guests.

## API Endpoints (for manual testing)

### Customer APIs:
```bash
# Search Rooms
POST http://localhost:3000/api/rooms/search
Body: {
  "location": "Mumbai",
  "checkInDate": "2026-03-10",
  "checkOutDate": "2026-03-12",
  "guestCount": 2
}

# Create Booking
POST http://localhost:3000/api/bookings
Body: {
  "roomId": "room-id-from-search",
  "checkInDate": "2026-03-10",
  "checkOutDate": "2026-03-12",
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "9876543210",
  "guestCount": 2
}

# Get Booking
GET http://localhost:3000/api/bookings/{bookingReference}

# Cancel Booking
POST http://localhost:3000/api/bookings/{bookingReference}/cancel
```

### Admin APIs:
```bash
# Add Room
POST http://localhost:3000/api/admin/rooms
Body: {
  "roomNumber": "103",
  "roomType": "Standard",
  "capacity": 2,
  "floor": 2,
  "amenities": ["WiFi", "AC"],
  "basePrice": 3000,
  "location": "Mumbai",
  "hotelName": "Grand Hotel"
}

# List All Rooms
GET http://localhost:3000/api/admin/rooms
```

## Features Implemented

✅ Room search by location, dates, and guest count
✅ Real-time availability checking
✅ Dynamic pricing calculation
✅ Booking creation with unique reference numbers
✅ Booking retrieval and cancellation
✅ Admin room management
✅ Database transactions with pessimistic locking
✅ Error handling and validation
✅ Modern responsive UI with purple gradient theme

## Database Tables

- **rooms**: Room inventory with details and pricing
- **bookings**: Customer bookings with status tracking
- **payment_details**: Payment information (integrated with booking flow)
- **pricing_rules**: Dynamic pricing rules (can be added via API)
- **audit_log**: System audit trail

## Next Steps (Optional Enhancements)

1. Add more hotels and locations
2. Implement payment gateway integration (Razorpay configured in .env)
3. Add email notifications (SendGrid configured in .env)
4. Add SMS notifications (Twilio configured in .env)
5. Implement pricing rules for peak seasons
6. Add user authentication and authorization
7. Add booking history for customers
8. Add analytics dashboard for admins

## Troubleshooting

If you encounter any issues:

1. Check server is running: `http://localhost:3000/health`
2. Check server logs in the terminal
3. Verify database connection in .env file
4. Clear browser cache and refresh

## Current Test Data

- 1 room already in database:
  - Room 101, Deluxe, Mumbai, ₹5,000/night
  - Capacity: 2 guests
  - Amenities: WiFi, AC, TV

Enjoy testing your hotel booking system! 🏨
