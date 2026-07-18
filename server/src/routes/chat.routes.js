import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { chatLimiter } from '../middleware/rateLimit.js';
import {
  sendMessageSchema,
  sessionIdParam,
  listSessionsSchema,
} from '../validators/chat.validation.js';
import {
  sendMessage,
  listSessions,
  getSession,
  getSos,
} from '../controllers/chat.controller.js';

const router = Router();

// Guest mode: authenticate({ required: false }) populates req.user when a token
// is present but lets anonymous students through (they use a guestKey instead).
const optionalAuth = authenticate({ required: false });

router.post('/', optionalAuth, chatLimiter, validate(sendMessageSchema), sendMessage);
router.get('/sessions', optionalAuth, validate(listSessionsSchema), listSessions);
router.get('/sessions/:id', optionalAuth, validate(sessionIdParam), getSession);

export default router;
export { getSos };
