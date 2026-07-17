import mongoose from 'mongoose';

// Daily mood check-in + optional private journal. One entry per user per day
// (upsert on client) keeps the trend chart clean.
const moodSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // 1 (very low) … 5 (very good)
    mood: { type: Number, required: true, min: 1, max: 5 },
    tags: [{ type: String }], // e.g. "exams", "sleep", "family"
    note: { type: String, maxlength: 2000 }, // private journal text
    date: { type: String, required: true }, // YYYY-MM-DD (local day key)
  },
  { timestamps: true },
);

moodSchema.index({ user: 1, date: -1 }, { unique: true });

export const MoodEntry = mongoose.model('MoodEntry', moodSchema);
