import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import {
  createProfile,
  getMyProfile,
  getFolder,
  getPatientByPublicId,
  toggleEmergencyAccess,
} from './patient.controller.js';

const router = Router();

// ── Profile ──────────────────────────────────────────────────────────
router.post('/',         authenticate, authorize('patient'), createProfile);
router.get('/me',        authenticate, authorize('patient'), getMyProfile);
router.patch('/me/emergency', authenticate, authorize('patient'), toggleEmergencyAccess);

// ── Folder (patient sees own, doctor sees approved) ──────────────────
router.get('/:patientId/folder', authenticate, getFolder);

// ── Internal route used by other services ───────────────────────────
// No auth needed here — only called service-to-service inside Docker network
router.get('/:patientId/exists', getPatientByPublicId);

export default router;
