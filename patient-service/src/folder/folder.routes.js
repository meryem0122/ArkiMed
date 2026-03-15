import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  updateVitals,
  addAllergy, deleteAllergy,
  addDiagnosis, deleteDiagnosis,
  addPrescription, deletePrescription,
  addAppointment, deleteAppointment,
} from './folder.controller.js';

const router = Router();

// All folder write routes require authentication
// Patients can edit their own. Doctors can add records to approved folders.
router.put ('/:patientId/vitals',          authenticate, updateVitals);
router.post('/:patientId/allergies',       authenticate, addAllergy);
router.delete('/allergies/:id',            authenticate, deleteAllergy);
router.post('/:patientId/diagnoses',       authenticate, addDiagnosis);
router.delete('/diagnoses/:id',            authenticate, deleteDiagnosis);
router.post('/:patientId/prescriptions',   authenticate, addPrescription);
router.delete('/prescriptions/:id',        authenticate, deletePrescription);
router.post('/:patientId/appointments',    authenticate, addAppointment);
router.delete('/appointments/:id',         authenticate, deleteAppointment);

export default router;
