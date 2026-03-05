import { Router } from 'express';
import * as bookingController from '../controllers/bookingController';
import * as roomController from '../controllers/roomController';

const router = Router();

// Customer routes
router.post('/api/rooms/search', bookingController.searchRooms);
router.post('/api/bookings', bookingController.createBooking);
router.get('/api/bookings/:reference', bookingController.getBooking);
router.post('/api/bookings/:reference/cancel', bookingController.cancelBooking);

// Admin routes
router.post('/api/admin/rooms', roomController.addRoom);
router.get('/api/admin/rooms', roomController.listRooms);

export default router;
