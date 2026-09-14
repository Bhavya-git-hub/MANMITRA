import { Resource } from '../models/Resource.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * GET /api/resources — browse the psychoeducational library. Public; students
 * only ever see published content. Supports full-text search + topic/type/lang
 * filters + pagination.
 */
export const listResources = asyncHandler(async (req, res) => {
  const { q, topic, type, language, page, limit } = req.query;

  const filter = { published: true };
  if (topic) filter.topic = topic;
  if (type) filter.type = type;
  if (language) filter.language = language;

  let query = Resource.find(filter);
  if (q) {
    // $text search + relevance sort; otherwise newest first.
    filter.$text = { $search: q };
    query = Resource.find(filter, { score: { $meta: 'textScore' } }).sort({
      score: { $meta: 'textScore' },
    });
  } else {
    query = query.sort({ createdAt: -1 });
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    query.skip(skip).limit(limit).lean(),
    Resource.countDocuments(filter),
  ]);

  res.json({
    resources: items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

/**
 * GET /api/resources/topics — the distinct topics that actually have published
 * content, with counts. The hub's filter chips are built from this rather than a
 * hard-coded list on the client, so a filter can never offer a topic that
 * returns nothing (or miss one an admin has just started using).
 */
export const listTopics = asyncHandler(async (req, res) => {
  const rows = await Resource.aggregate([
    { $match: { published: true, topic: { $nin: [null, ''] } } },
    { $group: { _id: '$topic', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
  ]);
  res.json({ topics: rows.map((r) => ({ topic: r._id, count: r.count })) });
});

/** GET /api/resources/:id — one resource. Unpublished visible to admins only. */
export const getResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id).lean();
  if (!resource) throw ApiError.notFound('Resource not found');
  if (!resource.published && req.user?.role !== 'admin') {
    throw ApiError.notFound('Resource not found');
  }
  res.json({ resource });
});

/** POST /api/resources — create (admin only). */
export const createResource = asyncHandler(async (req, res) => {
  const resource = await Resource.create(req.body);
  res.status(201).json({ resource });
});

/** PATCH /api/resources/:id — update (admin only). */
export const updateResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!resource) throw ApiError.notFound('Resource not found');
  res.json({ resource });
});

/** DELETE /api/resources/:id — remove (admin only). */
export const deleteResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndDelete(req.params.id);
  if (!resource) throw ApiError.notFound('Resource not found');
  res.json({ message: 'Resource deleted' });
});
