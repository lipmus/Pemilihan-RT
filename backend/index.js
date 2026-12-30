import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, uploadDir } from './database.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import votingRoutes from './routes/voting.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5577;

const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json());
// PRD: tanpa log isi request / IP / kode
app.use((req, res, next) => { res.locals.now = Date.now(); next(); });
app.disable('etag');

// Foto calon (static)
app.use('/uploads', express.static(uploadDir, { fallthrough: false }));

// API
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', votingRoutes);

// Serve frontend build bila ada
const feDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(feDist)) {
  app.use(express.static(feDist));
  app.get(/^\/(?!api|uploads).*/, (req, res) => res.sendFile(path.join(feDist, 'index.html')));
}

app.use((err, req, res, next) => {
  // Log generic tanpa detail request (PRD: tanpa isi request di log)
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Terjadi kesalahan server' });
});

app.listen(PORT, () => {
  console.log(`Pemilihan RT backend jalan di :${PORT}`);
  if (!fs.existsSync(feDist)) {
    console.log(`Frontend dist belum ada (${feDist}) — jalankan "npm run build" di frontend`);
  }
});
