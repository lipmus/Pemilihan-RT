import { Router } from 'express';
import { db, tx as runTx } from '../database.js';
import { hashKode, checkRateLimit, resetRateLimit } from '../utils.js';

const router = Router();

const getEventBySlug = (slug) => db.prepare('SELECT id, judul, slug, status FROM event WHERE slug = ?').get(slug);

// Event aktif untuk homepage (dibuka > terbaru)
router.get('/current', (req, res) => {
  const ev = db.prepare(`
    SELECT id, judul, slug, status FROM event
    ORDER BY CASE status WHEN 'dibuka' THEN 0 WHEN 'draft' THEN 2 ELSE 1 END, id DESC
    LIMIT 1`).get();
  if (!ev) return res.status(404).json({ error: 'Belum ada event pemilihan' });
  res.json(ev);
});

// Data publik satu event (tanpa total suara)
router.get('/publik/:slug', (req, res) => {
  const e = getEventBySlug(req.params.slug);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  const calon = db.prepare('SELECT id, nomor_urut, nama, foto, resume FROM calon WHERE event_id = ? ORDER BY nomor_urut').all(e.id);
  res.json({ pemilihan: e, calon });
});

// F10: hasil publik — hanya setelah ditutup
router.get('/hasil/:slug', (req, res) => {
  const e = getEventBySlug(req.params.slug);
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  if (e.status !== 'ditutup') {
    return res.status(403).json({ error: 'Hasil baru tersedia setelah voting ditutup' });
  }
  const calon = db.prepare('SELECT nomor_urut, nama, foto, resume, total_suara FROM calon WHERE event_id = ? ORDER BY nomor_urut').all(e.id);
  const total = calon.reduce((a, c) => a + c.total_suara, 0);
  res.json({
    judul: e.judul,
    total,
    calon: calon.map(c => ({
      nomor_urut: c.nomor_urut, nama: c.nama, foto: c.foto, total_suara: c.total_suara,
      persen: total ? +(100 * c.total_suara / total).toFixed(1) : 0
    }))
  });
});

// F9: cek kode — kode milik event ini, belum dipakai
router.post('/cek-kode', (req, res) => {
  const ip = req.ip;
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.' });
  }
  const e = getEventBySlug(String(req.body.slug || ''));
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  const h = hashKode(String(req.body.kode || '').trim());
  const row = db.prepare('SELECT status FROM kode WHERE hash_kode = ? AND event_id = ?').get(h, e.id);
  if (!row) return res.status(400).json({ error: 'Kode tidak valid' });
  if (row.status === 'terpakai') return res.status(400).json({ error: 'Kode ini sudah dipakai' });
  if (row.status === 'dibatalkan') return res.status(400).json({ error: 'Kode ini dibatalkan. Hubungi panitia' });
  res.json({ valid: true });
});

// F8: kirim suara — SATU transaksi, kode <- event -> calon (event sama)
router.post('/suara', (req, res) => {
  const ip = req.ip;
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.' });
  }
  const e = getEventBySlug(String(req.body.slug || ''));
  if (!e) return res.status(404).json({ error: 'Event tidak ditemukan' });
  const h = hashKode(String(req.body.kode || '').trim());
  const calonId = parseInt(req.body.calon_id);
  if (!calonId) return res.status(400).json({ error: 'Pilih salah satu calon' });

  let hasil = 'ditolak';
  runTx(() => {
    const cur = db.prepare('SELECT status FROM event WHERE id = ?').get(e.id);
    if (cur.status !== 'dibuka') {
      hasil = cur.status === 'draft' ? 'belum_dibuka' : 'sudah_ditutup';
      return;
    }
    const info = db.prepare("UPDATE kode SET status = 'terpakai' WHERE hash_kode = ? AND event_id = ? AND status = 'belum'").run(h, e.id);
    if (info.changes === 0) {
      const row = db.prepare('SELECT status FROM kode WHERE hash_kode = ? AND event_id = ?').get(h, e.id);
      hasil = !row ? 'kode_tidak_valid' : row.status === 'terpakai' ? 'sudah_dipakai' : 'kode_dibatalkan';
      return;
    }
    const c = db.prepare('UPDATE calon SET total_suara = total_suara + 1 WHERE id = ? AND event_id = ?').run(calonId, e.id);
    if (c.changes === 0) { hasil = 'calon_tidak_valid'; return; }
    hasil = 'sukses';
  });

  if (hasil === 'sukses') {
    resetRateLimit(ip);
    return res.json({ ok: true, pesan: 'Suara tersimpan. Terima kasih!' });
  }
  const msg = {
    belum_dibuka: 'Voting belum dibuka',
    sudah_ditutup: 'Voting sudah ditutup',
    kode_tidak_valid: 'Kode tidak valid',
    sudah_dipakai: 'Kode ini sudah dipakai',
    kode_dibatalkan: 'Kode ini dibatalkan. Hubungi panitia',
    calon_tidak_valid: 'Pilihan tidak valid'
  }[hasil];
  res.status(400).json({ ok: false, error: msg });
});

export default router;
