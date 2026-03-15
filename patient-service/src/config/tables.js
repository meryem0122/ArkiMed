import pool from './db.js';

const createTables = async () => {
  try {

    // ── Patients ────────────────────────────────────────────────────
    // One row per patient. patient_id is the public-facing unique ID (e.g. ARK-2026-00142)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS patients (
        id                    SERIAL PRIMARY KEY,
        user_id               INTEGER UNIQUE NOT NULL,
        patient_id            VARCHAR(20) UNIQUE NOT NULL,
        first_name            VARCHAR(100) NOT NULL,
        last_name             VARCHAR(100) NOT NULL,
        date_of_birth         DATE,
        gender                VARCHAR(10),
        phone                 VARCHAR(20),
        emergency_access      BOOLEAN DEFAULT false,
        created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ── Vitals ──────────────────────────────────────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vitals (
        id              SERIAL PRIMARY KEY,
        patient_id      INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
        blood_type      VARCHAR(5),
        height_cm       NUMERIC(5,1),
        weight_kg       NUMERIC(5,1),
        blood_pressure  VARCHAR(20),
        updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ── Allergies ────────────────────────────────────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS allergies (
        id              SERIAL PRIMARY KEY,
        patient_id      INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
        allergen        VARCHAR(150) NOT NULL,
        severity        VARCHAR(20) CHECK (severity IN ('mild', 'moderate', 'severe')),
        notes           TEXT,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ── Diagnoses ────────────────────────────────────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS diagnoses (
        id              SERIAL PRIMARY KEY,
        patient_id      INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
        condition_name  VARCHAR(200) NOT NULL,
        notes           TEXT,
        diagnosed_by    VARCHAR(150),
        diagnosed_at    DATE NOT NULL DEFAULT CURRENT_DATE,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ── Prescriptions ────────────────────────────────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS prescriptions (
        id              SERIAL PRIMARY KEY,
        patient_id      INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
        medication      VARCHAR(200) NOT NULL,
        dosage          VARCHAR(100),
        duration        VARCHAR(100),
        prescribed_by   VARCHAR(150),
        prescribed_at   DATE NOT NULL DEFAULT CURRENT_DATE,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ── Appointments ─────────────────────────────────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS appointments (
        id              SERIAL PRIMARY KEY,
        patient_id      INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
        doctor_name     VARCHAR(150) NOT NULL,
        specialty       VARCHAR(100),
        appointment_date TIMESTAMP NOT NULL,
        notes           TEXT,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('All patient tables ready ✅');
  } catch (error) {
    console.error('Error creating tables ❌', error);
  }
};

export default createTables;
