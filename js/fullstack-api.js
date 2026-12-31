// Full-Stack Account API Bridge for NEET Tracker 2028
// Auto-connects when served by the app server; degrades gracefully in offline/static mode.
(function () {
  const apiState = {
    available: false,
    cloudAdminReady: false,
    apiKeyConfigured: false,
    checked: false,
    backups: [],
    lastInsights: null
  };

  function getAuthBearer() {
    try {
      if (typeof fbConfig === 'object' && fbConfig) {
        return (fbConfig.idToken || '').trim();
      }
    } catch {}
    return '';
  }

  async function apiFetch(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const token = getAuthBearer();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const res = await fetch(path, {
      ...options,
      headers,
      cache: 'no-store'
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) {
      const msg = (data && typeof data === 'object' && data.error) ? data.error : `Request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function escapeHtml(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function toast(msg, isErr = false) {
    if (typeof showToast === 'function') showToast(msg, isErr);
  }

  function renderFullstackCard() {
    const slot = document.getElementById('settingsFullstackSlot');
    if (!slot) return;
    if (!apiState.available) {
      slot.innerHTML = '';
      return;
    }
    const signedIn = Boolean(getAuthBearer());
    const statusText = !apiState.cloudAdminReady
      ? 'Sign-in sync setup pending on host'
      : signedIn
        ? 'Connected to your account'
        : 'Sign in with Google above to unlock snapshots & insights';
    const badgeClass = apiState.cloudAdminReady && signedIn ? 'ok' : 'due';
    const badgeLabel = apiState.cloudAdminReady && signedIn ? 'Ready' : (apiState.cloudAdminReady ? 'Sign In' : 'Local Only');

    const backupRows = apiState.backups.length
      ? apiState.backups.map(b => `
        <div class="between" style="padding:6px 0;border-top:1px solid var(--line);gap:8px;flex-wrap:wrap">
          <div>
            <div style="font-size:12px;font-weight:700">${escapeHtml(b.label || 'Snapshot')}</div>
            <div class="small">${escapeHtml((b.createdAt || '').replace('T', ' ').slice(0, 19))} · ${b.stats?.classes || 0} lectures · ${b.stats?.mockTests || 0} mocks</div>
          </div>
          <button type="button" class="sm" onclick="window.NeetFullstack.restoreBackup('${escapeHtml(b.id)}')">Restore</button>
        </div>
      `).join('')
      : `<div class="small" style="margin-top:6px;opacity:.8">No saved snapshots yet. Create one before big edits.</div>`;

    slot.innerHTML = `
      <div class="settings-card compact" style="margin-top:10px">
        <div class="between" style="gap:8px;flex-wrap:wrap">
          <b style="font-size:13px">🛡️ Account Snapshots &amp; Insights</b>
          <span class="tag ${badgeClass}" style="font-size:10px">${badgeLabel}</span>
        </div>
        <div class="small" style="margin-top:4px">${escapeHtml(statusText)}</div>
        <div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap">
          <button type="button" class="primary sm" onclick="window.NeetFullstack.openInsights()">📊 Study Insights</button>
          <button type="button" class="sm" onclick="window.NeetFullstack.createSnapshot()">+ Create Snapshot</button>
          <button type="button" class="sm" onclick="window.NeetFullstack.loadBackups()">↻ Refresh List</button>
          <button type="button" class="sm" onclick="window.NeetFullstack.downloadExport()">⬇ Export JSON</button>
        </div>
        <details class="settings-fold" style="margin-top:8px">
          <summary>Snapshot History (${apiState.backups.length})</summary>
          <div style="margin-top:6px">${backupRows}</div>
        </details>
      </div>
    `;
  }

  async function init() {
    if (window.__NEET_TEST_MODE) return;
    if (location.protocol === 'file:') return;
    try {
      const health = await apiFetch('/api/health');
      if (!health || !health.ok) return;
      apiState.available = true;
      apiState.cloudAdminReady = Boolean(health.cloudAdminReady);
      apiState.apiKeyConfigured = Boolean(health.apiKeyConfigured);
      apiState.checked = true;

      // Hydrate non-secret client configuration automatically
      try {
        const cfg = await apiFetch('/api/config');
        if (cfg && typeof fbConfig === 'object' && fbConfig) {
          let changed = false;
          if (!fbConfig.url && cfg.databaseURL) { fbConfig.url = cfg.databaseURL; changed = true; }
          if (!fbConfig.authDomain && cfg.authDomain) { fbConfig.authDomain = cfg.authDomain; changed = true; }
          if (!fbConfig.projectId && cfg.projectId) { fbConfig.projectId = cfg.projectId; changed = true; }
          if (!fbConfig.appId && cfg.appId) { fbConfig.appId = cfg.appId; changed = true; }
          if (!fbConfig.apiKey && cfg.apiKey) { fbConfig.apiKey = cfg.apiKey; changed = true; }
          if (changed && typeof saveFbConfig === 'function') {
            saveFbConfig();
            if (typeof syncFirebaseSettingsUI === 'function') syncFirebaseSettingsUI();
          }
        }
      } catch {}

      renderFullstackCard();
      if (apiState.cloudAdminReady && getAuthBearer()) {
        loadBackups(true);
      }
    } catch {
      apiState.available = false;
      apiState.checked = true;
    }
  }

  async function syncStateToServer() {
    if (!apiState.available || !apiState.cloudAdminReady || !getAuthBearer()) {
      throw new Error('Sign in with Google to sync with your account.');
    }
    const payload = typeof db === 'object' && db ? db : {};
    const res = await apiFetch('/api/state', {
      method: 'PUT',
      body: JSON.stringify({ state: payload })
    });
    toast('✓ Account state saved');
    return res;
  }

  async function loadBackups(silent = false) {
    if (!apiState.available || !apiState.cloudAdminReady || !getAuthBearer()) {
      if (!silent) toast('Sign in with Google first to view snapshots.', true);
      return [];
    }
    try {
      const data = await apiFetch('/api/backups');
      apiState.backups = Array.isArray(data.backups) ? data.backups : [];
      renderFullstackCard();
      return apiState.backups;
    } catch (err) {
      if (!silent) toast('Could not load snapshots: ' + err.message, true);
      return [];
    }
  }

  async function createSnapshot(label) {
    if (!apiState.available || !apiState.cloudAdminReady || !getAuthBearer()) {
      return toast('Sign in with Google first to create a snapshot.', true);
    }
    const chosenLabel = label || `Snapshot ${new Date().toLocaleDateString()}`;
    try {
      const res = await apiFetch('/api/backups', {
        method: 'POST',
        body: JSON.stringify({ label: chosenLabel, state: typeof db === 'object' ? db : undefined })
      });
      await loadBackups(true);
      toast(`✓ Saved snapshot: ${res.backup?.label || chosenLabel}`);
      return res.backup;
    } catch (err) {
      toast('Snapshot failed: ' + err.message, true);
      return null;
    }
  }

  async function restoreBackup(id) {
    if (!id) return;
    if (!confirm('Restore this snapshot? Your current progress will be replaced.')) return;
    try {
      const res = await apiFetch(`/api/backups/${encodeURIComponent(id)}/restore`, { method: 'POST' });
      if (res.state && typeof loadDB === 'function') {
        db = loadDB(res.state);
        try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {}
        if (typeof renderAll === 'function') renderAll();
        if (typeof renderStudyHours === 'function') renderStudyHours();
        if (typeof renderStreakHeatmap === 'function') renderStreakHeatmap();
      }
      toast('✓ Snapshot restored');
    } catch (err) {
      toast('Restore failed: ' + err.message, true);
    }
  }

  async function openInsights() {
    if (!apiState.available || !apiState.cloudAdminReady || !getAuthBearer()) {
      return toast('Sign in with Google first to generate study insights.', true);
    }
    try {
      const insights = await apiFetch('/api/analytics/preview', {
        method: 'POST',
        body: JSON.stringify({ state: typeof db === 'object' ? db : {} })
      });
      apiState.lastInsights = insights;
      if (typeof openModal !== 'function') return;
      const subjRows = (insights.subjects || []).map(s => `
        <div class="between" style="padding:5px 0;border-bottom:1px solid var(--line);font-size:12px">
          <b>${escapeHtml(s.subject)}</b>
          <span>${s.completedLectures}/${s.totalLectures} lectures (${s.completionPct}%) · ${s.ncertReadsTotal}× NCERT</span>
        </div>
      `).join('');
      const recRows = (insights.recommendations || []).map(r => `<li style="margin:4px 0">${escapeHtml(r)}</li>`).join('');
      openModal(`
        <h2>📊 Study Insights</h2>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin:10px 0">
          <span class="tag">${insights.daysLeft} days to NEET</span>
          <span class="tag">🔥 ${insights.study?.currentStreak || 0}d streak (best ${insights.study?.bestStreak || 0}d)</span>
          <span class="tag">${insights.study?.totalHours || 0}h total logged</span>
          <span class="tag">Mocks: ${insights.mocks?.count || 0} (avg ${insights.mocks?.averageScore || 0}/720)</span>
        </div>
        <div style="margin-top:10px">${subjRows}</div>
        <div class="notice" style="margin-top:12px">
          <b>Next Recommended Actions</b>
          <ul style="margin:6px 0 0 18px;padding:0;font-size:12px">${recRows}</ul>
        </div>
        <div class="row" style="margin-top:14px;justify-content:flex-end">
          <button type="button" class="primary" onclick="closeEditModal()">Done</button>
        </div>
      `);
    } catch (err) {
      toast('Could not load insights: ' + err.message, true);
    }
  }

  async function downloadExport() {
    if (!apiState.available || !apiState.cloudAdminReady || !getAuthBearer()) {
      return toast('Sign in with Google first to export your account backup.', true);
    }
    try {
      const token = getAuthBearer();
      const res = await fetch('/api/export', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: 'no-store'
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `neet-tracker-2028-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('✓ Backup JSON downloaded');
    } catch (err) {
      toast('Export failed: ' + err.message, true);
    }
  }

  window.NeetFullstack = {
    state: apiState,
    init,
    renderCard: renderFullstackCard,
    syncStateToServer,
    loadBackups,
    createSnapshot,
    restoreBackup,
    openInsights,
    downloadExport
  };

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(init, 150);
  });
})();
