// Sign-in helpers: signed tokens, password hashing and route guards.
const crypto = require('crypto');

const IS_HOSTED = !!process.env.VERCEL || process.env.NODE_ENV === 'production';

// Tokens are signed with AUTH_SECRET. Locally a fixed development secret is
// used so nothing extra is needed; a hosted deployment must set its own.
const secret = () => {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  if (IS_HOSTED) return null;
  return 'caballero-local-development-secret';
};

const b64 = (v) => Buffer.from(v).toString('base64url');
const sign = (payload) => crypto.createHmac('sha256', secret()).update(payload).digest('base64url');

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const issueToken = (claims, days = 30) => {
  if (!secret()) throw new Error('AUTH_SECRET is not set');
  const body = b64(JSON.stringify({ ...claims, exp: Date.now() + days * 864e5 }));
  return `${body}.${sign(body)}`;
};

const readToken = (token) => {
  if (!token || !secret()) return null;
  const [body, sig] = String(token).split('.');
  if (!body || !sig || !safeEqual(sig, sign(body))) return null;
  try {
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString());
    return claims.exp > Date.now() ? claims : null;
  } catch { return null; }
};

// ── Passwords: scrypt with a per-user salt ─────────────────────────────────
const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  return `scrypt$${salt}$${crypto.scryptSync(String(password), salt, 64).toString('hex')}`;
};
// Older accounts still hold a plain-text password; they are upgraded on login.
const checkPassword = (password, stored) => {
  if (!stored) return false;
  if (!String(stored).startsWith('scrypt$')) return safeEqual(password, stored);
  const [, salt, hash] = stored.split('$');
  return safeEqual(crypto.scryptSync(String(password), salt, 64).toString('hex'), hash);
};
const needsRehash = (stored) => !String(stored || '').startsWith('scrypt$');

// ── Admin account: from the environment, never from the browser bundle ─────
const adminAccount = () => {
  // The owner signs in with an email: ADMIN_EMAIL (or an ADMIN_USERNAME that is already an email).
  const email = process.env.ADMIN_EMAIL || (String(process.env.ADMIN_USERNAME || '').includes('@') ? process.env.ADMIN_USERNAME : '');
  // Without ADMIN_EMAIL the shop's own address is the admin email; the secret stays ADMIN_PASSWORD.
  if (process.env.ADMIN_PASSWORD) return { email: (email || 'admin@caballerocasual.com').trim().toLowerCase(), password: process.env.ADMIN_PASSWORD };
  if (IS_HOSTED) return null; // a hosted site must choose its own admin login
  return { email: 'admin@caballerocasual.com', password: 'Caballero@2025' }; // local default
};

const bearer = (req, header) => {
  const v = req.headers[header];
  return v ? String(v).replace(/^Bearer\s+/i, '') : null;
};

// Route guards
const requireAdmin = (req, res, next) => {
  const claims = readToken(bearer(req, 'x-admin-token'));
  if (claims?.role !== 'admin') return res.status(401).json({ success: false, message: 'Please sign in to the admin panel again.' });
  next();
};
// Only the signed-in customer may read or change their own account.
const requireSelf = (req, res, next) => {
  const claims = readToken(bearer(req, 'x-user-token'));
  if (!claims || claims.role !== 'user' || claims.sub !== req.params.id) return res.status(401).json({ success: false, message: 'Please sign in again.' });
  next();
};
const userFromToken = (req) => {
  const claims = readToken(bearer(req, 'x-user-token'));
  return claims?.role === 'user' ? claims.sub : null;
};

module.exports = { IS_HOSTED, secret, issueToken, readToken, hashPassword, checkPassword, needsRehash, adminAccount, safeEqual, requireAdmin, requireSelf, userFromToken };
