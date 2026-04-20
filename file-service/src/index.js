import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import pool from './config/db.js';
import createTables from './config/tables.js';
import filesRoutes from './files/files.routes.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

app.get('/files/health', (req, res) => {
  res.json({ service: 'file-service', status: 'running' });
});

app.use('/files', filesRoutes);

const PORT = process.env.PORT || 3005;

const start = async () => {
  try {
    await pool.connect();
    console.log('Connected to PostgreSQL ✅');
    await createTables();
    app.listen(PORT, () => {
      console.log(`File service running on port ${PORT} 🚀`);
    });
  } catch (error) {
    console.error('Failed to start file service ❌', error);
    process.exit(1);
  }
};

start();
