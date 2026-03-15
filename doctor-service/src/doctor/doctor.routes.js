import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import {
  createProfile,
  getMyProfile,
  getDoctorByUserId,
  getPendingDoctors,
  verifyDoctor,
  deactivateDoctor,
} from './doctor.controller.js';

const router = Router();

// ── Doctor-facing routes (require doctor role) ───────────────────────
router.post('/',     authenticate, authorize('doctor'), createProfile);
router.get('/me',    authenticate, authorize('doctor'), getMyProfile);

// ── Admin-facing routes (require admin role) ─────────────────────────
router.get('/pending',              authenticate, authorize('admin'), getPendingDoctors);
router.patch('/:userId/verify',     authenticate, authorize('admin'), verifyDoctor);
router.patch('/:userId/deactivate', authenticate, authorize('admin'), deactivateDoctor);

// ── Internal route (no auth — service-to-service only) ───────────────
// Only reachable inside the Docker network, never exposed via nginx
router.get('/internal/:userId', getDoctorByUserId);

export default router;
