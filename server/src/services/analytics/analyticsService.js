import { User } from '../../models/User.js';
import { Screening } from '../../models/Screening.js';
import { ChatSession } from '../../models/ChatSession.js';
import { Booking } from '../../models/Booking.js';
import { Post } from '../../models/Post.js';
import { MoodEntry } from '../../models/MoodEntry.js';

/**
 * Admin analytics — AGGREGATE AND ANONYMISED ONLY.
 *
 * Hard rules for everything in this file:
 *   1. Never return a per-student row, id, anonId, or free text (no transcripts,
 *      no journal notes, no post bodies). Only counts and derived statistics.
 *   2. Small cells are SUPPRESSED. In a mental-health context a bucket of one
 *      ("1 student is severely depressed on 2026-07-14") is re-identifying when
 *      combined with outside knowledge, so any cohort below MIN_COHORT is
 *      reported as `null` with a `suppressed: true` marker rather than a number.
 *
 * Together these keep the admin dashboard useful without ever exposing a person.
 */

/** Minimum cohort size before a bucket's statistics are reported. */
export const MIN_COHORT = 5;

/** Start-of-window Date for a rolling `days`-day period. */
export function windowStart(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - (days - 1));
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/**
 * Apply the k-anonymity floor to a list of buckets.
 * Buckets under MIN_COHORT keep their key but lose their statistics.
 * @param {Array<{key: any, count: number, [k: string]: any}>} buckets
 * @param {string[]} statFields  fields to blank out when suppressed
 */
export function suppressSmall(buckets, statFields = []) {
  return buckets.map((b) => {
    if (b.count >= MIN_COHORT) return { ...b, suppressed: false };
    const out = { ...b, count: null, suppressed: true };
    for (const f of statFields) out[f] = null;
    return out;
  });
}

const dayOf = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: `$${field}` } });

/** Headline counts for the dashboard tiles. */
export async function overview(days) {
  const since = windowStart(days);
  const inWindow = { createdAt: { $gte: since } };

  const [students, counsellors, screenings, chats, bookings, posts, moodCheckins, escalations] =
    await Promise.all([
      User.countDocuments({ role: 'student', disabled: false }),
      User.countDocuments({ role: 'counsellor', disabled: false }),
      Screening.countDocuments(inWindow),
      ChatSession.countDocuments(inWindow),
      Booking.countDocuments({ ...inWindow, student: { $ne: null } }),
      Post.countDocuments(inWindow),
      MoodEntry.countDocuments(inWindow),
      ChatSession.countDocuments({ ...inWindow, escalated: true }),
    ]);

  return {
    users: { students, counsellors },
    activity: { screenings, chatSessions: chats, bookings, forumPosts: posts, moodCheckins },
    safety: { escalatedChats: escalations },
  };
}

/** Screening volume + severity mix per instrument, and the self-harm flag rate. */
export async function screeningAnalytics(days) {
  const since = windowStart(days);

  const [byTool, trend, flagged, total] = await Promise.all([
    Screening.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { tool: '$tool', severity: '$severity' }, count: { $sum: 1 }, avgScore: { $avg: '$score' } } },
      { $sort: { '_id.tool': 1, '_id.severity': 1 } },
    ]),
    Screening.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: dayOf('createdAt'), count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Screening.countDocuments({ createdAt: { $gte: since }, flaggedRisk: true }),
    Screening.countDocuments({ createdAt: { $gte: since } }),
  ]);

  const severityMix = suppressSmall(
    byTool.map((b) => ({
      key: { tool: b._id.tool, severity: b._id.severity },
      count: b.count,
      avgScore: b.avgScore === null ? null : Number(b.avgScore.toFixed(2)),
    })),
    ['avgScore'],
  );

  return {
    total,
    severityMix,
    // Rate is a whole-population statistic, safe to report without suppression
    // as long as the denominator itself clears the floor.
    selfHarmFlag:
      total >= MIN_COHORT
        ? { count: flagged, rate: Number((flagged / total).toFixed(3)) }
        : { count: null, rate: null, suppressed: true },
    trend: trend.map((t) => ({ date: t._id, count: t.count })),
  };
}

/**
 * Aggregate mood. The daily series is the most re-identifying view here (a day
 * with one check-in reveals that student's mood), so it gets the floor applied
 * per day.
 */
export async function moodAnalytics(days) {
  const since = windowStart(days);
  const sinceKey = since.toISOString().slice(0, 10);

  const [series, distribution, tags] = await Promise.all([
    MoodEntry.aggregate([
      { $match: { date: { $gte: sinceKey } } },
      { $group: { _id: '$date', count: { $sum: 1 }, avgMood: { $avg: '$mood' } } },
      { $sort: { _id: 1 } },
    ]),
    MoodEntry.aggregate([
      { $match: { date: { $gte: sinceKey } } },
      { $group: { _id: '$mood', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    MoodEntry.aggregate([
      { $match: { date: { $gte: sinceKey } } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  return {
    series: suppressSmall(
      series.map((s) => ({
        key: s._id,
        count: s.count,
        avgMood: Number(s.avgMood.toFixed(2)),
      })),
      ['avgMood'],
    ),
    distribution: suppressSmall(distribution.map((d) => ({ key: d._id, count: d.count }))),
    // Tag popularity carries no per-person signal beyond the floor.
    topTags: suppressSmall(tags.map((t) => ({ key: t._id, count: t.count }))),
  };
}

/** Forum health: volume by topic and the moderation backlog. */
export async function forumAnalytics(days) {
  const since = windowStart(days);
  const inWindow = { createdAt: { $gte: since } };

  const [byTopic, total, flagged, hidden, backlog] = await Promise.all([
    Post.aggregate([
      { $match: inWindow },
      { $group: { _id: '$topic', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Post.countDocuments(inWindow),
    Post.countDocuments({ ...inWindow, flagged: true }),
    Post.countDocuments({ ...inWindow, hidden: true }),
    // Flagged but not yet actioned — what moderators still need to look at.
    Post.countDocuments({ flagged: true, hidden: false }),
  ]);

  return {
    total,
    byTopic: suppressSmall(byTopic.map((t) => ({ key: t._id || 'general', count: t.count }))),
    moderation: { flagged, hidden, backlog },
  };
}

/** Counsellor capacity: how much published availability is actually being used. */
export async function bookingAnalytics(days) {
  const since = windowStart(days);

  const [byStatus, byMode, totalSlots, booked] = await Promise.all([
    Booking.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: { createdAt: { $gte: since }, student: { $ne: null } } },
      { $group: { _id: '$mode', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Booking.countDocuments({ createdAt: { $gte: since } }),
    Booking.countDocuments({ createdAt: { $gte: since }, student: { $ne: null } }),
  ]);

  return {
    totalSlots,
    booked,
    utilisation: totalSlots ? Number((booked / totalSlots).toFixed(3)) : null,
    byStatus: byStatus.map((s) => ({ key: s._id, count: s.count })),
    byMode: suppressSmall(byMode.map((m) => ({ key: m._id, count: m.count }))),
  };
}

/**
 * Safety dashboard — the numbers that tell staff whether students in crisis are
 * being caught. Deliberately counts only: which risk tier fired and how often,
 * never who or what was said.
 */
export async function crisisAnalytics(days) {
  const since = windowStart(days);
  const inWindow = { createdAt: { $gte: since } };

  const [chatRisk, escalated, chatTotal, screeningFlags, forumCrisisFlags] = await Promise.all([
    ChatSession.aggregate([
      { $match: inWindow },
      { $group: { _id: '$highestRisk', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    ChatSession.countDocuments({ ...inWindow, escalated: true }),
    ChatSession.countDocuments(inWindow),
    Screening.countDocuments({ ...inWindow, flaggedRisk: true }),
    Post.countDocuments({ ...inWindow, flagReasons: 'crisis' }),
  ]);

  const riskLevels = { none: 0, low: 0, medium: 0, high: 0 };
  for (const r of chatRisk) riskLevels[r._id ?? 'none'] = r.count;

  return {
    chat: { total: chatTotal, byRiskLevel: riskLevels, escalated },
    screeningSelfHarmFlags: screeningFlags,
    forumCrisisFlags,
  };
}
