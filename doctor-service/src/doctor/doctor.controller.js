import pool from '../config/db.js';

// ── Create doctor profile ────────────────────────────────────────────
// Called by the doctor right after registering via auth-service
export const createProfile = async (req, res) => {
  try {
    const { first_name, last_name, specialty, license_number, phone, hospital } = req.body;
    const user_id = req.user.id;

    // One profile per user
    const existing = await pool.query(
      'SELECT id FROM doctors WHERE user_id = $1',
      [user_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Profile already exists' });
    }

    // Check license number is not already registered
    const licenseCheck = await pool.query(
      'SELECT id FROM doctors WHERE license_number = $1',
      [license_number]
    );
    if (licenseCheck.rows.length > 0) {
      return res.status(409).json({ error: 'License number already registered' });
    }

    const result = await pool.query(
      `INSERT INTO doctors (user_id, first_name, last_name, specialty, license_number, phone, hospital)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [user_id, first_name, last_name, specialty, license_number, phone, hospital]
    );

    res.status(201).json({
      message: 'Doctor profile created. Awaiting admin verification.',
      doctor: result.rows[0]
    });

  } catch (error) {
    console.error('Create doctor profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Get own profile ──────────────────────────────────────────────────
export const getMyProfile = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM doctors WHERE user_id = $1',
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

// ── Get doctor by user_id (internal — used by access-service) ────────
// No auth required — only reachable inside Docker network
export const getDoctorByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      'SELECT id, user_id, first_name, last_name, specialty, license_number, is_verified FROM doctors WHERE user_id = $1',
      [userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Doctor not found' });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Get all unverified doctors (admin only) ──────────────────────────
export const getPendingDoctors = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM doctors WHERE is_verified = false ORDER BY created_at ASC'
    );
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Verify a doctor (admin only — called by admin-service internally) ─
export const verifyDoctor = async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `UPDATE doctors SET is_verified = true
       WHERE user_id = $1
       RETURNING id, user_id, first_name, last_name, specialty, is_verified`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.status(200).json({
      message: 'Doctor verified successfully',
      doctor: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Deactivate a doctor (admin only) ────────────────────────────────
export const deactivateDoctor = async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `UPDATE doctors SET is_verified = false
       WHERE user_id = $1
       RETURNING id, user_id, first_name, last_name, is_verified`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.status(200).json({
      message: 'Doctor deactivated',
      doctor: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
