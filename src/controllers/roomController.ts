import { Request, Response } from 'express';
import roomRepository from '../repositories/RoomRepository';
import { AppError } from '../middleware/errorHandler';

export async function addRoom(req: Request, res: Response) {
  try {
    const { roomNumber, roomType, capacity, floor, amenities, basePrice, location, hotelName } = req.body;

    if (!roomNumber || !roomType || !capacity || !basePrice || !location || !hotelName) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Missing required fields');
    }

    const room = await roomRepository.addRoom({
      roomNumber,
      roomType,
      capacity: parseInt(capacity),
      floor: parseInt(floor) || 0,
      amenities: amenities || [],
      basePrice: parseFloat(basePrice),
      location,
      hotelName,
    });

    res.status(201).json({ room });
  } catch (error: any) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'ROOM_ERROR', error.message);
  }
}

export async function listRooms(req: Request, res: Response) {
  try {
    const { roomType, location } = req.query;
    const rooms = await roomRepository.listRooms({
      roomType: roomType as string,
      location: location as string,
    });

    res.json({ rooms });
  } catch (error: any) {
    throw new AppError(500, 'ROOM_ERROR', error.message);
  }
}
