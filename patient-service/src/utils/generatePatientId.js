import pool from '../config/db.js';

// Generates a unique patient ID: ARK-YYYY-NNNNN
// e.g. ARK-2026-00001, ARK-2026-00142
export const generatePatientId = async () => {
  const year = new Date().getFullYear();

  // Count existing patients this year to generate a sequential number
  const result = await pool.query(
    `SELECT COUNT(*) FROM patients WHERE patient_id LIKE $1`,
    [`ARK-${year}-%`]
  );

  const count = parseInt(result.rows[0].count) + 1;
  const padded = String(count).padStart(5, '0');

  return `ARK-${year}-${padded}`;
};
