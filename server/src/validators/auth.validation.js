import { z } from 'zod';

// Shared password policy — reused across register + future reset flows.
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[a-zA-Z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const registerSchema = {
  body: z.object({
    email: z.string().email(),
    password,
    displayName: z.string().trim().min(1).max(60).optional(),
    language: z.enum(['en', 'hi', 'pa']).default('en'),
    // Only students self-register. Counsellors/admins are provisioned by an admin.
    consent: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the privacy terms to continue' }),
    }),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
};

export const refreshSchema = {
  body: z.object({
    refreshToken: z.string().optional(), // may also arrive via httpOnly cookie
  }),
};
