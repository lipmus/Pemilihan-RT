import { Router } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import { db, uploadDir, tx as runTx } from '../database.js';
import { generateKode, hashKode } from '../utils.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const ext = file.originalname.toLowerCase().endsWith('.png') ? '.png' : '.jpg';
    cb(null, `calon_${crypto.randomBytes(8).toString('hex')}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Format harus JPG atau PNG'));
  }
});

const slugify = (s) => String(s).toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'event';

function getEvent(id) {
  return db.prepare('SELECT * FROM event WHERE id = ?').get(id);
}

// ---- EVENT ----

router.get('/events', (req, res) => {
  const rows = db.prepare(`
    SELECT e.*,
      (SELECT COUNT(*) FROM calon c WHERE c.event_id = e.id) AS jumlah_calon,
      (SELECT COUNT(*) FROM kode k WHERE k.event_id = e.id) AS jumlah_kode
    FROM event e ORDER BY e.id DESC`).all();
  res.json(rows);
});

router.post('/events', (req, res) => {
  const judul = (req.body.judul || '').trim();
  if (!judul) return res.status(400).json({ error: 'Judul event wajib diisi' });
  let slug = slugify(req.body.slug || judul);
  // pastikan slug unik
  let i = 1;
  while (db.prepare('SELECT 1 FROM event WHERE slug = ?').get(slug)) {
    slug = `${slugify(req.body.slug || judul)}-${++i}`;
  }
  const info = db.prepare('INSERT INTO event (judul, slug) VALUES (?, ?)').run(judul, slug);
  res.json(getEvent(info.lastInsertRowid));
});

router.put('/events/:id', (req, res) => {
  const e = getEvent(req.params.id);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  if (e.status === 'ditutup') return res.status(400).json({ error: 'Event sudah ditutup' });
  const judul = (req.body.judul ?? e.judul).trim();
  if (!judul) return res.status(400).json({ error: 'Judul tidak boleh kosong' });
  db.prepare('UPDATE event SET judul = ? WHERE id = ?').run(judul, e.id);
  res.json(getEvent(e.id));
});

// F8: buka / tutup (satu arah)
router.post('/events/:id/status', (req, res) => {
  const e = getEvent(req.params.id);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  const { status } = req.body;
  if (status === 'dibuka' && e.status === 'draft') {
    db.prepare("UPDATE event SET status = 'dibuka' WHERE id = ?").run(e.id);
  } else if (status === 'ditutup' && e.status === 'dibuka') {
    db.prepare("UPDATE event SET status = 'ditutup' WHERE id = ?").run(e.id);
  } else {
    return res.status(400).json({ error: 'Transisi status tidak valid (draft→dibuka→ditutup, tidak bisa balik)' });
  }
  res.json(getEvent(e.id));
});

router.delete('/events/:id', (req, res) => {
  const e = getEvent(req.params.id);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  if (e.status === 'dibuka') {
    return res.status(400).json({ error: 'Tutup voting dulu sebelum menghapus event' });
  }
  // Event selesai (ditutup) berisi hasil resmi -> wajib konfirmasi ketik HAPUS
  if (e.status === 'ditutup' && String(req.body?.konfirmasi || '').trim() !== 'HAPUS') {
    return res.status(400).json({ error: 'Ketik HAPUS untuk mengonfirmasi penghapusan event selesai' });
  }
  db.prepare('DELETE FROM event WHERE id = ?').run(e.id);
  res.json({ ok: true });
});

// ---- CALON (per event) ----

router.get('/events/:id/calon', (req, res) => {
  const rows = db.prepare('SELECT * FROM calon WHERE event_id = ? ORDER BY nomor_urut').all(req.params.id);
  res.json(rows);
});

router.post('/events/:id/calon', (req, res) => {
  const e = getEvent(req.params.id);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  if (e.status !== 'draft') return res.status(400).json({ error: 'Calon hanya bisa diubah selama Draft' });
  const { nama, resume } = req.body;
  if (!nama || !nama.trim()) return res.status(400).json({ error: 'Nama wajib diisi' });
  const max = db.prepare('SELECT MAX(nomor_urut) AS n FROM calon WHERE event_id = ?').get(e.id).n || 0;
  const info = db.prepare('INSERT INTO calon (event_id, nomor_urut, nama, resume) VALUES (?, ?, ?, ?)')
    .run(e.id, max + 1, nama.trim(), (resume || '').trim());
  res.json(db.prepare('SELECT * FROM calon WHERE id = ?').get(info.lastInsertRowid));
});

router.post('/calon/:id/foto', upload.single('foto'), (req, res) => {
  const c = db.prepare('SELECT * FROM calon WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Calon tidak ditemukan' });
  const e = getEvent(c.event_id);
  if (e.status !== 'draft') return res.status(400).json({ error: 'Foto hanya bisa diubah selama Draft' });
  if (!req.file) return res.status(400).json({ error: 'File foto tidak diterima' });
  db.prepare('UPDATE calon SET foto = ? WHERE id = ?').run(req.file.filename, c.id);
  res.json({ ok: true, foto: req.file.filename });
});

router.put('/calon/:id', (req, res) => {
  const c = db.prepare('SELECT * FROM calon WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Calon tidak ditemukan' });
  const e = getEvent(c.event_id);
  if (e.status !== 'draft') return res.status(400).json({ error: 'Calon hanya bisa diubah selama Draft' });
  const nama = (req.body.nama ?? c.nama).trim();
  const resume = (req.body.resume !== undefined ? req.body.resume : c.resume) || '';
  db.prepare('UPDATE calon SET nama = ?, resume = ? WHERE id = ?').run(nama, resume, c.id);
  res.json(db.prepare('SELECT * FROM calon WHERE id = ?').get(c.id));
});

router.delete('/calon/:id', (req, res) => {
  const c = db.prepare('SELECT * FROM calon WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Calon tidak ditemukan' });
  const e = getEvent(c.event_id);
  if (e.status !== 'draft') return res.status(400).json({ error: 'Calon hanya bisa diubah selama Draft' });
  db.prepare('DELETE FROM calon WHERE id = ?').run(c.id);
  const rows = db.prepare('SELECT id FROM calon WHERE event_id = ? ORDER BY nomor_urut').all(c.event_id);
  rows.forEach((r, i) => db.prepare('UPDATE calon SET nomor_urut = ? WHERE id = ?').run(i + 1, r.id));
  res.json({ ok: true });
});

// ---- KODE (per event) ----

// F5+F6: kode asli hanya dikembalikan SEKALI
router.post('/events/:id/kode/generate', (req, res) => {
  const e = getEvent(req.params.id);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  if (e.status === 'ditutup') return res.status(400).json({ error: 'Tidak bisa menambah kode setelah voting ditutup' });
  const jumlah = Math.min(Math.max(parseInt(req.body.jumlah) || 0, 1), 10000);
  const created = [];
  const insert = db.prepare('INSERT OR IGNORE INTO kode (event_id, hash_kode) VALUES (?, ?)');
  runTx(() => {
    while (created.length < jumlah) {
      const kode = generateKode();
      const info = insert.run(e.id, hashKode(kode));
      if (info.changes === 1) {
        db.prepare('UPDATE kode SET kode_plain = ? WHERE id = ?').run(kode, info.lastInsertRowid);
        created.push(kode);
      }
    }
  });
  res.json({ jumlah: created.length, kode: created });
});

// F11: ganti kode hilang
router.post('/events/:id/kode/ganti', (req, res) => {
  const e = getEvent(req.params.id);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  if (e.status === 'ditutup') return res.status(400).json({ error: 'Tidak bisa ganti kode setelah ditutup' });
  const h = hashKode(String(req.body.kode || '').trim());
  const r = runTx(() => {
    const oldRow = db.prepare('SELECT id, status, nama, no_wa FROM kode WHERE hash_kode = ? AND event_id = ?').get(h, e.id);
    if (!oldRow || oldRow.status !== 'belum') return { error: 'Kode tidak ditemukan atau sudah dipakai' };
    db.prepare("UPDATE kode SET status = 'dibatalkan' WHERE id = ?").run(oldRow.id);
    const baru = generateKode();
    const ninfo = db.prepare('INSERT INTO kode (event_id, hash_kode, kode_plain, nama, no_wa, dibuat_ganti) VALUES (?, ?, ?, ?, ?, ?)')
      .run(e.id, hashKode(baru), baru, oldRow.nama, oldRow.no_wa, oldRow.id);
    db.prepare('INSERT INTO kode_riwayat (kode_id, aksi, dibuat_ganti) VALUES (?, ?, ?)')
      .run(oldRow.id, 'dibatalkan', ninfo.lastInsertRowid);
    return { baru };
  });
  if (r.error) return res.status(400).json({ error: r.error });
  res.json({ ok: true, kode_baru: r.baru });
});

// Daftar kode (panel admin) — kode asli, status, nama, no WA
router.get('/events/:id/kode', (req, res) => {
  const rows = db.prepare(`
    SELECT k.id, k.kode_plain AS kode, k.status, k.nama, k.no_wa, k.created_at
    FROM kode k WHERE k.event_id = ? ORDER BY k.id DESC`).all(req.params.id);
  res.json(rows);
});

// Set nama/no WA per kode (ganti nama pemegang, bukan identitas suara)
router.patch('/kode/:id', (req, res) => {
  const k = db.prepare('SELECT * FROM kode WHERE id = ?').get(req.params.id);
  if (!k) return res.status(404).json({ error: 'Kode tidak ditemukan' });
  const nama = req.body.nama !== undefined ? String(req.body.nama).trim() : k.nama;
  const no_wa = req.body.no_wa !== undefined ? String(req.body.no_wa).trim() : k.no_wa;
  db.prepare('UPDATE kode SET nama = ?, no_wa = ? WHERE id = ?').run(nama || null, no_wa || null, k.id);
  res.json(db.prepare('SELECT id, kode_plain AS kode, status, nama, no_wa FROM kode WHERE id = ?').get(k.id));
});

router.get('/events/:id/kode/status', (req, res) => {
  const rows = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'belum' THEN 1 ELSE 0 END) AS belum,
      SUM(CASE WHEN status = 'terpakai' THEN 1 ELSE 0 END) AS terpakai,
      SUM(CASE WHEN status = 'dibatalkan' THEN 1 ELSE 0 END) AS dibatalkan
    FROM kode WHERE event_id = ?`).get(req.params.id);
  res.json(rows);
});

// F10: hasil — HANYA setelah ditutup
router.get('/events/:id/hasil', (req, res) => {
  const e = getEvent(req.params.id);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  if (e.status !== 'ditutup') return res.status(403).json({ error: 'Hasil baru tersedia setelah voting ditutup' });
  const calon = db.prepare('SELECT nomor_urut, nama, foto, resume, total_suara FROM calon WHERE event_id = ? ORDER BY nomor_urut').all(e.id);
  const total = calon.reduce((a, c) => a + c.total_suara, 0);
  res.json({
    total,
    calon: calon.map(c => ({ ...c, persen: total ? +(100 * c.total_suara / total).toFixed(1) : 0 }))
  });
});

export default router;
