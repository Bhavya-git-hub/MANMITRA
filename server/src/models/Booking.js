import mongoose from 'mongoose';

export const BOOKING_STATUS = ['pending', 'confirmed', 'completed', 'cancelled'];
export const BOOKING_MODES = ['in_person', 'video', 'phone'];

// A counsellor publishes slots; a student books one. The student is referenced
// by id but only ever shown to the counsellor via their anonId.
const bookingSchema = new mongoose.Schema(
  {
    counsellor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }, // null until booked
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: { type: String, enum: BOOKING_STATUS, default: 'pending', index: true },
    mode: { type: String, enum: BOOKING_MODES, default: 'in_person' },
    reason: { type: String, maxlength: 500 }, // optional note from student
    notes: { type: String, maxlength: 2000 }, // private counsellor notes
  },
  { timestamps: true },
);

// Prevent a counsellor from having two slots at the same start time.
bookingSchema.index({ counsellor: 1, startsAt: 1 }, { unique: true });

export const Booking = mongoose.model('Booking', bookingSchema);
