import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  listPostsSchema,
  postIdParam,
  createPostSchema,
  createCommentSchema,
  reportSchema,
  moderatePostSchema,
  moderateCommentSchema,
} from '../validators/forum.validation.js';
import {
  listPosts,
  getPost,
  createPost,
  addComment,
  toggleUpvote,
  reportPost,
  deletePost,
  moderationQueue,
  moderatePost,
  moderateComment,
} from '../controllers/forum.controller.js';

const router = Router();

// Reading is guest-friendly (optional auth → hidden posts stay hidden, votes
// personalised only when logged in).
router.get('/posts', authenticate({ required: false }), validate(listPostsSchema), listPosts);
router.get('/posts/:id', authenticate({ required: false }), validate(postIdParam), getPost);

// Student participation.
router.post('/posts', authenticate(), authorize('student'), validate(createPostSchema), createPost);
router.post('/posts/:id/comments', authenticate(), authorize('student'), validate(createCommentSchema), addComment);
router.post('/posts/:id/upvote', authenticate(), authorize('student'), validate(postIdParam), toggleUpvote);

// Any authenticated user can report; author or moderator can delete (checked in controller).
router.post('/posts/:id/report', authenticate(), validate(reportSchema), reportPost);
router.delete('/posts/:id', authenticate(), validate(postIdParam), deletePost);

// Moderation — counsellors + admins.
router.get('/moderation/queue', authenticate(), authorize('counsellor', 'admin'), moderationQueue);
router.patch('/posts/:id/moderate', authenticate(), authorize('counsellor', 'admin'), validate(moderatePostSchema), moderatePost);
router.patch(
  '/posts/:id/comments/:commentId/moderate',
  authenticate(),
  authorize('counsellor', 'admin'),
  validate(moderateCommentSchema),
  moderateComment,
);

export default router;
