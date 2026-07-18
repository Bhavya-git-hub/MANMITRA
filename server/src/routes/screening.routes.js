import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { toolParam, submitScreeningSchema } from '../validators/screening.validation.js';
import {
  listInstruments,
  getInstrumentByTool,
  submitScreening,
  getHistory,
} from '../controllers/screening.controller.js';

const router = Router();

// Instruments are public (the client renders the questionnaire before login).
router.get('/instruments', listInstruments);
router.get('/instruments/:tool', validate(toolParam), getInstrumentByTool);

// Submitting + history require an authenticated student (results are personal).
router.post('/', authenticate(), authorize('student'), validate(submitScreeningSchema), submitScreening);
router.get('/history', authenticate(), authorize('student'), getHistory);

export default router;
