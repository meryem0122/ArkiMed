import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import pool from './config/db.js';
import createTables from './config/tables.js';
import authRoutes from './auth/auth.routes.js';

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());

// Health check
app.get('/health', (req, res) => {
  res.json({ service: 'auth-service', status: 'running' });
});

// Routes
app.use('/auth', authRoutes);

const PORT = process.env.PORT || 3000;

const start = async () => {
  try {
    await pool.connect();
    console.log('Connected to PostgreSQL ✅');
    await createTables();
    app.listen(PORT, () => {
      console.log(`Auth service running on port ${PORT} 🚀`);
    });
  } catch (error) {
    console.error('Failed to start auth service ❌', error);
    process.exit(1);
  }
};

start();
