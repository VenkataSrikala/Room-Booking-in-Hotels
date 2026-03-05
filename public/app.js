// API Base URL
const API_URL = 'http://localhost:3000';

// Show/Hide sections
function showSection(section) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    
    if (section === 'customer') {
        document.getElementById('customer-section').classList.add('active');
        document.querySelectorAll('.nav-link')[0].classList.add('active');
    } else {
        document.getElementById('admin-section').classList.add('active');
        document.querySelectorAll('.nav-link')[1].classList.add('active');
        loadAllRooms();
    }
}

// Set minimum dates for date inputs
function setMinDates() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('checkInDate').min = today;
    document.getElementById('checkOutDate').min = today;
    
    document.getElementById('checkInDate').addEventListener('change', function() {
        document.getElementById('checkOutDate').min = this.value;
    });
}

// Search Rooms
document.getElementById('search-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const searchData = {
        location: document.getElementById('location').value,
        checkInDate: document.getElementById('checkInDate').value,
        checkOutDate: document.getElementById('checkOutDate').value,
        guestCount: parseInt(document.getElementById('guestCount').value)
    };
    
    try {
        showLoading('search-results');
        const response = await fetch(`${API_URL}/api/rooms/search`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(searchData)
        });
        
        const data = await response.json();
        displaySearchResults(data.rooms || [], searchData);
    } catch (error) {
        showError('search-results', 'Failed to search rooms. Please try again.');
        console.error('Search error:', error);
    }
});

// Display Search Results
function displaySearchResults(rooms, searchData) {
    const container = document.getElementById('search-results');
    
    if (!rooms || rooms.length === 0) {
        container.innerHTML = `
            <div class="card">
                <p>No rooms available for the selected dates and location. Please try different search criteria.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = rooms.map(room => `
        <div class="room-card">
            <h4>${room.roomType} Room</h4>
            <p class="hotel-name">🏨 ${room.hotelName}</p>
            <div class="room-details">
                <div class="room-detail">📍 ${room.location}</div>
                <div class="room-detail">🚪 Room ${room.roomNumber}</div>
                <div class="room-detail">👥 Capacity: ${room.capacity} guests</div>
                <div class="room-detail">🏢 Floor ${room.floor}</div>
            </div>
            <div class="amenities">
                ${room.amenities.map(a => `<span class="amenity-tag">${a}</span>`).join('')}
            </div>
            <div class="price">₹${parseFloat(room.totalPrice).toLocaleString()}</div>
            <p style="font-size: 0.85rem; color: #666; margin-bottom: 1rem;">
                ${calculateNights(searchData.checkInDate, searchData.checkOutDate)} nights
            </p>
            <button onclick="startBooking('${room.roomId}', '${searchData.checkInDate}', '${searchData.checkOutDate}', ${searchData.guestCount})" 
                    class="btn btn-success" style="width: 100%;">
                Book Now
            </button>
        </div>
    `).join('');
}

// Calculate nights
function calculateNights(checkIn, checkOut) {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const nights = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    return nights;
}

// Start Booking
function startBooking(roomId, checkInDate, checkOutDate, guestCount) {
    document.getElementById('booking-roomId').value = roomId;
    document.getElementById('booking-form-container').style.display = 'block';
    document.getElementById('booking-form-container').scrollIntoView({ behavior: 'smooth' });
    
    // Store booking details
    window.currentBooking = { roomId, checkInDate, checkOutDate, guestCount };
}

// Cancel Booking
function cancelBooking() {
    document.getElementById('booking-form-container').style.display = 'none';
    document.getElementById('booking-form').reset();
}

// Submit Booking
document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const bookingData = {
        roomId: window.currentBooking.roomId,
        checkInDate: window.currentBooking.checkInDate,
        checkOutDate: window.currentBooking.checkOutDate,
        guestCount: window.currentBooking.guestCount,
        customerName: document.getElementById('customerName').value,
        customerEmail: document.getElementById('customerEmail').value,
        customerPhone: document.getElementById('customerPhone').value
    };
    
    try {
        const response = await fetch(`${API_URL}/api/bookings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bookingData)
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            showBookingConfirmation(result.booking);
            document.getElementById('booking-form-container').style.display = 'none';
            document.getElementById('booking-form').reset();
        } else {
            alert(result.error?.message || 'Booking failed. Please try again.');
        }
    } catch (error) {
        alert('Failed to create booking. Please try again.');
        console.error('Booking error:', error);
    }
});

// Show Booking Confirmation
function showBookingConfirmation(booking) {
    const container = document.getElementById('booking-confirmation');
    const details = document.getElementById('confirmation-details');
    
    details.innerHTML = `
        <p><strong>Booking Reference:</strong> ${booking.bookingReference}</p>
        <p><strong>Customer:</strong> ${booking.customerName}</p>
        <p><strong>Email:</strong> ${booking.customerEmail}</p>
        <p><strong>Check-in:</strong> ${new Date(booking.checkInDate).toLocaleDateString()}</p>
        <p><strong>Check-out:</strong> ${new Date(booking.checkOutDate).toLocaleDateString()}</p>
        <p><strong>Total Amount:</strong> ₹${booking.totalAmount.toLocaleString()}</p>
        <p><strong>Status:</strong> ${booking.status}</p>
        <p style="margin-top: 1rem; color: #666;">
            A confirmation email has been sent to ${booking.customerEmail}
        </p>
    `;
    
    container.style.display = 'block';
    container.scrollIntoView({ behavior: 'smooth' });
    
    // Hide after 10 seconds
    setTimeout(() => {
        container.style.display = 'none';
    }, 10000);
}

// Admin: Add Room
document.getElementById('add-room-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const amenities = document.getElementById('admin-amenities').value
        .split(',')
        .map(a => a.trim())
        .filter(a => a);
    
    const roomData = {
        roomNumber: document.getElementById('admin-roomNumber').value,
        roomType: document.getElementById('admin-roomType').value,
        capacity: parseInt(document.getElementById('admin-capacity').value),
        floor: parseInt(document.getElementById('admin-floor').value),
        amenities: amenities,
        basePrice: parseFloat(document.getElementById('admin-basePrice').value),
        location: document.getElementById('admin-location').value,
        hotelName: document.getElementById('admin-hotelName').value
    };
    
    try {
        const response = await fetch(`${API_URL}/api/admin/rooms`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(roomData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert('Room added successfully!');
            document.getElementById('add-room-form').reset();
            loadAllRooms();
        } else {
            alert(result.error?.message || 'Failed to add room');
        }
    } catch (error) {
        alert('Failed to add room. Please try again.');
        console.error('Add room error:', error);
    }
});

// Load All Rooms
async function loadAllRooms() {
    try {
        showLoading('admin-rooms-list');
        const response = await fetch(`${API_URL}/api/admin/rooms`);
        const data = await response.json();
        displayAdminRooms(data.rooms || []);
    } catch (error) {
        showError('admin-rooms-list', 'Failed to load rooms');
        console.error('Load rooms error:', error);
    }
}

// Display Admin Rooms
function displayAdminRooms(rooms) {
    const container = document.getElementById('admin-rooms-list');
    
    if (!rooms || rooms.length === 0) {
        container.innerHTML = '<p>No rooms found. Add your first room above!</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Room #</th>
                    <th>Type</th>
                    <th>Hotel</th>
                    <th>Location</th>
                    <th>Capacity</th>
                    <th>Floor</th>
                    <th>Base Price</th>
                    <th>Amenities</th>
                </tr>
            </thead>
            <tbody>
                ${rooms.map(room => `
                    <tr>
                        <td>${room.roomNumber}</td>
                        <td>${room.roomType}</td>
                        <td>${room.hotelName}</td>
                        <td>${room.location}</td>
                        <td>${room.capacity}</td>
                        <td>${room.floor}</td>
                        <td>₹${room.basePrice.toLocaleString()}</td>
                        <td>${room.amenities.join(', ')}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Utility Functions
function showLoading(containerId) {
    document.getElementById(containerId).innerHTML = '<div class="loading">Loading...</div>';
}

function showError(containerId, message) {
    document.getElementById(containerId).innerHTML = `
        <div class="alert alert-error">${message}</div>
    `;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setMinDates();
});
