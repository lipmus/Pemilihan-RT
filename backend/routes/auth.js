import { Router } from 'express';
import { db } from '../database.js';
import { createToken, hashPassword, verifyPassword } from '../auth.js';
import { checkRateLimit } from '../utils.js';

const router = Router();

// Setup admin pertama (hanya jika belum ada akun)
router.post('/setup', (req, res) => {
  const existing = db.prepare('SELECT COUNT(*) AS n FROM admin').get().n;
  if (existing > 0) return res.status(400).json({ error: 'Admin sudah ada' });
  const { username, password } = req.body;
  if (!username || !password || password.length < 6) {
    return res.status(400).json({ error: 'Username dan password minimal 6 karakter wajib' });
  }
  db.prepare('INSERT INTO admin (username, password_hash) VALUES (?, ?)').run(username.trim().toLowerCase(), hashPassword(password));
  res.json({ ok: true });
});

// F1: Login admin
router.post('/login', (req, res) => {
  if (!checkRateLimit(req.ip)) return res.status(429).json({ error: 'Terlalu banyak percobaan login' });
  const { username, password } = req.body;
  const admin = db.prepare('SELECT * FROM admin WHERE username = ?').get(String(username || '').trim().toLowerCase());
  if (!admin || !verifyPassword(String(password || ''), admin.password_hash)) {
    return res.status(401).json({ error: 'Username atau password salah' });
  }
  res.json({ token: createToken(admin.id) });
});

export default router;
