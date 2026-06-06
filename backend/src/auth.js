import crypto from 'node:crypto';
import { config } from './config.js';

const COOKIE = 'opendls_session';

// A tiny stateless signed token: payload.signature. No DB needed for a single
// shared password. The signature ties the token to SESSION_SECRET + PASSWORD,
// so changing either invalidates all existing sessions.
function sign(value) {
  return crypto
    .createHmac('sha256', config.sessionSecret + config.password)
    .update(value)
    .digest('hex');
}

function issueToken() {
  const payload = `opendls.${Date.now()}`;
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return false;
  const idx = token.lastIndexOf('.');
  if (idx < 0) return false;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = sign(payload);
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

export function login(req, res) {
  const { password } = req.body ?? {};
  const ok =
    typeof password === 'string' &&
    password.length === config.password.length &&
    crypto.timingSafeEqual(Buffer.from(password), Buffer.from(config.password));

  if (!ok) {
    return res.status(401).json({ error: 'Incorrect password' });
  }

  const token = issueToken();
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
  });
  res.json({ ok: true });
}

export function logout(_req, res) {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
}

export function session(req, res) {
  res.json({ authenticated: verifyToken(req.cookies?.[COOKIE]) });
}

// Express middleware — gate everything behind a valid session cookie.
export function requireAuth(req, res, next) {
  if (verifyToken(req.cookies?.[COOKIE])) return next();
  res.status(401).json({ error: 'Unauthorized' });
}
