import pool from './db.js';

const createTables = async () => {
  try {

    // ── Doctors ─────────────────────────────────────────────────────
    // user_id links back to the users table in auth-service
    // is_verified is set to true only by an admin
    // license_number is unique — no two doctors can share one
    await pool.query(`
      CREATE TABLE IF NOT EXISTS doctors (
        id              SERIAL PRIMARY KEY,
        user_id         INTEGER UNIQUE NOT NULL,
        first_name      VARCHAR(100) NOT NULL,
        last_name       VARCHAR(100) NOT NULL,
        specialty       VARCHAR(150) NOT NULL,
        license_number  VARCHAR(100) UNIQUE NOT NULL,
        phone           VARCHAR(20),
        hospital        VARCHAR(200),
        is_verified     BOOLEAN DEFAULT false,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('Doctors table ready ✅');
  } catch (error) {
    console.error('Error creating tables ❌', error);
  }
};

export default createTables;
