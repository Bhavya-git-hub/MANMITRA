import { asyncHandler } from '../utils/asyncHandler.js';
import {
  MIN_COHORT,
  overview,
  screeningAnalytics,
  moodAnalytics,
  forumAnalytics,
  bookingAnalytics,
  crisisAnalytics,
} from '../services/analytics/analyticsService.js';

/**
 * Admin analytics. Every response is aggregate + anonymised (see analyticsService
 * for the rules); controllers here just pick a window and delegate.
 *
 * `minCohort` is echoed on each response so the client can label suppressed
 * buckets honestly ("fewer than 5 — hidden to protect privacy") instead of
 * rendering them as zero.
 */

const meta = (days) => ({ days, minCohort: MIN_COHORT, generatedAt: new Date().toISOString() });

/** GET /api/admin/analytics/overview — headline dashboard tiles. */
export const getOverview = asyncHandler(async (req, res) => {
  const { days } = req.query;
  res.json({ meta: meta(days), overview: await overview(days) });
});

/** GET /api/admin/analytics/screening — instrument volume + severity mix. */
export const getScreening = asyncHandler(async (req, res) => {
  const { days } = req.query;
  res.json({ meta: meta(days), screening: await screeningAnalytics(days) });
});

/** GET /api/admin/analytics/mood — aggregate mood trend + distribution. */
export const getMood = asyncHandler(async (req, res) => {
  const { days } = req.query;
  res.json({ meta: meta(days), mood: await moodAnalytics(days) });
});

/** GET /api/admin/analytics/forum — forum volume + moderation backlog. */
export const getForum = asyncHandler(async (req, res) => {
  const { days } = req.query;
  res.json({ meta: meta(days), forum: await forumAnalytics(days) });
});

/** GET /api/admin/analytics/bookings — counsellor capacity utilisation. */
export const getBookings = asyncHandler(async (req, res) => {
  const { days } = req.query;
  res.json({ meta: meta(days), bookings: await bookingAnalytics(days) });
});

/** GET /api/admin/analytics/crisis — safety dashboard (counts only). */
export const getCrisis = asyncHandler(async (req, res) => {
  const { days } = req.query;
  res.json({ meta: meta(days), crisis: await crisisAnalytics(days) });
});
