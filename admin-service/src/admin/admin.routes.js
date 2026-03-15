import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import {
  getPendingDoctors,
  verifyDoctor,
  deactivateDoctor,
} from './admin.controller.js';

const router = Router();

// All admin routes require admin role
router.get('/doctors/pending',          authenticate, authorize('admin'), getPendingDoctors);
router.patch('/doctors/:userId/verify', authenticate, authorize('admin'), verifyDoctor);
router.patch('/doctors/:userId/deactivate', authenticate, authorize('admin'), deactivateDoctor);

export default router;
