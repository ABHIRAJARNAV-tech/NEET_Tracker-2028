// Non-Blocking Firebase Realtime Database Sync (REST + SSE EventSource)

const CONFIG_KEY = 'neet_os_firebase_cfg_v1';

export const DEFAULT_FIREBASE_CONFIG = {
  enabled: true,
  databaseURL: 'https://neet-tracker-2028-default-rtdb.asia-southeast1.firebasedatabase.app',
  syncNode: 'neet_os_antigravity_v1',
  legacyNode: 'neet_os_state'
};

let syncStatus = {
  state: 'idle', // idle | connecting | synced | offline | disabled | error
  lastSyncedAt: null,
  message: 'Initializing cloud sync...'
};

let eventSource = null;
let pushTimer = null;
let isApplyingCloud = false;
const statusListeners = new Set();

export function getCloudConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) return { ...DEFAULT_FIREBASE_CONFIG, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULT_FIREBASE_CONFIG };
}

export function saveCloudConfig(patch) {
  const next = { ...getCloudConfig(), ...patch };
  next.databaseURL = String(next.databaseURL || '').trim().replace(/\/+$/, '');
  next.syncNode = String(next.syncNode || 'neet_os_antigravity_v1').trim().replace(/^\/+|\/+$/g, '');
  next.legacyNode = String(next.legacyNode || 'neet_os_state').trim().replace(/^\/+|\/+$/g, '');
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function getSyncStatus() {
  return syncStatus;
}

export function onSyncStatus(fn) {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}

function setStatus(state, message, extra = {}) {
  syncStatus = { ...syncStatus, state, message, ...extra };
  statusListeners.forEach(fn => fn(syncStatus));
}

function nodeUrl(nodeName) {
  const cfg = getCloudConfig();
  if (!cfg.databaseURL || !nodeName) return null;
  return `${cfg.databaseURL}/${nodeName}.json`;
}

export function isApplyingCloudUpdate() {
  return isApplyingCloud;
}

export async function fetchNode(nodeName) {
  const url = nodeUrl(nodeName);
  if (!url) throw new Error('Firebase Database URL missing');
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function pushStateToCloud(stateObj) {
  const cfg = getCloudConfig();
  if (!cfg.enabled || isApplyingCloud) return false;
  const url = nodeUrl(cfg.syncNode);
  if (!url) return false;

  clearTimeout(pushTimer);
  return new Promise(resolve => {
    pushTimer = setTimeout(async () => {
      try {
        setStatus('connecting', 'Syncing to Firebase...');
        const res = await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(stateObj)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setStatus('synced', `Synced to ${cfg.syncNode}`, { lastSyncedAt: new Date().toLocaleTimeString() });
        resolve(true);
      } catch (err) {
        setStatus('offline', `Offline / Local mode (${err.message})`);
        resolve(false);
      }
    }, 450);
  });
}

export async function pullFromLegacyCloud() {
  const cfg = getCloudConfig();
  return await fetchNode(cfg.legacyNode);
}

export async function pullFromAntigravityCloud() {
  const cfg = getCloudConfig();
  return await fetchNode(cfg.syncNode);
}

export function stopRealtimeListener() {
  if (eventSource) {
    try { eventSource.close(); } catch {}
    eventSource = null;
  }
}

export async function startRealtimeSync({ getLocalState, onCloudState, onLegacyBootstrap }) {
  stopRealtimeListener();
  const cfg = getCloudConfig();
  if (!cfg.enabled) {
    setStatus('disabled', 'Cloud sync paused (local-only)');
    return;
  }
  const url = nodeUrl(cfg.syncNode);
  if (!url) {
    setStatus('error', 'Missing Database URL');
    return;
  }

  setStatus('connecting', 'Connecting to Firebase RTDB...');
  try {
    const cloudVal = await fetchNode(cfg.syncNode);
    const localState = getLocalState();

    if (cloudVal && typeof cloudVal === 'object') {
      const cloudTs = Number(cloudVal._ts) || 0;
      const localTs = Number(localState?._ts) || 0;
      if (cloudTs > localTs) {
        isApplyingCloud = true;
        onCloudState(cloudVal);
        isApplyingCloud = false;
      }
      setStatus('synced', `Connected to ${cfg.syncNode}`, { lastSyncedAt: new Date().toLocaleTimeString() });
    } else {
      // First time on Antigravity node: check if live legacy `neet_os_state` has data to migrate
      let legacyVal = null;
      try {
        legacyVal = await fetchNode(cfg.legacyNode);
      } catch {}

      if (legacyVal && typeof legacyVal === 'object' && onLegacyBootstrap) {
        isApplyingCloud = true;
        onLegacyBootstrap(legacyVal);
        isApplyingCloud = false;
      }
      // Seed Antigravity cloud node safely (does not touch legacy `neet_os_state`)
      await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(getLocalState())
      });
      setStatus('synced', `Initialized ${cfg.syncNode}`, { lastSyncedAt: new Date().toLocaleTimeString() });
    }

    // Open real-time SSE stream on Antigravity node
    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource(url);
      eventSource.addEventListener('put', evt => {
        try {
          const payload = JSON.parse(evt.data);
          if (!payload || !payload.data || payload.path !== '/') return;
          const incoming = payload.data;
          const curTs = Number(getLocalState()?._ts) || 0;
          if ((Number(incoming._ts) || 0) > curTs) {
            isApplyingCloud = true;
            onCloudState(incoming);
            isApplyingCloud = false;
            setStatus('synced', `Live update received`, { lastSyncedAt: new Date().toLocaleTimeString() });
          }
        } catch {}
      });
      eventSource.onerror = () => {
        setStatus('offline', 'Firebase stream reconnecting / local-safe');
      };
    }
  } catch (err) {
    setStatus('offline', `Offline mode (${err.message})`);
  }
}
