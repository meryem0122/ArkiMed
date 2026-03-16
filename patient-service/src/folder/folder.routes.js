import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { requirePatientOwnership, requireDoctorAccess } from '../middleware/ownership.middleware.js';
import {
  updateVitals,
  addAllergy, deleteAllergy,
  addDiagnosis, deleteDiagnosis,
  addPrescription, deletePrescription,
  addAppointment, deleteAppointment,
} from './folder.controller.js';

const router = Router();

// ── Patient-only routes ──────────────────────────────────────────────
// Patient can only edit their OWN folder (requirePatientOwnership enforces this)

router.put('/:patientId/vitals',
  authenticate,
  authorize('patient'),
  requirePatientOwnership,
  updateVitals
);

router.post('/:patientId/allergies',
  authenticate,
  authorize('patient'),
  requirePatientOwnership,
  addAllergy
);

router.delete('/allergies/:id',
  authenticate,
  authorize('patient'),
  deleteAllergy
);

// ── Doctor-only routes ───────────────────────────────────────────────
// Doctor can only write to a folder if they have an active approved session

router.post('/:patientId/diagnoses',
  authenticate,
  authorize('doctor'),
  requireDoctorAccess,
  addDiagnosis
);

router.delete('/diagnoses/:id',
  authenticate,
  authorize('doctor'),
  deleteDiagnosis
);

router.post('/:patientId/prescriptions',
  authenticate,
  authorize('doctor'),
  requireDoctorAccess,
  addPrescription
);

router.delete('/prescriptions/:id',
  authenticate,
  authorize('doctor'),
  deletePrescription
);

router.post('/:patientId/appointments',
  authenticate,
  authorize('doctor'),
  requireDoctorAccess,
  addAppointment
);

router.delete('/appointments/:id',
  authenticate,
  authorize('doctor'),
  deleteAppointment
);

export default router;
