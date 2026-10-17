const crypto = require('crypto');

const COOKIE_NAME = 'portfolio_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function isAdminConfigured() {
  return Boolean(
    process.env.ADMIN_USERNAME
    && process.env.ADMIN_PASSWORD
    && process.env.ADMIN_SESSION_SECRET
    && process.env.ADMIN_SESSION_SECRET.length >= 32
  );
}

function digest(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}

function safeEqual(left, right) {
  return crypto.timingSafeEqual(digest(left), digest(right));
}

function sign(payload) {
  return crypto
    .createHmac('sha256', process.env.ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
}

function getCookie(req) {
  const cookies = req.headers.cookie || '';
  const entry = cookies.split(';').map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${COOKIE_NAME}=`));
  return entry ? decodeURIComponent(entry.slice(COOKIE_NAME.length + 1)) : '';
}

function getSession(req) {
  if (!isAdminConfigured()) return null;

  const [payload, signature, extra] = getCookie(req).split('.');
  if (!payload || !signature || extra) return null;

  const expectedSignature = sign(payload);
  if (!safeEqual(signature, expectedSignature)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (session.sub !== process.env.ADMIN_USERNAME || session.exp <= Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/admin',
  };
}

function login(req, res) {
  if (!isAdminConfigured()) {
    return res.status(503).json({ error: 'Admin sign-in is not configured on the server.' });
  }

  const username = typeof req.body?.username === 'string' ? req.body.username : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (username.length > 128 || password.length > 256) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const validUsername = safeEqual(username, process.env.ADMIN_USERNAME);
  const validPassword = safeEqual(password, process.env.ADMIN_PASSWORD);
  if (!validUsername || !validPassword) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const payload = Buffer.from(JSON.stringify({
    sub: process.env.ADMIN_USERNAME,
    exp: Date.now() + SESSION_TTL_MS,
  })).toString('base64url');

  res.cookie(COOKIE_NAME, `${payload}.${sign(payload)}`, { ...cookieOptions(), maxAge: SESSION_TTL_MS });
  return res.json({ authenticated: true });
}

function logout(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  return res.status(204).end();
}

function requireAdmin(req, res, next) {
  if (!isAdminConfigured()) {
    return res.status(503).json({ error: 'Admin sign-in is not configured on the server.' });
  }

  if (!getSession(req)) {
    return res.status(401).json({ error: 'Sign in to access admin data.' });
  }

  return next();
}

function getSessionStatus(req, res) {
  const configured = isAdminConfigured();
  return res.json({ configured, authenticated: configured && Boolean(getSession(req)) });
}

module.exports = { getSessionStatus, login, logout, requireAdmin };