import pool from '../config/db.js';

// Helper: get internal patient id from user_id or public patient_id
const getPatientInternalId = async (publicPatientId) => {
  const result = await pool.query(
    'SELECT id FROM patients WHERE patient_id = $1',
    [publicPatientId]
  );
  return result.rows[0]?.id || null;
};

// ══ VITALS ══════════════════════════════════════════════════════════

export const updateVitals = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { blood_type, height_cm, weight_kg, blood_pressure } = req.body;

    const internalId = await getPatientInternalId(patientId);
    if (!internalId) return res.status(404).json({ error: 'Patient not found' });

    const result = await pool.query(
      `UPDATE vitals
       SET blood_type = $1, height_cm = $2, weight_kg = $3,
           blood_pressure = $4, updated_at = CURRENT_TIMESTAMP
       WHERE patient_id = $5
       RETURNING *`,
      [blood_type, height_cm, weight_kg, blood_pressure, internalId]
    );

    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ══ ALLERGIES ═══════════════════════════════════════════════════════

export const addAllergy = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { allergen, severity, notes } = req.body;

    const internalId = await getPatientInternalId(patientId);
    if (!internalId) return res.status(404).json({ error: 'Patient not found' });

    const result = await pool.query(
      `INSERT INTO allergies (patient_id, allergen, severity, notes)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [internalId, allergen, severity, notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAllergy = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM allergies WHERE id = $1', [id]);
    res.status(200).json({ message: 'Allergy removed' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ══ DIAGNOSES ════════════════════════════════════════════════════════

export const addDiagnosis = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { condition_name, notes, diagnosed_by, diagnosed_at } = req.body;

    const internalId = await getPatientInternalId(patientId);
    if (!internalId) return res.status(404).json({ error: 'Patient not found' });

    const result = await pool.query(
      `INSERT INTO diagnoses (patient_id, condition_name, notes, diagnosed_by, diagnosed_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [internalId, condition_name, notes, diagnosed_by, diagnosed_at || new Date()]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteDiagnosis = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM diagnoses WHERE id = $1', [id]);
    res.status(200).json({ message: 'Diagnosis removed' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ══ PRESCRIPTIONS ════════════════════════════════════════════════════

export const addPrescription = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { medication, dosage, duration, prescribed_by, prescribed_at } = req.body;

    const internalId = await getPatientInternalId(patientId);
    if (!internalId) return res.status(404).json({ error: 'Patient not found' });

    const result = await pool.query(
      `INSERT INTO prescriptions (patient_id, medication, dosage, duration, prescribed_by, prescribed_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [internalId, medication, dosage, duration, prescribed_by, prescribed_at || new Date()]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deletePrescription = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM prescriptions WHERE id = $1', [id]);
    res.status(200).json({ message: 'Prescription removed' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ══ APPOINTMENTS ═════════════════════════════════════════════════════

export const addAppointment = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { doctor_name, specialty, appointment_date, notes } = req.body;

    const internalId = await getPatientInternalId(patientId);
    if (!internalId) return res.status(404).json({ error: 'Patient not found' });

    const result = await pool.query(
      `INSERT INTO appointments (patient_id, doctor_name, specialty, appointment_date, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [internalId, doctor_name, specialty, appointment_date, notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM appointments WHERE id = $1', [id]);
    res.status(200).json({ message: 'Appointment removed' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
