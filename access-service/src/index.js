import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import pool from './config/db.js';
import createTables from './config/tables.js';
import accessRoutes from './access/access.routes.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

app.get('/health', (req, res) => {
  res.json({ service: 'access-service', status: 'running' });
});

app.use('/access', accessRoutes);

const PORT = process.env.PORT || 3003;

const start = async () => {
  try {
    await pool.connect();
    console.log('Connected to PostgreSQL ✅');
    await createTables();
    app.listen(PORT, () => {
      console.log(`Access service running on port ${PORT} 🚀`);
    });
  } catch (error) {
    console.error('Failed to start access service ❌', error);
    process.exit(1);
  }
};

start();
