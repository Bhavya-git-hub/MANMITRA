/**
 * Mood analytics helpers. Pure functions over day-keyed entries so they are
 * trivially testable and the controller stays thin.
 *
 * A "day key" is a local calendar date string, "YYYY-MM-DD". We treat these as
 * opaque UTC-midnight dates for arithmetic — good enough for streaks/averages
 * without dragging in a timezone library (zero-dependency by design).
 */

/** Today's day key (server local date). */
export function todayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

/** Shift a "YYYY-MM-DD" key by N days (negative = earlier). */
export function shiftKey(key, deltaDays) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/**
 * Current check-in streak: consecutive days with an entry, counting back from
 * today. A one-day grace applies — if today hasn't been logged yet but yesterday
 * was, the streak still counts from yesterday (so it doesn't read 0 all morning).
 *
 * @param {Set<string>} dayKeys  set of dates that have an entry
 * @param {string} today
 * @returns {number}
 */
export function currentStreak(dayKeys, today = todayKey()) {
  let cursor = dayKeys.has(today) ? today : shiftKey(today, -1);
  let streak = 0;
  while (dayKeys.has(cursor)) {
    streak += 1;
    cursor = shiftKey(cursor, -1);
  }
  return streak;
}

/**
 * Summarise a window of mood entries into trend stats.
 * @param {Array<{ mood: number, date: string, tags?: string[] }>} entries
 * @param {string} today
 */
export function summarise(entries, today = todayKey()) {
  const count = entries.length;
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const tagCounts = {};
  let sum = 0;

  for (const e of entries) {
    sum += e.mood;
    distribution[e.mood] = (distribution[e.mood] || 0) + 1;
    for (const t of e.tags || []) tagCounts[t] = (tagCounts[t] || 0) + 1;
  }

  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag, n]) => ({ tag, count: n }));

  return {
    count,
    average: count ? Number((sum / count).toFixed(2)) : null,
    distribution,
    topTags,
    streak: currentStreak(new Set(entries.map((e) => e.date)), today),
  };
}
