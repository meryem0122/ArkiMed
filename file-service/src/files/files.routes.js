import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import {
  getLabResultUploadUrl,
  getDocumentUploadUrl,
  getDownloadUrl,
  getLabResults,
  getPatientDocuments,
  deleteFile,
} from './files.controller.js';

const router = Router();

// ── Doctor routes ────────────────────────────────────────────────────
// Doctor uploads a lab result during an approved session
router.post('/lab-results/upload-url',
  authenticate,
  authorize('doctor'),
  getLabResultUploadUrl
);

// ── Patient routes ───────────────────────────────────────────────────
// Patient uploads their own document
router.post('/documents/upload-url',
  authenticate,
  authorize('patient'),
  getDocumentUploadUrl
);

// ── Shared routes (patient + doctor) ─────────────────────────────────
// Get all lab results for a patient
router.get('/lab-results/:patientId',
  authenticate,
  getLabResults
);

// Get all documents for a patient
router.get('/documents/:patientId',
  authenticate,
  getPatientDocuments
);

// Get a presigned download URL for any file
router.get('/download/:type/:id',
  authenticate,
  getDownloadUrl
);

// Delete a file
router.delete('/:type/:id',
  authenticate,
  deleteFile
);

export default router;
