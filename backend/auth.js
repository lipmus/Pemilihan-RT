import crypto from 'crypto';

// Token stateless (HMAC) — tetap valid setelah backend restart
const SECRET = process.env.SECRET || crypto.createHash('sha256').update('pemilihan-rt-secret').digest('hex');
const TOKEN_TTL = 1000 * 60 * 60 * 24 * 30; // 30 hari

export function createToken(adminId) {
  const payload = `${adminId}.${Date.now() + TOKEN_TTL}`;
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [adminId, exp, sig] = parts;
  const expect = crypto.createHmac('sha256', SECRET).update(`${adminId}.${exp}`).digest('hex');
  if (sig.length !== expect.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  if (Date.now() > Number(exp)) return null;
  return Number(adminId);
}

// Middleware: tolak request tanpa token valid
export function requireAuth(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const adminId = token && verifyToken(token);
  if (!adminId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.adminId = adminId;
  next();
}

// Password hash
export function hashPassword(pw) {
  return crypto.scryptSync(pw, 'pemilihan-rt-salt', 64).toString('hex');
}

export function verifyPassword(pw, hash) {
  const h = crypto.scryptSync(pw, 'pemilihan-rt-salt', 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(hash));
}
