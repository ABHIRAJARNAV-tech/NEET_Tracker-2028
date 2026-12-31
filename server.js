import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_PROJECT_ID,
  DEFAULT_DATABASE_URL,
  DEFAULT_AUTH_DOMAIN,
  DEFAULT_STORAGE_BUCKET,
  DEFAULT_MESSAGING_SENDER_ID,
  DEFAULT_APP_ID,
  getFirebaseAdmin,
  isAdminReady,
  createRequireAuth
} from './lib/auth.js';
import {
  MAX_STATE_BYTES,
  sanitizeId,
  validateStateObject,
  readUserState,
  writeUserState,
  createUserBackup,
  listUserBackups,
  restoreUserBackup
} from './lib/rtdb.js';
import { computeAnalytics } from './lib/analytics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Strictly allowlisted public static files/folders (never expose server.js, lib/, package.json, .env, .git, rules)
const PUBLIC_ROOT_FILES = new Set([
  'index.html',
  'favicon.svg',
  'manifest.webmanifest',
  'sw.js'
]);
const PUBLIC_DIRS = ['css', 'js'];

function createRateLimiter({ windowMs = 60_000, max = 180 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    let entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.' });
    }
    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (now > v.resetAt) hits.delete(k);
      }
    }
    return next();
  };
}

function getOptionalWebApiKey() {
  if (process.env.FIREBASE_WEB_API_KEY) return process.env.FIREBASE_WEB_API_KEY.trim();
  const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
  try {
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (parsed && typeof parsed.apiKey === 'string') return parsed.apiKey.trim();
    }
  } catch {}
  return '';
}

function validateMockPayload(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid mock test payload.' };
  const clamp = (v, max) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.min(max, Math.max(0, Math.round(n)));
  };
  const bot = clamp(body.bot, 180);
  const zoo = clamp(body.zoo, 180);
  const chem = clamp(body.chem, 180);
  const phy = clamp(body.phy, 180);
  const rawTotal = body.total !== undefined && body.total !== '' ? Number(body.total) : (bot + zoo + chem + phy);
  const total = Number.isFinite(rawTotal) ? Math.min(720, Math.max(0, Math.round(rawTotal))) : (bot + zoo + chem + phy);
  const date = typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
    ? body.date
    : new Date().toISOString().slice(0, 10);
  const name = String(body.name || 'NEET Mock Test').trim().slice(0, 120) || 'NEET Mock Test';
  const target = clamp(body.target ?? 660, 720) || 660;
  const notes = String(body.notes || '').trim().slice(0, 1000);
  return {
    ok: true,
    mock: {
      id: `mt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      date,
      target,
      bot,
      zoo,
      chem,
      phy,
      total,
      notes
    }
  };
}

function validateStudyLogPayload(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid study log payload.' };
  const date = typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
    ? body.date
    : new Date().toISOString().slice(0, 10);
  let hours = 0;
  if (body.hours !== undefined && body.hours !== '') hours += Number(body.hours) || 0;
  if (body.minutes !== undefined && body.minutes !== '') hours += (Number(body.minutes) || 0) / 60;
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
    return { ok: false, error: 'Study duration must be between 0 and 24 hours.' };
  }
  const allowedSubjects = new Set(['Botany', 'Zoology', 'Chemistry', 'Physics', 'General']);
  const subject = allowedSubjects.has(body.subject) ? body.subject : 'General';
  return { ok: true, date, hours: +hours.toFixed(2), subject };
}

export function createApp({ adminProvider = getFirebaseAdmin, adminReadyFn = isAdminReady } = {}) {
  const app = express();
  const requireAuth = createRequireAuth({ adminProvider });

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use('/api', createRateLimiter({ windowMs: 60_000, max: 180 }));
  app.use(express.json({ limit: `${Math.ceil(MAX_STATE_BYTES / (1024 * 1024)) + 1}mb` }));

  // ── Public API endpoints ──
  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      service: 'neet-tracker-2028',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      cloudAdminReady: adminReadyFn(),
      apiKeyConfigured: Boolean(getOptionalWebApiKey())
    });
  });

  app.get('/api/config', (req, res) => {
    const apiKey = getOptionalWebApiKey();
    res.json({
      projectId: DEFAULT_PROJECT_ID,
      authDomain: DEFAULT_AUTH_DOMAIN,
      databaseURL: DEFAULT_DATABASE_URL,
      storageBucket: DEFAULT_STORAGE_BUCKET,
      messagingSenderId: DEFAULT_MESSAGING_SENDER_ID,
      appId: DEFAULT_APP_ID,
      apiKeyConfigured: Boolean(apiKey),
      ...(apiKey ? { apiKey } : {})
    });
  });

  // ── Authenticated API endpoints ──
  app.get('/api/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  app.get('/api/state', requireAuth, async (req, res, next) => {
    try {
      const { db } = adminProvider();
      const state = await readUserState(db, req.user.uid);
      res.json({ exists: Boolean(state), state });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/state', requireAuth, async (req, res, next) => {
    try {
      const payload = req.body && req.body.state ? req.body.state : req.body;
      const check = validateStateObject(payload);
      if (!check.ok) return res.status(400).json({ error: check.error });
      const { db } = adminProvider();
      const saved = await writeUserState(db, req.user.uid, check.state);
      res.json({
        ok: true,
        bytes: check.bytes,
        _ts: saved._ts,
        _serverUpdatedAt: saved._serverUpdatedAt
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/analytics', requireAuth, async (req, res, next) => {
    try {
      const { db } = adminProvider();
      const state = await readUserState(db, req.user.uid);
      res.json(computeAnalytics(state || {}));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/analytics/preview', requireAuth, (req, res) => {
    const payload = req.body && req.body.state ? req.body.state : req.body;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return res.status(400).json({ error: 'Provide a valid state object.' });
    }
    res.json(computeAnalytics(payload));
  });

  app.post('/api/mocks', requireAuth, async (req, res, next) => {
    try {
      const check = validateMockPayload(req.body);
      if (!check.ok) return res.status(400).json({ error: check.error });
      const { db } = adminProvider();
      const state = (await readUserState(db, req.user.uid)) || {};
      const mocks = Array.isArray(state.mockTests) ? state.mockTests : [];
      mocks.push(check.mock);
      state.mockTests = mocks;
      state._ts = Date.now();
      state._serverUpdatedAt = new Date().toISOString();
      await writeUserState(db, req.user.uid, state);
      res.status(201).json({ ok: true, mock: check.mock, count: mocks.length });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/mocks/:id', requireAuth, async (req, res, next) => {
    try {
      const mockId = sanitizeId(req.params.id);
      if (!mockId) return res.status(400).json({ error: 'Invalid mock test ID.' });
      const { db } = adminProvider();
      const state = await readUserState(db, req.user.uid);
      if (!state || !Array.isArray(state.mockTests)) {
        return res.status(404).json({ error: 'Mock test not found.' });
      }
      const before = state.mockTests.length;
      state.mockTests = state.mockTests.filter(m => m && m.id !== mockId);
      if (state.mockTests.length === before) {
        return res.status(404).json({ error: 'Mock test not found.' });
      }
      state._ts = Date.now();
      state._serverUpdatedAt = new Date().toISOString();
      await writeUserState(db, req.user.uid, state);
      res.json({ ok: true, deletedId: mockId, count: state.mockTests.length });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/study-logs', requireAuth, async (req, res, next) => {
    try {
      const check = validateStudyLogPayload(req.body);
      if (!check.ok) return res.status(400).json({ error: check.error });
      const { db } = adminProvider();
      const state = (await readUserState(db, req.user.uid)) || {};
      if (!state.studyLogs || typeof state.studyLogs !== 'object') state.studyLogs = {};
      const existing = state.studyLogs[check.date];
      if (typeof existing === 'number') {
        state.studyLogs[check.date] = +(existing + check.hours).toFixed(2);
      } else if (existing && typeof existing === 'object') {
        const prev = Number(existing[check.subject]) || 0;
        existing[check.subject] = +(prev + check.hours).toFixed(2);
      } else {
        state.studyLogs[check.date] = check.hours;
      }
      state._ts = Date.now();
      state._serverUpdatedAt = new Date().toISOString();
      await writeUserState(db, req.user.uid, state);
      res.status(201).json({
        ok: true,
        date: check.date,
        addedHours: check.hours,
        value: state.studyLogs[check.date]
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/backups', requireAuth, async (req, res, next) => {
    try {
      const { db } = adminProvider();
      const backups = await listUserBackups(db, req.user.uid);
      res.json({ backups });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/backups', requireAuth, async (req, res, next) => {
    try {
      const { db } = adminProvider();
      const provided = req.body && req.body.state ? req.body.state : null;
      let state = null;
      if (provided) {
        const check = validateStateObject(provided);
        if (!check.ok) return res.status(400).json({ error: check.error });
        state = check.state;
      } else {
        state = await readUserState(db, req.user.uid);
      }
      if (!state) return res.status(404).json({ error: 'No saved state found to back up yet.' });
      const backup = await createUserBackup(db, req.user.uid, state, req.body?.label);
      res.status(201).json({ ok: true, backup });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/backups/:id/restore', requireAuth, async (req, res, next) => {
    try {
      const { db } = adminProvider();
      const restored = await restoreUserBackup(db, req.user.uid, req.params.id);
      if (!restored) return res.status(404).json({ error: 'Backup snapshot not found.' });
      res.json({ ok: true, state: restored });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/export', requireAuth, async (req, res, next) => {
    try {
      const { db } = adminProvider();
      const state = await readUserState(db, req.user.uid);
      if (!state) return res.status(404).json({ error: 'No saved state found to export.' });
      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="neet-tracker-2028-backup-${dateStr}.json"`);
      res.send(JSON.stringify({
        exportedAt: new Date().toISOString(),
        uid: req.user.uid,
        email: req.user.email,
        state
      }, null, 2));
    } catch (err) {
      next(err);
    }
  });

  // Unknown API route -> JSON 404
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ── Allowlisted static PWA assets ──
  for (const dir of PUBLIC_DIRS) {
    app.use(`/${dir}`, express.static(path.join(__dirname, dir), {
      dotfiles: 'deny',
      index: false,
      fallthrough: false,
      maxAge: '1h'
    }));
  }

  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
  });

  app.get('/:file', (req, res, next) => {
    const file = req.params.file;
    if (!PUBLIC_ROOT_FILES.has(file)) return res.status(404).send('Not found');
    const cacheControl = file === 'sw.js' ? 'no-cache' : 'public, max-age=300';
    res.setHeader('Cache-Control', cacheControl);
    return res.sendFile(path.join(__dirname, file), err => {
      if (err) next(err);
    });
  });

  // Global error handler (never leaks stack traces)
  app.use((err, req, res, _next) => {
    const status = Number(err?.status) || 500;
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload too large.' });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON body.' });
    }
    if (status === 404) {
      return req.path.startsWith('/api')
        ? res.status(404).json({ error: 'Not found.' })
        : res.status(404).send('Not found');
    }
    console.error('[server error]', err?.message || err);
    return res.status(status).json({ error: status >= 500 ? 'Internal server error.' : err.message });
  });

  return app;
}

// Start HTTP server when executed directly (not when imported by tests)
const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const PORT = Number(process.env.PORT) || 8080;
  const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
  const app = createApp();
  app.listen(PORT, HOST, () => {
    console.log(`NEET Tracker 2028 full-stack server listening at http://localhost:${PORT}`);
    console.log(`Firebase Admin ready: ${isAdminReady() ? 'yes' : 'no (set GOOGLE_APPLICATION_CREDENTIALS for server-side RTDB APIs)'}`);
  });
}
