import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';

export const DEFAULT_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || 'neet-tracker-2028';
export const DEFAULT_DATABASE_URL = (
  process.env.FIREBASE_DATABASE_URL ||
  'https://neet-tracker-2028-default-rtdb.asia-southeast1.firebasedatabase.app'
).replace(/\/+$/, '');
export const DEFAULT_AUTH_DOMAIN = process.env.FIREBASE_AUTH_DOMAIN || `${DEFAULT_PROJECT_ID}.firebaseapp.com`;
export const DEFAULT_STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET || `${DEFAULT_PROJECT_ID}.firebasestorage.app`;
export const DEFAULT_MESSAGING_SENDER_ID = process.env.FIREBASE_MESSAGING_SENDER_ID || '171573390450';
export const DEFAULT_APP_ID = process.env.FIREBASE_APP_ID || '1:171573390450:web:70391953d93fef8f8466eb';

let cachedApp = null;
let initError = null;

function hasAdminCredentials() {
  return Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.FIREBASE_CONFIG ||
    process.env.K_SERVICE ||
    process.env.FIREBASE_DATABASE_EMULATOR_HOST ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST
  );
}

export function getFirebaseAdmin() {
  if (cachedApp) return { app: cachedApp, auth: getAuth(cachedApp), db: getDatabase(cachedApp), ready: true, error: null };
  if (initError) return { app: null, auth: null, db: null, ready: false, error: initError };

  try {
    const existing = getApps();
    if (existing.length > 0) {
      cachedApp = existing[0];
    } else if (hasAdminCredentials()) {
      cachedApp = initializeApp({
        credential: applicationDefault(),
        projectId: DEFAULT_PROJECT_ID,
        databaseURL: DEFAULT_DATABASE_URL
      });
    } else {
      initError = new Error('Server Firebase credentials not configured. Set GOOGLE_APPLICATION_CREDENTIALS or deploy on Google Cloud.');
      return { app: null, auth: null, db: null, ready: false, error: initError };
    }
    return { app: cachedApp, auth: getAuth(cachedApp), db: getDatabase(cachedApp), ready: true, error: null };
  } catch (err) {
    initError = err;
    return { app: null, auth: null, db: null, ready: false, error: err };
  }
}

export function isAdminReady() {
  if (cachedApp) return true;
  if (initError) return false;
  return hasAdminCredentials();
}

export function extractBearerToken(headerValue) {
  if (typeof headerValue !== 'string') return '';
  const m = headerValue.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}

export function createRequireAuth({ adminProvider = getFirebaseAdmin } = {}) {
  return async function requireAuth(req, res, next) {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return res.status(401).json({
        error: 'Authentication required. Sign in with Google to use cloud APIs.'
      });
    }

    const admin = adminProvider();
    if (!admin.ready || !admin.auth) {
      return res.status(503).json({
        error: 'Server cloud authentication is not configured yet.',
        hint: 'Set GOOGLE_APPLICATION_CREDENTIALS (or run on Google Cloud) to enable server-verified sync.'
      });
    }

    try {
      const decoded = await admin.auth.verifyIdToken(token, true);
      if (!decoded || !decoded.uid) {
        return res.status(401).json({ error: 'Invalid authentication token.' });
      }
      req.user = {
        uid: decoded.uid,
        email: decoded.email || '',
        emailVerified: Boolean(decoded.email_verified),
        name: decoded.name || decoded.email || 'NEET Aspirant',
        picture: decoded.picture || ''
      };
      return next();
    } catch (err) {
      return res.status(401).json({
        error: 'Invalid or expired authentication token.',
        code: err?.code || 'auth/invalid-token'
      });
    }
  };
}
