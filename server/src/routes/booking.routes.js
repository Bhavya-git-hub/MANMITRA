import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  createSlotsSchema,
  bookSlotSchema,
  listSlotsSchema,
  bookingIdParam,
  updateBookingSchema,
} from '../validators/booking.validation.js';
import {
  listCounsellors,
  createSlots,
  listOpenSlots,
  bookSlot,
  listMyBookings,
  getSchedule,
  cancelBooking,
  updateBooking,
  deleteSlot,
} from '../controllers/booking.controller.js';

const router = Router();

// Public discovery — students browse counsellors and open slots before booking.
router.get('/counsellors', listCounsellors);
router.get('/slots', validate(listSlotsSchema), listOpenSlots);

// Counsellor slot management.
router.post('/slots', authenticate(), authorize('counsellor'), validate(createSlotsSchema), createSlots);
router.delete('/slots/:id', authenticate(), authorize('counsellor'), validate(bookingIdParam), deleteSlot);
router.get('/schedule', authenticate(), authorize('counsellor'), getSchedule);

// Student booking actions.
router.post('/slots/:id/book', authenticate(), authorize('student'), validate(bookSlotSchema), bookSlot);
router.get('/mine', authenticate(), authorize('student'), listMyBookings);

// Shared — cancel is authorised inside the controller (either party, own record).
router.patch('/:id/cancel', authenticate(), validate(bookingIdParam), cancelBooking);
router.patch('/:id', authenticate(), authorize('counsellor'), validate(updateBookingSchema), updateBooking);

export default router;
