import pool from '../config/db.js';

// Verifies that the logged-in patient actually owns the folder
// they're trying to modify. Compares req.user.id with the folder's user_id.
// Must come after authenticate middleware.
export const requirePatientOwnership = async (req, res, next) => {
  try {
    const { patientId } = req.params; // public ID e.g. ARK-2026-00001

    const result = await pool.query(
      'SELECT user_id FROM patients WHERE patient_id = $1',
      [patientId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    if (result.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        error: 'You can only edit your own medical folder'
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Verifies that the logged-in doctor has an active approved access session
// for the patient they're trying to write to.
// Calls the access-service internally — no auth needed since it's inside Docker network.
export const requireDoctorAccess = async (req, res, next) => {
  try {
    const { patientId } = req.params; // public patient ID
    const doctorUserId = req.user.id;

    const ACCESS_SERVICE = process.env.ACCESS_SERVICE_URL || 'http://access-service:3003';

    const response = await fetch(
      `${ACCESS_SERVICE}/access/check/${doctorUserId}/${patientId}`
    );

    if (!response.ok) {
      return res.status(403).json({
        error: 'You do not have active access to this patient\'s folder. Request access first.'
      });
    }

    const data = await response.json();

    if (!data.hasAccess) {
      return res.status(403).json({
        error: 'Access denied or session expired'
      });
    }

    next();
  } catch (error) {
    console.error('requireDoctorAccess error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
