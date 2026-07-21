import { z } from 'zod';

// Every analytics endpoint reports over a rolling window.
export const analyticsRangeSchema = {
  query: z.object({
    days: z.coerce.number().int().min(1).max(365).default(30),
  }),
};
