import crypto from 'crypto';

// F5: 8 karakter, tanpa 0 O 1 I L
const CHARSET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

// Kode unik 8 karakter
export function generateKode() {
  const bytes = crypto.randomBytes(8);
  let s = '';
  for (let i = 0; i < 8; i++) {
    s += CHARSET[bytes[i] % CHARSET.length];
  }
  return s;
}

// Hash satu arah: kode asli tidak bisa dibaca dari DB
export function hashKode(kode) {
  return crypto.createHash('sha256').update(kode).digest('hex');
}

// Rate limit percobaan kode salah (batas longgar: 10x / 10 menit per IP)
const attempts = new Map();
export function checkRateLimit(ip, max = 10, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const arr = (attempts.get(ip) || []).filter(t => now - t < windowMs);
  if (arr.length >= max) {
    attempts.set(ip, arr);
    return false;
  }
  arr.push(now);
  attempts.set(ip, arr);
  return true;
}

export function resetRateLimit(ip) {
  attempts.delete(ip);
}
