import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  listResourcesSchema,
  resourceIdParam,
  createResourceSchema,
  updateResourceSchema,
} from '../validators/resource.validation.js';
import {
  listResources,
  getResource,
  createResource,
  updateResource,
  deleteResource,
} from '../controllers/resource.controller.js';

const router = Router();

// Public browsing. optionalAuth lets admins see unpublished items via getResource.
const optionalAuth = authenticate({ required: false });

router.get('/', validate(listResourcesSchema), listResources);
router.get('/:id', optionalAuth, validate(resourceIdParam), getResource);

// Admin-only content management.
router.post('/', authenticate(), authorize('admin'), validate(createResourceSchema), createResource);
router.patch('/:id', authenticate(), authorize('admin'), validate(updateResourceSchema), updateResource);
router.delete('/:id', authenticate(), authorize('admin'), validate(resourceIdParam), deleteResource);

export default router;
