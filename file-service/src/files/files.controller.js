import { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import s3, { BUCKET } from '../config/s3.js';
import pool from '../config/db.js';

// Allowed file types for security
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// ── 1. Get presigned upload URL (lab result) ─────────────────────────
// Doctor calls this to get a URL to upload directly to S3.
// Returns a presigned PUT URL valid for 5 minutes.
export const getLabResultUploadUrl = async (req, res) => {
  try {
    const { patient_id, test_type, result_date, notes, file_name, file_type, file_size } = req.body;

    if (!ALLOWED_TYPES.includes(file_type)) {
      return res.status(400).json({
        error: 'File type not allowed. Use PDF, JPEG, or PNG.'
      });
    }

    if (file_size > MAX_FILE_SIZE) {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }

    // Generate a unique S3 key — never use the original filename as the key
    // to avoid conflicts and path traversal attacks
    const s3Key = `lab-results/${patient_id}/${uuidv4()}-${file_name}`;

    // Generate presigned PUT URL — valid for 5 minutes
    const command = new PutObjectCommand({
      Bucket:      BUCKET,
      Key:         s3Key,
      ContentType: file_type,
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

    // Save metadata to database BEFORE the upload
    // s3_key is saved now so we can reference it even if the client crashes
    const result = await pool.query(
      `INSERT INTO lab_results
       (patient_id, patient_user_id, test_type, result_date, notes, s3_key, file_name, file_size, uploaded_by, doctor_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [patient_id, req.body.patient_user_id, test_type, result_date, notes,
       s3Key, file_name, file_size, req.body.uploaded_by, req.user.id]
    );

    res.status(200).json({
      upload_url: uploadUrl,     // frontend uploads directly to this URL
      s3_key:     s3Key,
      record_id:  result.rows[0].id,
      expires_in: 300,
    });

  } catch (error) {
    console.error('Get upload URL error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 2. Get presigned upload URL (patient document) ───────────────────
export const getDocumentUploadUrl = async (req, res) => {
  try {
    const { patient_id, document_name, document_type, file_name, file_type, file_size } = req.body;

    if (!ALLOWED_TYPES.includes(file_type)) {
      return res.status(400).json({ error: 'File type not allowed. Use PDF, JPEG, or PNG.' });
    }

    if (file_size > MAX_FILE_SIZE) {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }

    const s3Key = `patient-documents/${patient_id}/${uuidv4()}-${file_name}`;

    const command = new PutObjectCommand({
      Bucket:      BUCKET,
      Key:         s3Key,
      ContentType: file_type,
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

    const result = await pool.query(
      `INSERT INTO patient_documents
       (patient_id, patient_user_id, document_name, document_type, s3_key, file_name, file_size)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [patient_id, req.user.id, document_name, document_type, s3Key, file_name, file_size]
    );

    res.status(200).json({
      upload_url: uploadUrl,
      s3_key:     s3Key,
      record_id:  result.rows[0].id,
      expires_in: 300,
    });

  } catch (error) {
    console.error('Get document upload URL error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 3. Get presigned download URL ────────────────────────────────────
// Anyone with a valid token and the record ID can request a download URL.
// The URL expires after 15 minutes — no permanent public access.
export const getDownloadUrl = async (req, res) => {
  try {
    const { type, id } = req.params; // type = 'lab' or 'doc'

    let s3Key, fileName;

    if (type === 'lab') {
      const result = await pool.query(
        'SELECT s3_key, file_name FROM lab_results WHERE id = $1',
        [id]
      );
      if (result.rows.length === 0) return res.status(404).json({ error: 'File not found' });
      s3Key    = result.rows[0].s3_key;
      fileName = result.rows[0].file_name;
    } else {
      const result = await pool.query(
        'SELECT s3_key, file_name FROM patient_documents WHERE id = $1',
        [id]
      );
      if (result.rows.length === 0) return res.status(404).json({ error: 'File not found' });
      s3Key    = result.rows[0].s3_key;
      fileName = result.rows[0].file_name;
    }

    // Generate presigned GET URL — valid for 15 minutes
    const command = new GetObjectCommand({
      Bucket:                     BUCKET,
      Key:                        s3Key,
      ResponseContentDisposition: `inline; filename="${fileName}"`,
    });

    const downloadUrl = await getSignedUrl(s3, command, { expiresIn: 900 });

    res.status(200).json({ download_url: downloadUrl, expires_in: 900 });

  } catch (error) {
    console.error('Get download URL error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 4. Get all lab results for a patient ─────────────────────────────
export const getLabResults = async (req, res) => {
  try {
    const { patientId } = req.params;
    const result = await pool.query(
      'SELECT * FROM lab_results WHERE patient_id = $1 ORDER BY result_date DESC',
      [patientId]
    );
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 5. Get all documents for a patient ──────────────────────────────
export const getPatientDocuments = async (req, res) => {
  try {
    const { patientId } = req.params;
    const result = await pool.query(
      'SELECT * FROM patient_documents WHERE patient_id = $1 ORDER BY created_at DESC',
      [patientId]
    );
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 6. Delete a file ─────────────────────────────────────────────────
// Deletes from both S3 and the database.
export const deleteFile = async (req, res) => {
  try {
    const { type, id } = req.params;

    const table = type === 'lab' ? 'lab_results' : 'patient_documents';

    // Get the s3_key before deleting
    const result = await pool.query(
      `SELECT s3_key, patient_user_id FROM ${table} WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'File not found' });

    const { s3_key, patient_user_id } = result.rows[0];

    // Only the owner can delete their files
    if (patient_user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You can only delete your own files' });
    }

    // Delete from S3
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: s3_key }));

    // Delete from database
    await pool.query(`DELETE FROM ${table} WHERE id = $1`, [id]);

    res.status(200).json({ message: 'File deleted successfully' });

  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
