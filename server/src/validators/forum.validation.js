import { z } from 'zod';
import { POST_TOPICS } from '../models/Post.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const listPostsSchema = {
  query: z.object({
    q: z.string().trim().max(120).optional(), // full-text search
    topic: z.enum(POST_TOPICS).optional(),
    sort: z.enum(['new', 'top']).default('new'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }),
};

export const postIdParam = {
  params: z.object({ id: objectId }),
};

export const commentIdParam = {
  params: z.object({ id: objectId, commentId: objectId }),
};

export const createPostSchema = {
  body: z.object({
    title: z.string().trim().min(3).max(160),
    body: z.string().trim().min(1).max(8000),
    topic: z.enum(POST_TOPICS).default('general'),
  }),
};

export const createCommentSchema = {
  params: z.object({ id: objectId }),
  body: z.object({
    body: z.string().trim().min(1).max(4000),
  }),
};

export const reportSchema = {
  params: z.object({ id: objectId }),
  body: z.object({
    reason: z.string().trim().max(200).optional(),
  }),
};

// Staff moderation action on a post.
export const moderatePostSchema = {
  params: z.object({ id: objectId }),
  body: z
    .object({
      hidden: z.boolean().optional(),
      clearFlag: z.boolean().optional(), // resolve: unflag + clear reasons
    })
    .refine((b) => b.hidden !== undefined || b.clearFlag !== undefined, {
      message: 'Nothing to moderate',
    }),
};

export const moderateCommentSchema = {
  params: z.object({ id: objectId, commentId: objectId }),
  body: z.object({
    hidden: z.boolean(),
  }),
};
