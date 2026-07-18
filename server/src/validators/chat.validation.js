import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const sendMessageSchema = {
  body: z.object({
    message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
    sessionId: objectId.optional(), // continue an existing conversation
    // Anonymous clients pass a stable random key so guest history persists.
    guestKey: z.string().trim().min(6).max(64).optional(),
    language: z.enum(['en', 'hi', 'pa']).optional(),
  }),
};

export const sessionIdParam = {
  params: z.object({ id: objectId }),
};

export const listSessionsSchema = {
  query: z.object({
    guestKey: z.string().trim().min(6).max(64).optional(),
  }),
};
