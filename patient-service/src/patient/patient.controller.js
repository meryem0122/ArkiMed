import pool from '../config/db.js';
import { generatePatientId } from '../utils/generatePatientId.js';

// ── Create patient profile ──────────────────────────────────────────
// Called right after registration. Creates the profile + empty vitals row.
export const createProfile = async (req, res) => {
  try {
    const { first_name, last_name, date_of_birth, gender, phone } = req.body;
    const user_id = req.user.id;

    // One profile per user
    const existing = await pool.query(
      'SELECT id FROM patients WHERE user_id = $1',
      [user_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Profile already exists' });
    }

    const patient_id = await generatePatientId();

    const result = await pool.query(
      `INSERT INTO patients (user_id, patient_id, first_name, last_name, date_of_birth, gender, phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [user_id, patient_id, first_name, last_name, date_of_birth, gender, phone]
    );

    const patient = result.rows[0];

    // Create an empty vitals row for this patient
    await pool.query(
      'INSERT INTO vitals (patient_id) VALUES ($1)',
      [patient.id]
    );

    res.status(201).json({
      message: 'Profile created successfully',
      patient_id: patient.patient_id,
      profile: patient
    });

  } catch (error) {
    console.error('Create profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Get own profile ─────────────────────────────────────────────────
export const getMyProfile = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM patients WHERE user_id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found. Please complete your profile.' });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Get full folder (patient sees own, doctor sees approved) ────────
export const getFolder = async (req, res) => {
  try {
    const { patientId } = req.params; // public patient_id e.g. ARK-2026-00001

    const patientResult = await pool.query(
      'SELECT * FROM patients WHERE patient_id = $1',
      [patientId]
    );
    if (patientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const patient = patientResult.rows[0];

    // Authorization check:
    // - A patient can only see their own folder
    // - A doctor can see it only if they have approved access (checked via header set by access-service middleware)
    if (req.user.role === 'patient' && req.user.id !== patient.user_id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Fetch all sections in parallel for performance
    const [vitals, allergies, diagnoses, prescriptions, appointments] = await Promise.all([
      pool.query('SELECT * FROM vitals WHERE patient_id = $1', [patient.id]),
      pool.query('SELECT * FROM allergies WHERE patient_id = $1 ORDER BY created_at DESC', [patient.id]),
      pool.query('SELECT * FROM diagnoses WHERE patient_id = $1 ORDER BY diagnosed_at DESC', [patient.id]),
      pool.query('SELECT * FROM prescriptions WHERE patient_id = $1 ORDER BY prescribed_at DESC', [patient.id]),
      pool.query('SELECT * FROM appointments WHERE patient_id = $1 ORDER BY appointment_date DESC', [patient.id]),
    ]);

    res.status(200).json({
      profile: {
        patient_id:       patient.patient_id,
        first_name:       patient.first_name,
        last_name:        patient.last_name,
        date_of_birth:    patient.date_of_birth,
        gender:           patient.gender,
        phone:            patient.phone,
        emergency_access: patient.emergency_access,
      },
      folder: {
        vitals:        vitals.rows[0] || null,
        allergies:     allergies.rows,
        diagnoses:     diagnoses.rows,
        prescriptions: prescriptions.rows,
        appointments:  appointments.rows,
      }
    });

  } catch (error) {
    console.error('Get folder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Get patient by public ID (used by access-service to verify patient exists) ──
export const getPatientByPublicId = async (req, res) => {
  try {
    const { patientId } = req.params;
    const result = await pool.query(
      'SELECT id, patient_id, first_name, last_name, emergency_access, user_id FROM patients WHERE patient_id = $1',
      [patientId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Toggle emergency access ─────────────────────────────────────────
export const toggleEmergencyAccess = async (req, res) => {
  try {
    const { enabled } = req.body;

    const result = await pool.query(
      `UPDATE patients SET emergency_access = $1
       WHERE user_id = $2 RETURNING patient_id, emergency_access`,
      [enabled, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.status(200).json({
      message: `Emergency access ${enabled ? 'enabled' : 'disabled'}`,
      emergency_access: result.rows[0].emergency_access
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
