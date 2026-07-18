import { z } from 'zod';
import { RESOURCE_TYPES } from '../models/Resource.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const listResourcesSchema = {
  query: z.object({
    q: z.string().trim().max(120).optional(), // full-text search
    topic: z.string().trim().max(60).optional(),
    type: z.enum(RESOURCE_TYPES).optional(),
    language: z.enum(['en', 'hi', 'pa']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }),
};

export const resourceIdParam = {
  params: z.object({ id: objectId }),
};

const resourceBody = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.enum(RESOURCE_TYPES).default('article'),
  topic: z.string().trim().max(60).optional(),
  language: z.enum(['en', 'hi', 'pa']).default('en'),
  summary: z.string().trim().max(400).optional(),
  body: z.string().trim().optional(),
  url: z.string().url().optional(),
  durationMin: z.number().int().min(0).max(600).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  published: z.boolean().optional(),
});

export const createResourceSchema = { body: resourceBody };
// All fields optional on update.
export const updateResourceSchema = { body: resourceBody.partial(), params: resourceIdParam.params };
