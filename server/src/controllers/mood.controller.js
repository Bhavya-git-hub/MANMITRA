import { MoodEntry } from '../models/MoodEntry.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { todayKey, shiftKey, summarise } from '../services/mood/trends.js';

/**
 * Mood tracking — a private daily check-in + optional journal, one entry per day.
 * Everything here is strictly personal: entries are always scoped to req.user.
 */

/**
 * PUT /api/mood — upsert the check-in for a day (today by default). Idempotent:
 * re-submitting the same day overwrites it (one entry per user per day, enforced
 * by the unique {user, date} index).
 */
export const upsertMood = asyncHandler(async (req, res) => {
  const { mood, tags, note, date } = req.body;
  const day = date || todayKey();

  const entry = await MoodEntry.findOneAndUpdate(
    { user: req.user._id, date: day },
    { $set: { mood, tags: tags || [], note, date: day }, $setOnInsert: { user: req.user._id } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).lean();

  res.status(201).json({ entry });
});

/**
 * GET /api/mood — entries in a window (default: last `limit` days, newest first).
 * `from`/`to` day keys narrow it further.
 */
export const listMood = asyncHandler(async (req, res) => {
  const { from, to, limit } = req.query;

  const filter = { user: req.user._id };
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = to;
  }

  const entries = await MoodEntry.find(filter)
    .sort({ date: -1 })
    .limit(limit)
    .lean();

  res.json({ entries });
});

/** GET /api/mood/today — today's entry, or null if not logged yet. */
export const getToday = asyncHandler(async (req, res) => {
  const entry = await MoodEntry.findOne({ user: req.user._id, date: todayKey() }).lean();
  res.json({ entry: entry || null });
});

/**
 * GET /api/mood/stats — trend summary over the last `days` days: average, mood
 * distribution, top tags, and current check-in streak. Powers the trend chart.
 */
export const getStats = asyncHandler(async (req, res) => {
  const { days } = req.query;
  const today = todayKey();
  const since = shiftKey(today, -(days - 1)); // inclusive window of `days` days

  const entries = await MoodEntry.find({ user: req.user._id, date: { $gte: since, $lte: today } })
    .select('mood date tags')
    .sort({ date: 1 })
    .lean();

  res.json({
    range: { from: since, to: today, days },
    stats: summarise(entries, today),
    series: entries.map((e) => ({ date: e.date, mood: e.mood })), // for the chart
  });
});

/** DELETE /api/mood/:date — remove a single day's entry. */
export const deleteMood = asyncHandler(async (req, res) => {
  const result = await MoodEntry.findOneAndDelete({ user: req.user._id, date: req.params.date });
  if (!result) throw ApiError.notFound('No entry for that date');
  res.json({ message: 'Entry deleted' });
});
