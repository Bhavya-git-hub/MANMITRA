import { Booking } from '../models/Booking.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Anonymous counsellor booking.
 *
 * Slot lifecycle (we do not overload the model — availability is `student == null`):
 *   open       → student: null, status: 'pending'   (published, bookable)
 *   booked     → student: <id>, status: 'confirmed'
 *   completed  → status: 'completed'                 (counsellor closes the session)
 *   cancelled  → status: 'cancelled'                 (freed by either party)
 *
 * ANONYMITY INVARIANT: a counsellor must never see a student's real identity.
 * Everywhere a booked student is returned to a counsellor we project `anonId`
 * only — never email/displayName. Students, in turn, see counsellors by their
 * real staff profile (counsellors are not anonymous).
 */

// Fields safe to expose about a counsellor to students.
const COUNSELLOR_PUBLIC = 'displayName anonId language counsellor.specialties counsellor.bio counsellor.languages';

/** GET /api/booking/counsellors — public directory of counsellors students can book. */
export const listCounsellors = asyncHandler(async (req, res) => {
  const counsellors = await User.find({ role: 'counsellor', disabled: false })
    .select(COUNSELLOR_PUBLIC)
    .sort({ displayName: 1 })
    .lean();
  res.json({ counsellors });
});

/**
 * POST /api/booking/slots — counsellor publishes one or more open slots.
 * Duplicate start times (unique index counsellor+startsAt) are reported per-slot
 * rather than failing the whole batch.
 */
export const createSlots = asyncHandler(async (req, res) => {
  const { slots } = req.body;

  const created = [];
  const skipped = [];
  for (const s of slots) {
    try {
      const doc = await Booking.create({
        counsellor: req.user._id,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        mode: s.mode,
        status: 'pending',
      });
      created.push(doc);
    } catch (err) {
      if (err?.code === 11000) {
        skipped.push({ startsAt: s.startsAt, reason: 'A slot already exists at this time' });
      } else {
        throw err;
      }
    }
  }

  res.status(201).json({ created, skipped });
});

/**
 * GET /api/booking/slots — public: browse open, future slots students can book.
 * Optional filters: counsellor, from/to window, mode.
 */
export const listOpenSlots = asyncHandler(async (req, res) => {
  const { counsellor, from, to, mode } = req.query;

  const filter = {
    student: null,
    status: 'pending',
    startsAt: { $gt: from ? new Date(Math.max(Date.now(), from.getTime())) : new Date() },
  };
  if (to) filter.startsAt.$lt = to;
  if (counsellor) filter.counsellor = counsellor;
  if (mode) filter.mode = mode;

  const slots = await Booking.find(filter)
    .select('counsellor startsAt endsAt mode status')
    .populate('counsellor', COUNSELLOR_PUBLIC)
    .sort({ startsAt: 1 })
    .limit(200)
    .lean();

  res.json({ slots });
});

/**
 * POST /api/booking/slots/:id/book — student books an open slot.
 * Uses a conditional update so two students racing for the same slot can't both
 * win (only the doc that is still open + unbooked is claimed).
 */
export const bookSlot = asyncHandler(async (req, res) => {
  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, student: null, status: 'pending' },
    {
      $set: { student: req.user._id, status: 'confirmed', reason: req.body.reason },
    },
    { new: true },
  );

  if (!booking) {
    // Either it doesn't exist, or it was already taken/closed.
    const exists = await Booking.exists({ _id: req.params.id });
    throw exists
      ? ApiError.conflict('That slot is no longer available')
      : ApiError.notFound('Slot not found');
  }

  if (booking.startsAt.getTime() <= Date.now()) {
    // Guard against booking a slot that lapsed between listing and booking.
    booking.student = null;
    booking.status = 'pending';
    booking.reason = undefined;
    await booking.save();
    throw ApiError.conflict('That slot has already passed');
  }

  const safe = await Booking.findById(booking._id)
    .populate('counsellor', COUNSELLOR_PUBLIC)
    .lean();
  res.status(201).json({ booking: safe });
});

/** GET /api/booking/mine — student: their own bookings (counsellor shown fully). */
export const listMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ student: req.user._id })
    .select('counsellor startsAt endsAt mode status reason createdAt')
    .populate('counsellor', COUNSELLOR_PUBLIC)
    .sort({ startsAt: -1 })
    .lean();
  res.json({ bookings });
});

/**
 * GET /api/booking/schedule — counsellor: their own slots + bookings.
 * Booked students are projected as `anonId` ONLY (anonymity invariant).
 */
export const getSchedule = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ counsellor: req.user._id })
    .select('student startsAt endsAt mode status reason notes createdAt')
    .populate('student', 'anonId') // never expose real identity to staff
    .sort({ startsAt: 1 })
    .lean();
  res.json({ bookings });
});

/**
 * PATCH /api/booking/:id/cancel — either party cancels. A student may cancel only
 * their own booking; a counsellor only their own slot. Cancelling frees nothing
 * back to "open" (the record is kept); the counsellor can publish a fresh slot.
 */
export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');

  const isOwnerCounsellor = String(booking.counsellor) === String(req.user._id);
  const isOwnerStudent = booking.student && String(booking.student) === String(req.user._id);
  if (!isOwnerCounsellor && !isOwnerStudent) {
    throw ApiError.forbidden('You cannot cancel this booking');
  }
  if (['completed', 'cancelled'].includes(booking.status)) {
    throw ApiError.badRequest(`Booking is already ${booking.status}`);
  }

  booking.status = 'cancelled';
  await booking.save();
  res.json({ message: 'Booking cancelled', status: booking.status });
});

/**
 * PATCH /api/booking/:id — counsellor updates outcome (complete) and private notes.
 */
export const updateBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');
  if (String(booking.counsellor) !== String(req.user._id)) {
    throw ApiError.forbidden('You cannot modify this booking');
  }

  const { status, notes } = req.body;
  if (status === 'completed' && booking.status !== 'confirmed') {
    throw ApiError.badRequest('Only a confirmed booking can be completed');
  }
  if (status) booking.status = status;
  if (notes !== undefined) booking.notes = notes;
  await booking.save();

  const safe = await Booking.findById(booking._id).populate('student', 'anonId').lean();
  res.json({ booking: safe });
});

/** DELETE /api/booking/slots/:id — counsellor removes an unbooked open slot. */
export const deleteSlot = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Slot not found');
  if (String(booking.counsellor) !== String(req.user._id)) {
    throw ApiError.forbidden('You cannot delete this slot');
  }
  if (booking.student) {
    throw ApiError.badRequest('This slot is booked — cancel it instead of deleting');
  }
  await booking.deleteOne();
  res.json({ message: 'Slot deleted' });
});
