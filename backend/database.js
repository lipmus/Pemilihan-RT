import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'pemilihan.db'));
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS admin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Event = satu gelaran pemilihan (mis. "Ketua RT 2027-2028")
CREATE TABLE IF NOT EXISTS event (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','dibuka','ditutup')),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS calon (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES event(id) ON DELETE CASCADE,
  nomor_urut INTEGER NOT NULL,
  nama TEXT NOT NULL,
  foto TEXT,
  resume TEXT,
  total_suara INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_calon_event ON calon(event_id);

-- Kode unik milik satu event. TIDAK ada relasi ke calon.
CREATE TABLE IF NOT EXISTS kode (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES event(id) ON DELETE CASCADE,
  hash_kode TEXT UNIQUE NOT NULL,
  kode_plain TEXT,
  nama TEXT,
  no_wa TEXT,
  status TEXT NOT NULL DEFAULT 'belum' CHECK (status IN ('belum','terpakai','dibatalkan')),
  dibuat_ganti INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_kode_event ON kode(event_id);

CREATE TABLE IF NOT EXISTS kode_riwayat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_id INTEGER NOT NULL,
  aksi TEXT NOT NULL,
  dibuat_ganti INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

// Migrasi kolom kode (DB versi lama belum punya kode_plain/nama/no_wa)
const kodeCols = db.prepare('PRAGMA table_info(kode)').all().map(c => c.name);
for (const [col, def] of [['kode_plain','TEXT'], ['nama','TEXT'], ['no_wa','TEXT'], ['created_at','TEXT']]) {
  if (!kodeCols.includes(col)) db.exec(`ALTER TABLE kode ADD COLUMN ${col} ${def}`);
}

// Migrasi dari skema lama (single pemilihan) bila ada
const hasOld = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pemilihan'").get();
if (hasOld) {
  const n = db.prepare('SELECT COUNT(*) AS n FROM event').get().n;
  if (n === 0) {
    const old = db.prepare('SELECT * FROM pemilihan LIMIT 1').get();
    if (old) {
      const info = db.prepare('INSERT INTO event (judul, slug, status) VALUES (?, ?, ?)')
        .run(old.judul, 'pemilihan-awal', old.status);
      const eid = info.lastInsertRowid;
      db.prepare('UPDATE calon SET event_id = ? WHERE event_id IS NULL OR event_id = 0').run(eid);
      db.prepare('UPDATE kode SET event_id = ? WHERE event_id IS NULL OR event_id = 0').run(eid);
    }
  }
  db.exec('DROP TABLE pemilihan');
}

// node:sqlite tidak punya .transaction() — BEGIN/COMMIT/ROLLBACK
export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export { db, uploadDir };
