import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import pool from './config/db.js';
import createTables from './config/tables.js';
import doctorRoutes from './doctor/doctor.routes.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

app.get('/health', (req, res) => {
  res.json({ service: 'doctor-service', status: 'running' });
});

app.use('/doctors', doctorRoutes);

const PORT = process.env.PORT || 3002;

const start = async () => {
  try {
    await pool.connect();
    console.log('Connected to PostgreSQL ✅');
    await createTables();
    app.listen(PORT, () => {
      console.log(`Doctor service running on port ${PORT} 🚀`);
    });
  } catch (error) {
    console.error('Failed to start doctor service ❌', error);
    process.exit(1);
  }
};

start();
