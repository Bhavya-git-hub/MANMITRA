import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { analyticsRangeSchema } from '../validators/analytics.validation.js';
import {
  getOverview,
  getScreening,
  getMood,
  getForum,
  getBookings,
  getCrisis,
} from '../controllers/analytics.controller.js';

const router = Router();

// Admin-only, and every endpoint shares the same rolling-window contract.
router.use(authenticate(), authorize('admin'), validate(analyticsRangeSchema));

router.get('/overview', getOverview);
router.get('/screening', getScreening);
router.get('/mood', getMood);
router.get('/forum', getForum);
router.get('/bookings', getBookings);
router.get('/crisis', getCrisis);

export default router;
