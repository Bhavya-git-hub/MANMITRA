import { z } from 'zod';
import { SCREENING_TOOLS } from '../services/screening/instruments.js';

export const toolParam = {
  params: z.object({ tool: z.enum(SCREENING_TOOLS) }),
};

export const submitScreeningSchema = {
  body: z.object({
    tool: z.enum(SCREENING_TOOLS),
    // Per-item integer responses; range/length validated against the instrument
    // in the service layer (scoreScreening) so tool-specific rules live in one place.
    answers: z.array(z.number().int().min(0).max(3)).min(1).max(20),
  }),
};
