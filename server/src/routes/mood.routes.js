import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  upsertMoodSchema,
  listMoodSchema,
  moodStatsSchema,
  moodDateParam,
} from '../validators/mood.validation.js';
import {
  upsertMood,
  listMood,
  getToday,
  getStats,
  deleteMood,
} from '../controllers/mood.controller.js';

const router = Router();

// Mood tracking is entirely personal — student-only, always scoped to the user.
router.use(authenticate(), authorize('student'));

router.put('/', validate(upsertMoodSchema), upsertMood);
router.get('/', validate(listMoodSchema), listMood);
router.get('/today', getToday);
router.get('/stats', validate(moodStatsSchema), getStats);
router.delete('/:date', validate(moodDateParam), deleteMood);

export default router;
