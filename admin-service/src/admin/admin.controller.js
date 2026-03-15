import fetch from 'node-fetch';

const DOCTOR_SERVICE = process.env.DOCTOR_SERVICE_URL;

// ── Get all pending (unverified) doctors ─────────────────────────────
export const getPendingDoctors = async (req, res) => {
  try {
    // Delegate to doctor-service — it owns the doctor data
    const response = await fetch(
      `${DOCTOR_SERVICE}/doctors/pending`,
      {
        headers: {
          // Forward the admin's token so doctor-service can verify the role
          Authorization: req.headers.authorization
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    res.status(200).json(data);
  } catch (error) {
    console.error('Get pending doctors error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Verify a doctor ──────────────────────────────────────────────────
// This also needs to activate their account in auth-service (future enhancement)
// For now it updates the is_verified flag in doctor-service
export const verifyDoctor = async (req, res) => {
  try {
    const { userId } = req.params;

    const response = await fetch(
      `${DOCTOR_SERVICE}/doctors/${userId}/verify`,
      {
        method: 'PATCH',
        headers: {
          Authorization: req.headers.authorization
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    res.status(200).json({
      message: `Doctor ${userId} has been verified and can now log in.`,
      doctor: data.doctor
    });
  } catch (error) {
    console.error('Verify doctor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Deactivate a doctor ──────────────────────────────────────────────
export const deactivateDoctor = async (req, res) => {
  try {
    const { userId } = req.params;

    const response = await fetch(
      `${DOCTOR_SERVICE}/doctors/${userId}/deactivate`,
      {
        method: 'PATCH',
        headers: {
          Authorization: req.headers.authorization
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    res.status(200).json({
      message: `Doctor ${userId} has been deactivated.`,
      doctor: data.doctor
    });
  } catch (error) {
    console.error('Deactivate doctor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
