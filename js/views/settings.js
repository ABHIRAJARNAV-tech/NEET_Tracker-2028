// Settings, Themes, Firebase RTDB Sync, Old Tracker Migration & JSON/CSV Backup
import {
  applyTheme,
  exportBackupJSON,
  exportClassesCSV,
  getState,
  importLegacyTrackerData,
  mutateState,
  restoreBackupJSON,
  switchWorkspaceMode
} from '../core/state.js';
import {
  getCloudConfig,
  getSyncStatus,
  pullFromAntigravityCloud,
  pullFromLegacyCloud,
  pushStateToCloud,
  saveCloudConfig,
  startRealtimeSync,
  stopRealtimeListener
} from '../core/firebaseSync.js';
import { closeModal, esc, openModal, showToast } from '../core/utils.js';

const THEMES = [
  { id: 'obsidian', name: 'Nebula Obsidian', desc: 'Deep cosmic indigo with luminous cyan & violet accents' },
  { id: 'daylight', name: 'Solar Daylight', desc: 'High-contrast clean paper light mode for daytime study' },
  { id: 'aurora', name: 'Aurora Lab', desc: 'Teal oceanic dark mode tuned for low eye fatigue' },
  { id: 'ink', name: 'Deep Focus Ink', desc: 'Minimalist slate-noir workspace for distraction-free drills' }
];

export function renderSettings(container, state) {
  const cfg = getCloudConfig();
  const sync = getSyncStatus();

  container.innerHTML = `
    <div class="stack">
      <section class="card">
        <h2>Appearance &amp; Theme Studio</h2>
        <p class="small" style="margin:0 0 12px">Precision themes with automatic high-contrast typography and adaptive canvas charts</p>
        <div class="grid-2">
          ${THEMES.map(th => `
            <button class="stack" data-set-theme="${th.id}" style="align-items:flex-start;text-align:left;padding:14px;border-radius:14px;${state.theme === th.id ? 'border-color:var(--primary);background:color-mix(in srgb,var(--primary) 13%,var(--surface-2))' : ''}">
              <div class="between" style="width:100%">
                <b>${th.name}</b>
                ${state.theme === th.id ? '<span class="tag ok">Active</span>' : ''}
              </div>
              <span class="small" style="white-space:normal">${th.desc}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <!-- Firebase Realtime Database & Legacy Migration -->
      <section class="card">
        <div class="between" style="margin-bottom:10px">
          <div>
            <h2>Firebase Realtime Database &amp; Old Tracker Migration</h2>
            <p class="small" style="margin:0">Real-time sync on your RTDB project + one-click import from legacy <code>neet_os_state</code></p>
          </div>
          <span class="tag ${sync.state === 'synced' ? 'ok' : sync.state === 'offline' ? 'warn' : ''}">${esc(sync.message || sync.state)}</span>
        </div>

        <div class="row" style="margin-bottom:10px">
          <label class="row" style="cursor:pointer">
            <input class="check" type="checkbox" id="fbEnabled" ${cfg.enabled ? 'checked' : ''}>
            <span class="small"><b>Enable Live Firebase RTDB Sync</b></span>
          </label>
        </div>

        <div class="grid-3">
          <div class="field">
            <label>Firebase Database URL</label>
            <input id="fbUrl" value="${esc(cfg.databaseURL)}" placeholder="https://...-default-rtdb.firebaseio.com">
          </div>
          <div class="field">
            <label>Antigravity Sync Node</label>
            <input id="fbSyncNode" value="${esc(cfg.syncNode)}" placeholder="neet_os_antigravity_v1">
          </div>
          <div class="field">
            <label>Old Tracker Source Node</label>
            <input id="fbLegacyNode" value="${esc(cfg.legacyNode)}" placeholder="neet_os_state">
          </div>
        </div>

        <div class="row" style="margin-top:12px">
          <button class="primary" id="btnFbSave">Save &amp; Reconnect</button>
          <button id="btnFbPush">⬆ Push Local to Cloud</button>
          <button id="btnFbPull">⬇ Pull from Cloud</button>
          <button id="btnPullLegacyCloud">↺ Import Live Data from Old Tracker (${esc(cfg.legacyNode)})</button>
        </div>
      </section>

      <div class="grid-2">
        <section class="card">
          <h2>Exam Targets &amp; Daily Goal</h2>
          <div class="stack" style="margin-top:10px">
            <div class="field">
              <label>NEET Exam Date</label>
              <input id="setExamDate" type="date" value="${state.examDate || '2028-05-07'}">
            </div>
            <div class="row">
              <div class="field">
                <label>Mock Target Score (/720)</label>
                <input id="setTargetScore" type="number" min="100" max="720" value="${state.targetScore || 660}">
              </div>
              <div class="field">
                <label>Daily Study Goal (Hours)</label>
                <input id="setDailyHours" type="number" min="1" max="18" step="0.5" value="${state.dailyGoalHours || 8}">
              </div>
            </div>
            <div class="row" style="justify-content:flex-end">
              <button class="primary" id="btnSaveTargets">Save Targets</button>
            </div>
          </div>
        </section>

        <section class="card">
          <h2>Workspace Mode &amp; Data Backup</h2>
          <p class="small" style="margin:0 0 12px">
            Current mode: <span class="tag">${state.mode === 'blank' ? 'Blank Slate' : state.mode === 'legacy' ? 'Old Tracker Data' : 'Demo Dataset'}</span>
            · Lectures loaded: <b class="mono">${(state.classes || []).length}</b>
          </p>
          <div class="stack">
            <div class="row">
              <button class="primary" id="btnExpJson">⬇ Export Full Backup (.json)</button>
              <button id="btnExpCsv">⬇ Export Lectures (.csv)</button>
            </div>
            <div class="row">
              <button id="btnImpJson">⬆ Restore Backup (.json)</button>
              <input id="impJsonInput" type="file" accept=".json,application/json" style="display:none">
            </div>
            <hr style="border:0;border-top:1px solid var(--line);margin:4px 0">
            <div class="row">
              <button id="btnLoadLegacySeed">↺ Load Old Tracker Data (287 Lectures)</button>
              <button id="btnResetSample">Load Demo Dataset</button>
              <button class="danger" id="btnResetBlank">Start Fresh (Blank Slate)</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-set-theme]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyTheme(btn.dataset.setTheme);
      showToast(`Theme switched to ${btn.dataset.setTheme}`);
    });
  });

  container.querySelector('#btnFbSave')?.addEventListener('click', () => {
    const nextCfg = saveCloudConfig({
      enabled: container.querySelector('#fbEnabled').checked,
      databaseURL: container.querySelector('#fbUrl').value,
      syncNode: container.querySelector('#fbSyncNode').value,
      legacyNode: container.querySelector('#fbLegacyNode').value
    });
    if (!nextCfg.enabled) {
      stopRealtimeListener();
      showToast('Firebase cloud sync paused (local-only)');
    } else {
      startRealtimeSync({
        getLocalState: getState,
        onCloudState: () => {},
        onLegacyBootstrap: legacyObj => importLegacyTrackerData(legacyObj, { skipCloud: true })
      });
      showToast('Firebase RTDB config saved & reconnecting...');
    }
    renderSettings(container, state);
  });

  container.querySelector('#btnFbPush')?.addEventListener('click', async () => {
    const ok = await pushStateToCloud(getState());
    showToast(ok ? 'Pushed local state to Firebase RTDB!' : 'Cloud push failed — check connection', !ok);
    renderSettings(container, getState());
  });

  container.querySelector('#btnFbPull')?.addEventListener('click', async () => {
    try {
      const cloudVal = await pullFromAntigravityCloud();
      if (!cloudVal) return showToast('No cloud snapshot found on sync node yet.', true);
      restoreBackupJSON(JSON.stringify(cloudVal));
      showToast('Pulled latest state from Firebase RTDB!');
    } catch (err) {
      showToast(`Pull failed: ${err.message}`, true);
    }
  });

  container.querySelector('#btnPullLegacyCloud')?.addEventListener('click', async () => {
    try {
      const legacyVal = await pullFromLegacyCloud();
      if (!legacyVal) {
        importLegacyTrackerData(null);
        showToast('No live cloud record on neet_os_state; loaded local 287-lecture dataset!');
      } else {
        importLegacyTrackerData(legacyVal);
        showToast('Imported live data from old tracker Firebase RTDB!');
      }
    } catch (err) {
      showToast(`RTDB read offline (${err.message}) — use Load Old Tracker Data below`, true);
    }
  });

  container.querySelector('#btnSaveTargets')?.addEventListener('click', () => {
    const examDate = container.querySelector('#setExamDate').value || '2028-05-07';
    const targetScore = Math.max(100, Math.min(720, Number(container.querySelector('#setTargetScore').value) || 660));
    const dailyGoalHours = Math.max(1, Math.min(18, Number(container.querySelector('#setDailyHours').value) || 8));
    mutateState(s => {
      s.examDate = examDate;
      s.targetScore = targetScore;
      s.dailyGoalHours = dailyGoalHours;
    });
    showToast('Exam targets & daily goal updated!');
  });

  container.querySelector('#btnExpJson')?.addEventListener('click', () => {
    exportBackupJSON();
    showToast('Backup JSON downloaded');
  });

  container.querySelector('#btnExpCsv')?.addEventListener('click', () => {
    exportClassesCSV();
    showToast('Classes CSV downloaded');
  });

  const fileInp = container.querySelector('#impJsonInput');
  container.querySelector('#btnImpJson')?.addEventListener('click', () => fileInp?.click());
  fileInp?.addEventListener('change', e => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        restoreBackupJSON(reader.result);
        showToast('Backup restored!');
      } catch (err) {
        showToast(err.message, true);
      }
    };
    reader.readAsText(f);
  });

  container.querySelector('#btnLoadLegacySeed')?.addEventListener('click', () => {
    openModal(`
      <h2>Load Old Tracker Data?</h2>
      <p class="small">Imports all 287 lectures, 71 backlog items, 6 DPP logs, 1-slot queues, and weekly timetable from the original NEET Tracker.</p>
      <div class="row" style="margin-top:16px;justify-content:flex-end">
        <button id="mCancel">Cancel</button>
        <button class="primary" id="mConfirmLegacy">Import Old Tracker Data</button>
      </div>
    `);
    document.getElementById('mCancel')?.addEventListener('click', closeModal);
    document.getElementById('mConfirmLegacy')?.addEventListener('click', () => {
      switchWorkspaceMode('legacy');
      closeModal();
      showToast('Imported all 287 lectures & old tracker data!');
    });
  });

  container.querySelector('#btnResetBlank')?.addEventListener('click', () => {
    openModal(`
      <h2>Start Fresh (Blank Slate)?</h2>
      <p class="small">Keeps the complete 4-subject NEET UG syllabus structure intact while clearing all logs, classes, backlogs, and mock scores.</p>
      <div class="row" style="margin-top:16px;justify-content:flex-end">
        <button id="mCancel">Cancel</button>
        <button class="danger" id="mConfirmBlank">Clear &amp; Start Fresh</button>
      </div>
    `);
    document.getElementById('mCancel')?.addEventListener('click', closeModal);
    document.getElementById('mConfirmBlank')?.addEventListener('click', () => {
      switchWorkspaceMode('blank');
      closeModal();
      showToast('Blank slate ready for Day 1!');
    });
  });

  container.querySelector('#btnResetSample')?.addEventListener('click', () => {
    openModal(`
      <h2>Load Demo Dataset?</h2>
      <p class="small">Populates demo mock scores, mistake vault entries, and study hours for exploring charts.</p>
      <div class="row" style="margin-top:16px;justify-content:flex-end">
        <button id="mCancel">Cancel</button>
        <button class="primary" id="mConfirmSample">Load Demo Data</button>
      </div>
    `);
    document.getElementById('mCancel')?.addEventListener('click', closeModal);
    document.getElementById('mConfirmSample')?.addEventListener('click', () => {
      switchWorkspaceMode('sample');
      closeModal();
      showToast('Demo dataset loaded');
    });
  });
}
