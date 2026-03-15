import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import pool from './config/db.js';
import createTables from './config/tables.js';
import patientRoutes from './patient/patient.routes.js';
import folderRoutes from './folder/folder.routes.js';

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());

app.get('/health', (req, res) => {
  res.json({ service: 'patient-service', status: 'running' });
});

app.use('/patients', patientRoutes);
app.use('/patients', folderRoutes);

const PORT = process.env.PORT || 3001;

const start = async () => {
  try {
    await pool.connect();
    console.log('Connected to PostgreSQL ✅');
    await createTables();
    app.listen(PORT, () => {
      console.log(`Patient service running on port ${PORT} 🚀`);
    });
  } catch (error) {
    console.error('Failed to start patient service ❌', error);
    process.exit(1);
  }
};

start();
