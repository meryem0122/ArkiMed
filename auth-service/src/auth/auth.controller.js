import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const SALT_ROUNDS = 12;

// ── Register ────────────────────────────────────────────────────────
export const register = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Validate role — admin accounts cannot be self-registered
    if (!['patient', 'doctor'].includes(role)) {
      return res.status(400).json({ error: 'Role must be patient or doctor' });
    }

    // Check email is not already taken
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash the password before storing
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Doctors start inactive until admin verifies them
    const isActive = role === 'patient' ? true : false;

    const result = await pool.query(
      `INSERT INTO users (email, password, role, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, role, is_active, created_at`,
      [email, hashedPassword, role, isActive]
    );

    const user = result.rows[0];

    res.status(201).json({
      message: role === 'doctor'
        ? 'Doctor account created. Awaiting admin verification.'
        : 'Account created successfully.',
      user: {
        id:        user.id,
        email:     user.email,
        role:      user.role,
        is_active: user.is_active,
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Login ────────────────────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Check password
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Block inactive accounts (unverified doctors)
    if (!user.is_active) {
      return res.status(403).json({
        error: 'Account not yet activated. Awaiting admin verification.'
      });
    }

    // Generate JWT — doctors get shorter expiry (8h), patients get 24h
    const expiresIn = user.role === 'doctor'
      ? process.env.JWT_DOCTOR_EXPIRES_IN
      : process.env.JWT_EXPIRES_IN;

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn }
    );

    res.status(200).json({
      token,
      user: {
        id:    user.id,
        email: user.email,
        role:  user.role,
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Get current user (from token) ─────────────────────────────────
export const getMe = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, role, is_active, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Get pending (inactive) doctor accounts (internal) ────────────
export const getPendingDoctors = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, email, role, is_active, created_at
       FROM users
       WHERE role = 'doctor' AND is_active = false
       ORDER BY created_at ASC`
    );
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ── Activate a doctor account (internal — called by admin-service) ─
export const activateDoctor = async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      `UPDATE users SET is_active = true
       WHERE id = $1 AND role = 'doctor'
       RETURNING id, email, role, is_active`,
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
