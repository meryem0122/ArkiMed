import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import {
  sendRequest,
  getMyRequests,
  approveRequest,
  denyRequest,
  revokeAccess,
  closeSession,
  getMyLog,
  checkAccess,
} from './access.controller.js';

const router = Router();

// ── Doctor routes ────────────────────────────────────────────────────
router.post('/request',          authenticate, authorize('doctor'),  sendRequest);
router.patch('/:id/close',       authenticate, authorize('doctor'),  closeSession);

// ── Patient routes ───────────────────────────────────────────────────
router.get('/requests',          authenticate, authorize('patient'), getMyRequests);
router.patch('/:id/approve',     authenticate, authorize('patient'), approveRequest);
router.patch('/:id/deny',        authenticate, authorize('patient'), denyRequest);
router.patch('/:id/revoke',      authenticate, authorize('patient'), revokeAccess);
router.get('/log',               authenticate, authorize('patient'), getMyLog);

// ── Internal route (service-to-service, no auth) ─────────────────────
router.get('/check/:doctorUserId/:patientPublicId', checkAccess);

export default router;
