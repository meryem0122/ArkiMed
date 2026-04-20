import pool from './db.js';

const createTables = async () => {
  try {

    // ── Lab results ──────────────────────────────────────────────────
    // Added by doctors during an approved session.
    // s3_key is the path inside the S3 bucket e.g. "lab-results/uuid.pdf"
    await pool.query(`
      CREATE TABLE IF NOT EXISTS lab_results (
        id            SERIAL PRIMARY KEY,
        patient_id    VARCHAR(20) NOT NULL,
        patient_user_id INTEGER NOT NULL,
        test_type     VARCHAR(200) NOT NULL,
        result_date   DATE NOT NULL,
        notes         TEXT,
        s3_key        VARCHAR(500) NOT NULL,
        file_name     VARCHAR(200) NOT NULL,
        file_size     INTEGER,
        uploaded_by   VARCHAR(150),
        doctor_user_id INTEGER,
        created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ── Patient documents ────────────────────────────────────────────
    // Uploaded by the patient themselves — their own scans, old records etc.
    await pool.query(`
      CREATE TABLE IF NOT EXISTS patient_documents (
        id            SERIAL PRIMARY KEY,
        patient_id    VARCHAR(20) NOT NULL,
        patient_user_id INTEGER NOT NULL,
        document_name VARCHAR(200) NOT NULL,
        document_type VARCHAR(100),
        s3_key        VARCHAR(500) NOT NULL,
        file_name     VARCHAR(200) NOT NULL,
        file_size     INTEGER,
        created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('File tables ready ✅');
  } catch (error) {
    console.error('Error creating tables ❌', error);
  }
};

export default createTables;
