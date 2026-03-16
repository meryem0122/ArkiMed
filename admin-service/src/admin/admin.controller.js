import fetch from 'node-fetch';

const AUTH_SERVICE   = process.env.AUTH_SERVICE_URL   || 'http://auth-service:3000';
const DOCTOR_SERVICE = process.env.DOCTOR_SERVICE_URL || 'http://doctor-service:3002';

// ── Get all pending (unverified) doctors ─────────────────────────────
// Reads from auth-service — shows ALL registered doctors waiting for approval
// even before they create their profile in doctor-service
export const getPendingDoctors = async (req, res) => {
  try {
    const response = await fetch(`${AUTH_SERVICE}/auth/internal/pending-doctors`);
    const doctors = await response.json();
    res.status(200).json(doctors);
  } catch (error) {
    console.error('Get pending doctors error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Verify a doctor ──────────────────────────────────────────────────
// 1. Activates their account in auth-service (so they can log in)
// 2. Also marks them verified in doctor-service if profile exists
export const verifyDoctor = async (req, res) => {
  try {
    const { userId } = req.params;

    // Step 1: Activate in auth-service
    const authRes = await fetch(
      `${AUTH_SERVICE}/auth/internal/activate/${userId}`,
      { method: 'PATCH' }
    );

    if (!authRes.ok) {
      const err = await authRes.json();
      return res.status(authRes.status).json(err);
    }

    const activatedUser = await authRes.json();

    // Step 2: Mark verified in doctor-service if profile exists (best effort)
    try {
      await fetch(
        `${DOCTOR_SERVICE}/doctors/${userId}/verify`,
        {
          method: 'PATCH',
          headers: { Authorization: req.headers.authorization }
        }
      );
    } catch {
      // Profile doesn't exist yet — that's fine, doctor will create it after login
    }

    res.status(200).json({
      message: `Doctor account activated. They can now log in.`,
      user: activatedUser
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
        headers: { Authorization: req.headers.authorization }
      }
    );

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);

    res.status(200).json({ message: 'Doctor deactivated.', doctor: data.doctor });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
