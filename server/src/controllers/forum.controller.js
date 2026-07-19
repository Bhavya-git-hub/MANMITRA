import { Post } from '../models/Post.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { moderateText } from '../services/forum/moderation.js';

const MODERATOR_ROLES = ['counsellor', 'admin'];
const isModerator = (user) => !!user && MODERATOR_ROLES.includes(user.role);

/**
 * Project a Post document to a client-safe shape.
 *
 * ANONYMITY: `author` (real ObjectId) and `upvotes` (list of voter ids) are
 * NEVER serialised — authors are shown by `authorAnon` only, and votes are
 * reduced to a count + whether the current viewer voted. Hidden comments are
 * stripped for everyone but moderators.
 */
function serializePost(post, { userId, staff = false, includeComments = true } = {}) {
  const uid = userId ? String(userId) : null;
  const out = {
    id: post._id,
    authorAnon: post.authorAnon,
    title: post.title,
    body: post.body,
    topic: post.topic,
    upvoteCount: post.upvotes?.length || 0,
    hasUpvoted: uid ? (post.upvotes || []).some((u) => String(u) === uid) : false,
    commentCount: (post.comments || []).filter((c) => staff || !c.hidden).length,
    flagged: post.flagged,
    hidden: post.hidden,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
  if (staff) out.flagReasons = post.flagReasons || [];
  if (includeComments) {
    out.comments = (post.comments || [])
      .filter((c) => staff || !c.hidden)
      .map((c) => ({
        id: c._id,
        authorAnon: c.authorAnon,
        body: c.body,
        flagged: staff ? c.flagged : undefined,
        hidden: staff ? c.hidden : undefined,
        createdAt: c.createdAt,
      }));
  }
  return out;
}

/**
 * GET /api/forum/posts — browse the peer-support forum. Public (guest-friendly).
 * Hidden posts are invisible to everyone but moderators.
 */
export const listPosts = asyncHandler(async (req, res) => {
  const { q, topic, sort, page, limit } = req.query;
  const staff = isModerator(req.user);

  const filter = {};
  if (!staff) filter.hidden = false; // students never see moderated-away posts
  if (topic) filter.topic = topic;

  const skip = (page - 1) * limit;
  let items;

  if (q) {
    // Full-text relevance ranking wins over the sort mode.
    filter.$text = { $search: q };
    items = await Post.find(filter, { score: { $meta: 'textScore' } })
      .sort({ score: { $meta: 'textScore' } })
      .select('-comments -author')
      .skip(skip)
      .limit(limit)
      .lean();
  } else if (sort === 'top') {
    // Sort by vote count at the DB level (whole result set, not just this page).
    items = await Post.aggregate([
      { $match: filter },
      { $addFields: { voteCount: { $size: { $ifNull: ['$upvotes', []] } } } },
      { $sort: { voteCount: -1, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: { comments: 0, author: 0 } },
    ]);
  } else {
    items = await Post.find(filter)
      .sort({ createdAt: -1 })
      .select('-comments -author')
      .skip(skip)
      .limit(limit)
      .lean();
  }

  const total = await Post.countDocuments(filter);
  const posts = items.map((p) =>
    serializePost(p, { userId: req.user?._id, staff, includeComments: false }),
  );

  res.json({ posts, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

/** GET /api/forum/posts/:id — a single post with its (visible) comments. */
export const getPost = asyncHandler(async (req, res) => {
  const staff = isModerator(req.user);
  const post = await Post.findById(req.params.id).lean();
  if (!post || (post.hidden && !staff)) throw ApiError.notFound('Post not found');
  res.json({ post: serializePost(post, { userId: req.user?._id, staff }) });
});

/**
 * POST /api/forum/posts — a student starts a thread. Auto-moderated: crisis
 * language flags the post for staff and returns helplines to the author, but the
 * post is NOT silenced (peers can still support them).
 */
export const createPost = asyncHandler(async (req, res) => {
  const { title, body, topic } = req.body;
  const mod = moderateText(`${title}\n${body}`);

  const post = await Post.create({
    author: req.user._id,
    authorAnon: req.user.anonId,
    title,
    body,
    topic,
    flagged: mod.flagged,
    flagReasons: mod.reasons,
  });

  res.status(201).json({
    post: serializePost(post, { userId: req.user._id, staff: false }),
    escalation: mod.escalation, // helplines when the author's text reads as high-risk
  });
});

/** POST /api/forum/posts/:id/comments — reply to a thread (auto-moderated too). */
export const addComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.hidden) throw ApiError.notFound('Post not found');

  const mod = moderateText(req.body.body);
  post.comments.push({
    author: req.user._id,
    authorAnon: req.user.anonId,
    body: req.body.body,
    flagged: mod.flagged,
  });
  if (mod.flagged) {
    post.flagged = true;
    for (const r of mod.reasons) if (!post.flagReasons.includes(r)) post.flagReasons.push(r);
  }
  await post.save();

  res.status(201).json({
    post: serializePost(post, { userId: req.user._id, staff: false }),
    escalation: mod.escalation,
  });
});

/** POST /api/forum/posts/:id/upvote — toggle the current student's upvote. */
export const toggleUpvote = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.hidden) throw ApiError.notFound('Post not found');

  const uid = String(req.user._id);
  const had = post.upvotes.some((u) => String(u) === uid);
  post.upvotes = had
    ? post.upvotes.filter((u) => String(u) !== uid)
    : [...post.upvotes, req.user._id];
  await post.save();

  res.json({ upvoteCount: post.upvotes.length, hasUpvoted: !had });
});

/** POST /api/forum/posts/:id/report — any user flags a post for moderation. */
export const reportPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  post.flagged = true;
  if (!post.flagReasons.includes('reported')) post.flagReasons.push('reported');
  await post.save();
  res.json({ message: 'Thank you — this post has been sent to our moderators' });
});

/** DELETE /api/forum/posts/:id — author removes their own post; moderators any. */
export const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  const isAuthor = String(post.author) === String(req.user._id);
  if (!isAuthor && !isModerator(req.user)) {
    throw ApiError.forbidden('You cannot delete this post');
  }
  await post.deleteOne();
  res.json({ message: 'Post deleted' });
});

/** GET /api/forum/moderation/queue — moderators: flagged or hidden posts. */
export const moderationQueue = asyncHandler(async (req, res) => {
  const posts = await Post.find({ $or: [{ flagged: true }, { hidden: true }] })
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();
  res.json({ posts: posts.map((p) => serializePost(p, { userId: req.user._id, staff: true })) });
});

/** PATCH /api/forum/posts/:id/moderate — moderators: hide/unhide, resolve flags. */
export const moderatePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  const { hidden, clearFlag } = req.body;
  if (hidden !== undefined) post.hidden = hidden;
  if (clearFlag) {
    post.flagged = false;
    post.flagReasons = [];
  }
  await post.save();
  res.json({ post: serializePost(post, { userId: req.user._id, staff: true }) });
});

/** PATCH /api/forum/posts/:id/comments/:commentId/moderate — hide/unhide a comment. */
export const moderateComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');
  const comment = post.comments.id(req.params.commentId);
  if (!comment) throw ApiError.notFound('Comment not found');

  comment.hidden = req.body.hidden;
  await post.save();
  res.json({ post: serializePost(post, { userId: req.user._id, staff: true }) });
});
