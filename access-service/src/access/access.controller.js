import pool from '../config/db.js';
import fetch from 'node-fetch';

const PATIENT_SERVICE = process.env.PATIENT_SERVICE_URL;
const DOCTOR_SERVICE  = process.env.DOCTOR_SERVICE_URL;

// ── Helper: log an access event ──────────────────────────────────────
const logEvent = async (requestId, doctorUserId, doctorName, patientUserId, patientPublicId, action, endedBy = null) => {
  await pool.query(
    `INSERT INTO access_log
     (request_id, doctor_user_id, doctor_name, patient_user_id, patient_public_id, action, ended_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [requestId, doctorUserId, doctorName, patientUserId, patientPublicId, action, endedBy]
  );
};

// ── Helper: auto-expire requests ─────────────────────────────────────
// Marks expired approved requests as 'expired' — called on every read
const expireStaleRequests = async () => {
  await pool.query(`
    UPDATE access_requests
    SET status = 'expired'
    WHERE status = 'approved'
      AND expires_at IS NOT NULL
      AND expires_at < NOW()
  `);
};

// ── 1. Doctor sends access request ──────────────────────────────────
export const sendRequest = async (req, res) => {
  try {
    const { patient_public_id } = req.body;
    const doctor_user_id = req.user.id;

    // Step 1: Verify doctor is verified
    const doctorRes = await fetch(
      `${DOCTOR_SERVICE}/doctors/internal/${doctor_user_id}`
    );
    if (!doctorRes.ok) {
      return res.status(404).json({ error: 'Doctor profile not found' });
    }
    const doctor = await doctorRes.json();

    if (!doctor.is_verified) {
      return res.status(403).json({
        error: 'Your account is not verified yet. Please wait for admin approval.'
      });
    }

    // Step 2: Verify patient exists
    const patientRes = await fetch(
      `${PATIENT_SERVICE}/patients/${patient_public_id}/exists`
    );
    if (!patientRes.ok) {
      return res.status(404).json({ error: `Patient ${patient_public_id} not found` });
    }
    const patient = await patientRes.json();

    // Step 3: Check for duplicate pending request
    const duplicate = await pool.query(
      `SELECT id FROM access_requests
       WHERE doctor_user_id = $1
         AND patient_user_id = $2
         AND status = 'pending'`,
      [doctor_user_id, patient.user_id]
    );
    if (duplicate.rows.length > 0) {
      return res.status(409).json({
        error: 'You already have a pending request for this patient'
      });
    }

    // Step 4: Check emergency access — if enabled, approve immediately
    if (patient.emergency_access) {
      const durationMinutes = 60;
      const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);

      const result = await pool.query(
        `INSERT INTO access_requests
         (doctor_user_id, patient_user_id, patient_public_id, doctor_name, status, duration_minutes, expires_at)
         VALUES ($1, $2, $3, $4, 'approved', $5, $6)
         RETURNING *`,
        [doctor_user_id, patient.user_id, patient_public_id,
         `Dr. ${doctor.first_name} ${doctor.last_name}`, durationMinutes, expiresAt]
      );

      await logEvent(
        result.rows[0].id, doctor_user_id,
        `Dr. ${doctor.first_name} ${doctor.last_name}`,
        patient.user_id, patient_public_id,
        'emergency_access_granted'
      );

      return res.status(201).json({
        message: 'Emergency access granted automatically.',
        request: result.rows[0]
      });
    }

    // Step 5: Normal flow — create pending request
    const doctor_name = `Dr. ${doctor.first_name} ${doctor.last_name}`;

    const result = await pool.query(
      `INSERT INTO access_requests
       (doctor_user_id, patient_user_id, patient_public_id, doctor_name)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [doctor_user_id, patient.user_id, patient_public_id, doctor_name]
    );

    res.status(201).json({
      message: 'Access request sent. Waiting for patient approval.',
      request: result.rows[0]
    });

  } catch (error) {
    console.error('Send request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 2. Patient sees their pending requests ───────────────────────────
export const getMyRequests = async (req, res) => {
  try {
    await expireStaleRequests();

    const result = await pool.query(
      `SELECT * FROM access_requests
       WHERE patient_user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 3. Patient approves a request ────────────────────────────────────
// duration_minutes: 30, 60, or 120
export const approveRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { duration_minutes } = req.body;

    if (![30, 60, 120].includes(Number(duration_minutes))) {
      return res.status(400).json({
        error: 'Duration must be 30, 60, or 120 minutes'
      });
    }

    // Confirm this request belongs to the current patient
    const requestResult = await pool.query(
      'SELECT * FROM access_requests WHERE id = $1 AND patient_user_id = $2',
      [id, req.user.id]
    );
    if (requestResult.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const request = requestResult.rows[0];

    if (request.status !== 'pending') {
      return res.status(400).json({
        error: `Cannot approve a request with status: ${request.status}`
      });
    }

    const expiresAt = new Date(Date.now() + duration_minutes * 60 * 1000);

    const result = await pool.query(
      `UPDATE access_requests
       SET status = 'approved', duration_minutes = $1, expires_at = $2
       WHERE id = $3
       RETURNING *`,
      [duration_minutes, expiresAt, id]
    );

    await logEvent(
      id, request.doctor_user_id, request.doctor_name,
      req.user.id, request.patient_public_id,
      'access_approved', 'patient'
    );

    res.status(200).json({
      message: `Access approved for ${duration_minutes} minutes`,
      request: result.rows[0]
    });

  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 4. Patient denies a request ──────────────────────────────────────
export const denyRequest = async (req, res) => {
  try {
    const { id } = req.params;

    const requestResult = await pool.query(
      'SELECT * FROM access_requests WHERE id = $1 AND patient_user_id = $2',
      [id, req.user.id]
    );
    if (requestResult.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (requestResult.rows[0].status !== 'pending') {
      return res.status(400).json({ error: 'Can only deny pending requests' });
    }

    await pool.query(
      "UPDATE access_requests SET status = 'denied' WHERE id = $1",
      [id]
    );

    res.status(200).json({ message: 'Request denied' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 5. Patient revokes active access ────────────────────────────────
export const revokeAccess = async (req, res) => {
  try {
    const { id } = req.params;

    const requestResult = await pool.query(
      'SELECT * FROM access_requests WHERE id = $1 AND patient_user_id = $2',
      [id, req.user.id]
    );
    if (requestResult.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (requestResult.rows[0].status !== 'approved') {
      return res.status(400).json({ error: 'Can only revoke approved access' });
    }

    const request = requestResult.rows[0];

    await pool.query(
      "UPDATE access_requests SET status = 'revoked' WHERE id = $1",
      [id]
    );

    await logEvent(
      id, request.doctor_user_id, request.doctor_name,
      req.user.id, request.patient_public_id,
      'access_revoked', 'patient'
    );

    res.status(200).json({ message: 'Access revoked successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 6. Doctor closes their own session ───────────────────────────────
export const closeSession = async (req, res) => {
  try {
    const { id } = req.params;

    const requestResult = await pool.query(
      'SELECT * FROM access_requests WHERE id = $1 AND doctor_user_id = $2',
      [id, req.user.id]
    );
    if (requestResult.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (requestResult.rows[0].status !== 'approved') {
      return res.status(400).json({ error: 'No active session to close' });
    }

    const request = requestResult.rows[0];

    await pool.query(
      "UPDATE access_requests SET status = 'closed' WHERE id = $1",
      [id]
    );

    await logEvent(
      id, req.user.id, request.doctor_name,
      request.patient_user_id, request.patient_public_id,
      'session_closed', 'doctor'
    );

    res.status(200).json({ message: 'Session closed' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 7. Patient views their access log ────────────────────────────────
export const getMyLog = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM access_log
       WHERE patient_user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── 8. Check if doctor has active access to a patient (internal) ─────
export const checkAccess = async (req, res) => {
  try {
    await expireStaleRequests();

    const { doctorUserId, patientPublicId } = req.params;

    const result = await pool.query(
      `SELECT * FROM access_requests
       WHERE doctor_user_id = $1
         AND patient_public_id = $2
         AND status = 'approved'
         AND expires_at > NOW()`,
      [doctorUserId, patientPublicId]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({ hasAccess: false });
    }

    res.status(200).json({ hasAccess: true, request: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
