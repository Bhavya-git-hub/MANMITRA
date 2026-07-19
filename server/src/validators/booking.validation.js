import { z } from 'zod';
import { BOOKING_MODES } from '../models/Booking.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

// A single open slot. endsAt must be after startsAt and both must be in the future;
// cross-field + future checks live here so the controller stays thin.
const slotShape = z
  .object({
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    mode: z.enum(BOOKING_MODES).default('in_person'),
  })
  .refine((s) => s.endsAt > s.startsAt, {
    message: 'endsAt must be after startsAt',
    path: ['endsAt'],
  })
  .refine((s) => s.startsAt.getTime() > Date.now(), {
    message: 'startsAt must be in the future',
    path: ['startsAt'],
  });

// Counsellors may publish one or many slots in a single request.
export const createSlotsSchema = {
  body: z.object({
    slots: z.array(slotShape).min(1).max(50),
  }),
};

export const bookSlotSchema = {
  params: z.object({ id: objectId }),
  body: z.object({
    reason: z.string().trim().max(500).optional(), // optional note from the student
  }),
};

export const listSlotsSchema = {
  query: z.object({
    counsellor: objectId.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    mode: z.enum(BOOKING_MODES).optional(),
  }),
};

export const bookingIdParam = {
  params: z.object({ id: objectId }),
};

// Counsellor updates the outcome of a session (and their private notes).
export const updateBookingSchema = {
  params: z.object({ id: objectId }),
  body: z
    .object({
      status: z.enum(['completed', 'cancelled']).optional(),
      notes: z.string().trim().max(2000).optional(),
    })
    .refine((b) => b.status !== undefined || b.notes !== undefined, {
      message: 'Nothing to update',
    }),
};
