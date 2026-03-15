import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import pool from './config/db.js';
import adminRoutes from './admin/admin.routes.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

app.get('/health', (req, res) => {
  res.json({ service: 'admin-service', status: 'running' });
});

app.use('/admin', adminRoutes);

const PORT = process.env.PORT || 3004;

const start = async () => {
  try {
    await pool.connect();
    console.log('Connected to PostgreSQL ✅');
    app.listen(PORT, () => {
      console.log(`Admin service running on port ${PORT} 🚀`);
    });
  } catch (error) {
    console.error('Failed to start admin service ❌', error);
    process.exit(1);
  }
};

start();
