// Lossless Firebase RTDB key sanitizer & per-user storage helpers

const ENCODE_MAP = [
  ['%', '%25'],
  ['.', '%2E'],
  ['#', '%23'],
  ['$', '%24'],
  ['[', '%5B'],
  [']', '%5D'],
  ['/', '%2F']
];

export function encodeRtdbKey(key) {
  let out = String(key);
  for (const [ch, enc] of ENCODE_MAP) out = out.split(ch).join(enc);
  return out;
}

export function decodeRtdbKey(key) {
  let out = String(key);
  for (let i = ENCODE_MAP.length - 1; i >= 0; i--) {
    const [ch, enc] = ENCODE_MAP[i];
    out = out.split(enc).join(ch);
  }
  return out;
}

export function rtdbTransformKeys(val, encode = true) {
  if (Array.isArray(val)) return val.map(v => rtdbTransformKeys(v, encode));
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      const nextKey = encode ? encodeRtdbKey(k) : decodeRtdbKey(k);
      out[nextKey] = rtdbTransformKeys(v, encode);
    }
    return out;
  }
  return val;
}

export const MAX_STATE_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
export const MAX_BACKUPS_PER_USER = 10;

export function sanitizeId(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
}

export function validateStateObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'State payload must be a JSON object.' };
  }
  const serialized = JSON.stringify(body);
  if (serialized.length > MAX_STATE_BYTES) {
    return { ok: false, error: `State exceeds ${Math.round(MAX_STATE_BYTES / (1024 * 1024))} MB limit.` };
  }
  const ts = Number(body._ts);
  const clean = {
    ...body,
    _ts: Number.isFinite(ts) && ts > 0 ? Math.floor(ts) : Date.now(),
    _serverUpdatedAt: new Date().toISOString()
  };
  return { ok: true, state: clean, bytes: serialized.length };
}

export function getUserPaths(uid) {
  const safeUid = sanitizeId(uid);
  if (!safeUid) throw new Error('Invalid user UID');
  return {
    root: `users/${safeUid}`,
    state: `users/${safeUid}/state`,
    backups: `users/${safeUid}/backups`
  };
}

export async function readUserState(db, uid) {
  const { state: path } = getUserPaths(uid);
  const snap = await db.ref(path).once('value');
  const raw = snap.val();
  if (!raw || typeof raw !== 'object') return null;
  return rtdbTransformKeys(raw, false);
}

export async function writeUserState(db, uid, stateObj) {
  const { state: path } = getUserPaths(uid);
  const encoded = rtdbTransformKeys(stateObj, true);
  await db.ref(path).set(encoded);
  return stateObj;
}

export async function createUserBackup(db, uid, stateObj, label = 'Manual snapshot') {
  const { backups: path } = getUserPaths(uid);
  const now = Date.now();
  const id = `bk-${now}`;
  const cleanLabel = String(label || 'Manual snapshot').trim().slice(0, 80) || 'Manual snapshot';
  const payload = {
    id,
    label: cleanLabel,
    createdAt: new Date(now).toISOString(),
    bytes: Buffer.byteLength(JSON.stringify(stateObj), 'utf8'),
    stats: {
      classes: Array.isArray(stateObj.classes) ? stateObj.classes.length : 0,
      mockTests: Array.isArray(stateObj.mockTests) ? stateObj.mockTests.length : 0,
      practice: Array.isArray(stateObj.practice) ? stateObj.practice.length : 0,
      backlogs: Array.isArray(stateObj.backlogs) ? stateObj.backlogs.length : 0
    },
    data: rtdbTransformKeys(stateObj, true)
  };
  await db.ref(`${path}/${id}`).set(payload);

  // Enforce retention cap (keep latest MAX_BACKUPS_PER_USER)
  const listSnap = await db.ref(path).once('value');
  const all = listSnap.val() || {};
  const keys = Object.keys(all).sort().reverse();
  if (keys.length > MAX_BACKUPS_PER_USER) {
    const updates = {};
    for (const oldKey of keys.slice(MAX_BACKUPS_PER_USER)) {
      updates[oldKey] = null;
    }
    await db.ref(path).update(updates);
  }

  return {
    id: payload.id,
    label: payload.label,
    createdAt: payload.createdAt,
    bytes: payload.bytes,
    stats: payload.stats
  };
}

export async function listUserBackups(db, uid) {
  const { backups: path } = getUserPaths(uid);
  const snap = await db.ref(path).once('value');
  const raw = snap.val();
  if (!raw || typeof raw !== 'object') return [];
  return Object.entries(raw)
    .map(([id, entry]) => ({
      id: entry?.id || id,
      label: entry?.label || 'Snapshot',
      createdAt: entry?.createdAt || '',
      bytes: Number(entry?.bytes) || 0,
      stats: entry?.stats || { classes: 0, mockTests: 0, practice: 0, backlogs: 0 }
    }))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function restoreUserBackup(db, uid, backupId) {
  const safeId = sanitizeId(backupId);
  if (!safeId) return null;
  const { backups: path } = getUserPaths(uid);
  const snap = await db.ref(`${path}/${safeId}`).once('value');
  const entry = snap.val();
  if (!entry || !entry.data || typeof entry.data !== 'object') return null;
  const decoded = rtdbTransformKeys(entry.data, false);
  decoded._ts = Date.now();
  decoded._serverUpdatedAt = new Date().toISOString();
  decoded._restoredFrom = safeId;
  await writeUserState(db, uid, decoded);
  return decoded;
}
