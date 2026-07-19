import { z } from 'zod';

// Local day key, e.g. "2026-07-20". Must be a real calendar date.
const dayKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Invalid calendar date');

export const upsertMoodSchema = {
  body: z.object({
    mood: z.number().int().min(1).max(5), // 1 (very low) … 5 (very good)
    tags: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
    note: z.string().trim().max(2000).optional(), // private journal text
    date: dayKey.optional(), // client's local day; defaults to today (server)
  }),
};

export const listMoodSchema = {
  query: z.object({
    from: dayKey.optional(),
    to: dayKey.optional(),
    limit: z.coerce.number().int().min(1).max(366).default(90),
  }),
};

export const moodStatsSchema = {
  query: z.object({
    days: z.coerce.number().int().min(1).max(365).default(30),
  }),
};

export const moodDateParam = {
  params: z.object({ date: dayKey }),
};
