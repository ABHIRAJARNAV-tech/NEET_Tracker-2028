// App Router, Floating Bottom Nav + Chronograph FAB Sync, Command Palette (Ctrl+K) & Firebase Live Sync
import { NEET_SYLLABUS, SUBJECTS } from './data/syllabus.js';
import { applyCloudSnapshot, applyTheme, getState, importLegacyTrackerData, mutateState, subscribe } from './core/state.js';
import { onSyncStatus, startRealtimeSync } from './core/firebaseSync.js';
import { closeModal, esc, openModal, showToast, today } from './core/utils.js';
import { renderHome } from './views/home.js';
import { renderOverview } from './views/overview.js';
import { renderSyllabus, setSyllabusFilter } from './views/syllabus.js';
import { renderClasses } from './views/classes.js';
import { renderRevision } from './views/revision.js';
import { renderCalendar } from './views/calendar.js';
import { renderMocks } from './views/mocks.js';
import { renderPractice } from './views/practice.js';
import { renderBacklog } from './views/backlog.js';
import { renderAiIntel } from './views/aiIntel.js';
import { getLiveTimerText, registerTimerListener, renderFocus, setFocusPreset } from './views/focus.js';
import { renderSettings } from './views/settings.js';

const VIEWS = {
  home: { title: 'Home', render: renderHome },
  overview: { title: 'Overview', render: renderOverview },
  syllabus: { title: 'Tracker', render: renderSyllabus },
  classes: { title: 'Classes', render: renderClasses },
  revision: { title: 'Revision', render: renderRevision },
  calendar: { title: 'Calendar & Schedule', render: renderCalendar },
  mocks: { title: 'Mock Tests & Analytics', render: renderMocks },
  practice: { title: 'Practice & Mistake Vault', render: renderPractice },
  backlog: { title: 'Backlog', render: renderBacklog },
  aiIntel: { title: 'AI Intel', render: renderAiIntel },
  focus: { title: 'Focus & Sound Studio', render: renderFocus },
  settings: { title: 'Settings', render: renderSettings }
};

let currentView = 'home';

function navigate(viewId, opts = {}) {
  if (!VIEWS[viewId]) return;
  currentView = viewId;
  if (viewId === 'syllabus' && opts.subject !== undefined) {
    setSyllabusFilter({ subject: opts.subject, query: opts.query || '' });
  }
  renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openQuickClassModal() {
  openModal(`
    <h2>Quick Log Class</h2>
    <div class="row" style="margin-top:10px">
      <div class="field"><label>Subject</label><select id="qcSub">${SUBJECTS.map(s => `<option>${s.label}</option>`).join('')}</select></div>
      <div class="field" style="min-width:200px">
        <label>Chapter</label>
        <input id="qcChap" list="qcChapList" placeholder="Type or choose chapter">
        <datalist id="qcChapList">${NEET_SYLLABUS.map(c => `<option value="${esc(c.name)}"></option>`).join('')}</datalist>
      </div>
    </div>
    <div class="row" style="margin-top:8px">
      <div class="field"><label>Lecture No.</label><input id="qcNo" placeholder="e.g. 08"></div>
      <div class="field"><label>Topic</label><input id="qcTopic" placeholder="Covered topic"></div>
    </div>
    <div class="row" style="margin-top:14px;justify-content:flex-end">
      <button id="qcCancel">Cancel</button>
      <button class="primary" id="qcSave">Save Lecture</button>
    </div>
  `);
  document.getElementById('qcCancel')?.addEventListener('click', closeModal);
  document.getElementById('qcSave')?.addEventListener('click', () => {
    const subject = document.getElementById('qcSub').value;
    const chapter = document.getElementById('qcChap').value.trim();
    if (!chapter) return showToast('Enter a chapter name.', true);
    const lectureNo = document.getElementById('qcNo').value.trim();
    const topic = document.getElementById('qcTopic').value.trim();
    mutateState(s => {
      s.classes.push({ id: 'c-' + Date.now(), subject, chapter, lectureNo, date: today(), durationMin: 95, topic, status: 'completed', sourceType: 'manual' });
      s.currentChapters[subject] = chapter;
    });
    closeModal();
    showToast(`Logged ${subject}: ${chapter}`);
  });
}

function openQuickMockModal() {
  openModal(`
    <h2>Quick Log Mock Test</h2>
    <div class="row" style="margin-top:10px">
      <div class="field" style="flex:2"><label>Title</label><input id="qmTitle" placeholder="e.g. Major Test 05"></div>
      <div class="field"><label>Date</label><input id="qmDate" type="date" value="${today()}"></div>
    </div>
    <div class="grid-4" style="margin-top:8px">
      <div class="field"><label>Phy</label><input id="qmPhy" type="number" max="180" value="150"></div>
      <div class="field"><label>Chem</label><input id="qmChem" type="number" max="180" value="155"></div>
      <div class="field"><label>Bot</label><input id="qmBot" type="number" max="180" value="165"></div>
      <div class="field"><label>Zoo</label><input id="qmZoo" type="number" max="180" value="165"></div>
    </div>
    <div class="row" style="margin-top:14px;justify-content:flex-end">
      <button id="qmCancel">Cancel</button>
      <button class="primary" id="qmSave">Save Mock</button>
    </div>
  `);
  document.getElementById('qmCancel')?.addEventListener('click', closeModal);
  document.getElementById('qmSave')?.addEventListener('click', () => {
    const title = document.getElementById('qmTitle').value.trim() || 'Mock Exam';
    const date = document.getElementById('qmDate').value || today();
    const phy = Number(document.getElementById('qmPhy').value) || 0;
    const chem = Number(document.getElementById('qmChem').value) || 0;
    const bot = Number(document.getElementById('qmBot').value) || 0;
    const zoo = Number(document.getElementById('qmZoo').value) || 0;
    mutateState(s => { s.mocks.push({ id: 'm-' + Date.now(), date, title, phy, chem, bot, zoo, notes: '' }); });
    closeModal();
    showToast(`Saved ${title} (${phy + chem + bot + zoo}/720)`);
  });
}

function openCommandPalette() {
  const bd = document.getElementById('cmdBackdrop');
  const inp = document.getElementById('cmdInput');
  if (!bd || !inp) return;
  bd.classList.add('open');
  inp.value = '';
  renderCommandResults('');
  setTimeout(() => inp.focus(), 20);
}

function closeCommandPalette() {
  document.getElementById('cmdBackdrop')?.classList.remove('open');
}

function renderCommandResults(q) {
  const host = document.getElementById('cmdResults');
  if (!host) return;
  const query = q.trim().toLowerCase();
  const items = [
    ...Object.entries(VIEWS).map(([id, v]) => ({ label: `Go to ${v.title}`, tag: 'View', action: () => navigate(id) })),
    { label: 'Quick Log Class', tag: 'Action', action: openQuickClassModal },
    { label: 'Quick Log Mock Score', tag: 'Action', action: openQuickMockModal },
    { label: 'Start 25m Focus Pomodoro', tag: 'Timer', action: () => { setFocusPreset(25, true); navigate('focus'); } },
    { label: 'Switch Theme: Solar Daylight', tag: 'Theme', action: () => applyTheme('daylight') },
    { label: 'Switch Theme: Nebula Obsidian', tag: 'Theme', action: () => applyTheme('obsidian') },
    { label: 'Switch Theme: Aurora Lab', tag: 'Theme', action: () => applyTheme('aurora') },
    ...NEET_SYLLABUS
      .filter(ch => !query || ch.name.toLowerCase().includes(query) || ch.subject.toLowerCase().includes(query))
      .slice(0, 8)
      .map(ch => ({
        label: ch.name,
        tag: `${ch.subject} · C${ch.classLevel}`,
        action: () => navigate('syllabus', { subject: ch.subject, query: ch.name })
      }))
  ].filter(it => !query || it.label.toLowerCase().includes(query) || it.tag.toLowerCase().includes(query));

  host.innerHTML = items.slice(0, 12).map((it, idx) => `
    <button class="cmd-item ${idx === 0 ? 'selected' : ''}" data-cmd-idx="${idx}">
      <span>${esc(it.label)}</span>
      <span class="tag">${esc(it.tag)}</span>
    </button>
  `).join('') || '<div class="empty-state">No matching commands or chapters</div>';

  host.querySelectorAll('[data-cmd-idx]').forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      closeCommandPalette();
      items[idx].action();
    });
  });
}

function syncFabTimerBadge() {
  const fab = document.getElementById('timerFabBtn');
  const badge = document.getElementById('timerFabLiveBadge');
  if (!fab || !badge) return;
  const live = getLiveTimerText();
  fab.classList.toggle('running', Boolean(live));
  if (live) badge.textContent = live;
}

function syncNavState(state) {
  document.documentElement.dataset.theme = state.theme || 'obsidian';
  document.querySelectorAll('.bottom-nav [data-nav]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === currentView);
  });
  syncFabTimerBadge();
}

function renderApp() {
  const state = getState();
  syncNavState(state);
  const host = document.getElementById('viewHost');
  if (!host) return;
  VIEWS[currentView].render(host, state, {
    navigate,
    openQuickClass: openQuickClassModal,
    openQuickMock: openQuickMockModal
  });
}

window.addEventListener('DOMContentLoaded', () => {
  registerTimerListener(syncFabTimerBadge);
  subscribe(renderApp);

  document.getElementById('brandHomeBtn')?.addEventListener('click', () => navigate('home'));
  document.getElementById('topCmdBtn')?.addEventListener('click', openCommandPalette);
  document.getElementById('timerFabBtn')?.addEventListener('click', () => navigate('focus'));
  document.querySelectorAll('.bottom-nav [data-nav]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.nav));
  });

  document.getElementById('modalBackdrop')?.addEventListener('click', e => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.getElementById('cmdBackdrop')?.addEventListener('click', e => {
    if (e.target.id === 'cmdBackdrop') closeCommandPalette();
  });
  document.getElementById('cmdInput')?.addEventListener('input', e => renderCommandResults(e.target.value));

  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    } else if (e.key === 'Escape') {
      closeCommandPalette();
      closeModal();
    }
  });

  window.addEventListener('resize', () => {
    clearTimeout(window._antigravRz);
    window._antigravRz = setTimeout(() => renderApp(), 180);
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  onSyncStatus(st => {
    const pill = document.getElementById('cloudSyncPill');
    if (pill) {
      pill.textContent = st.state === 'synced' ? 'Synced' : st.state === 'connecting' ? 'Syncing' : st.state === 'disabled' ? 'Paused' : 'Offline';
      pill.className = `tag ${st.state === 'synced' ? 'ok' : st.state === 'offline' ? 'warn' : ''}`;
      pill.title = st.message || '';
    }
  });

  startRealtimeSync({
    getLocalState: getState,
    onCloudState: cloudObj => applyCloudSnapshot(cloudObj),
    onLegacyBootstrap: legacyObj => {
      importLegacyTrackerData(legacyObj, { skipCloud: true });
      showToast('Migrated live data from old tracker!');
    }
  });

  renderApp();
});
