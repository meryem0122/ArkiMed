import pool from './db.js';

const createTables = async () => {
  try {

    // ── Access requests ──────────────────────────────────────────────
    // Tracks every request a doctor makes to access a patient's folder.
    // status flow: pending → approved | denied
    // expires_at is set when patient approves, based on chosen duration
    await pool.query(`
      CREATE TABLE IF NOT EXISTS access_requests (
        id              SERIAL PRIMARY KEY,
        doctor_user_id  INTEGER NOT NULL,
        patient_user_id INTEGER NOT NULL,
        patient_public_id VARCHAR(20) NOT NULL,
        doctor_name     VARCHAR(200),
        status          VARCHAR(20) DEFAULT 'pending'
                        CHECK (status IN ('pending', 'approved', 'denied', 'expired', 'revoked', 'closed')),
        duration_minutes INTEGER,
        expires_at      TIMESTAMP,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        -- A doctor can only have one active/pending request per patient at a time
        UNIQUE (doctor_user_id, patient_user_id, status)
      );
    `);

    // ── Access log ───────────────────────────────────────────────────
    // Immutable audit trail. Every access event is recorded here.
    // Patients can see who accessed their folder and when.
    await pool.query(`
      CREATE TABLE IF NOT EXISTS access_log (
        id              SERIAL PRIMARY KEY,
        request_id      INTEGER NOT NULL REFERENCES access_requests(id),
        doctor_user_id  INTEGER NOT NULL,
        doctor_name     VARCHAR(200),
        patient_user_id INTEGER NOT NULL,
        patient_public_id VARCHAR(20) NOT NULL,
        action          VARCHAR(50) NOT NULL,
        ended_by        VARCHAR(20),
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('Access tables ready ✅');
  } catch (error) {
    console.error('Error creating tables ❌', error);
  }
};

export default createTables;
