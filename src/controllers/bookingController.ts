import { Request, Response } from 'express';
import availabilityEngine from '../services/AvailabilityEngine';
import bookingManager from '../services/BookingManager';
import { AppError } from '../middleware/errorHandler';

export async function searchRooms(req: Request, res: Response) {
  try {
    const { location, checkInDate, checkOutDate, guestCount } = req.body;

    if (!location || !checkInDate || !checkOutDate || !guestCount) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Missing required fields');
    }

    const rooms = await availabilityEngine.searchAvailableRooms(
      location,
      new Date(checkInDate),
      new Date(checkOutDate),
      parseInt(guestCount)
    );

    res.json({ rooms });
  } catch (error: any) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'SEARCH_ERROR', error.message);
  }
}

export async function createBooking(req: Request, res: Response) {
  try {
    const { roomId, checkInDate, checkOutDate, customerName, customerEmail, customerPhone, guestCount } = req.body;

    if (!roomId || !checkInDate || !checkOutDate || !customerName || !customerEmail || !customerPhone || !guestCount) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Missing required fields');
    }

    const result = await bookingManager.createBooking({
      roomId,
      checkInDate: new Date(checkInDate),
      checkOutDate: new Date(checkOutDate),
      customerName,
      customerEmail,
      customerPhone,
      guestCount: parseInt(guestCount),
    });

    if (!result.success) {
      throw new AppError(409, 'BOOKING_ERROR', result.error || 'Failed to create booking');
    }

    res.status(201).json(result);
  } catch (error: any) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'BOOKING_ERROR', error.message);
  }
}

export async function getBooking(req: Request, res: Response) {
  try {
    const { reference } = req.params;
    const booking = await bookingManager.getBooking(reference);

    if (!booking) {
      throw new AppError(404, 'NOT_FOUND', 'Booking not found');
    }

    res.json({ booking });
  } catch (error: any) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'RETRIEVAL_ERROR', error.message);
  }
}

export async function cancelBooking(req: Request, res: Response) {
  try {
    const { reference } = req.params;
    const result = await bookingManager.cancelBooking(reference);

    if (!result.success) {
      throw new AppError(409, 'CANCELLATION_ERROR', result.error || 'Failed to cancel booking');
    }

    res.json(result);
  } catch (error: any) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'CANCELLATION_ERROR', error.message);
  }
}
