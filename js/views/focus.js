// Focus Studio: Subject-Tagged Pomodoro, Stopwatch, Offline Audio & 84-Day Streak Heatmap
import { SUBJECTS } from '../data/syllabus.js';
import { logStudySession, totalHoursForDate } from '../core/state.js';
import { addDays, getActiveSound, getSoundVolume, setSoundVolume, showToast, today, toggleSound } from '../core/utils.js';
import { drawStudyHoursChart } from '../engines/charts.js';

let pomoPresetMin = 25;
let pomoSec = 25 * 60;
let pomoInterval = null;
let focusSubject = 'Physics';

let swStartTs = null;
let swInterval = null;

let onTimerTickCallback = null;

export function registerTimerListener(fn) {
  onTimerTickCallback = fn;
}

export function getLiveTimerText() {
  if (pomoInterval) {
    const m = String(Math.floor(pomoSec / 60)).padStart(2, '0');
    const s = String(pomoSec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }
  if (swStartTs) {
    const sec = Math.floor((Date.now() - swStartTs) / 1000);
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }
  return null;
}

export function setFocusPreset(mins, autoStart = false) {
  clearInterval(pomoInterval);
  pomoInterval = null;
  pomoPresetMin = mins;
  pomoSec = mins * 60;
  if (autoStart) startPomodoro();
  if (onTimerTickCallback) onTimerTickCallback();
}

function startPomodoro() {
  if (pomoInterval) return;
  pomoInterval = setInterval(() => {
    if (pomoSec > 0) {
      pomoSec--;
      const clk = document.getElementById('pomoDisplay');
      if (clk) {
        const m = String(Math.floor(pomoSec / 60)).padStart(2, '0');
        const s = String(pomoSec % 60).padStart(2, '0');
        clk.textContent = `${m}:${s}`;
      }
      if (onTimerTickCallback) onTimerTickCallback();
    } else {
      clearInterval(pomoInterval);
      pomoInterval = null;
      const hrs = +(pomoPresetMin / 60).toFixed(2);
      logStudySession(today(), focusSubject, hrs);
      showToast(`Session complete! +${hrs}h logged to ${focusSubject}`);
      if (onTimerTickCallback) onTimerTickCallback();
    }
  }, 1000);
}

export function renderFocus(container, state) {
  const t = today();
  const pomoM = String(Math.floor(pomoSec / 60)).padStart(2, '0');
  const pomoS = String(pomoSec % 60).padStart(2, '0');
  const swSec = swStartTs ? Math.floor((Date.now() - swStartTs) / 1000) : 0;
  const swFmt = new Date(swSec * 1000).toISOString().slice(11, 19);
  const activeSnd = getActiveSound();
  const goal = Math.max(1, Number(state.dailyGoalHours) || 8);

  // 84-day heatmap
  const cells = [];
  let streak = 0;
  let counting = true;
  for (let i = 0; i < 84; i++) {
    const ds = addDays(t, -i);
    const hrs = totalHoursForDate(ds);
    if (counting) {
      if (hrs > 0) streak++;
      else if (i > 0) counting = false;
    }
    const lv = hrs === 0 ? 0 : hrs < 2 ? 1 : hrs < 4 ? 2 : hrs < 6 ? 3 : 4;
    cells.unshift(`<div class="hm-dot" data-lv="${lv}" title="${ds}: ${hrs.toFixed(1)}h"></div>`);
  }

  container.innerHTML = `
    <div class="stack">
      <div class="grid-2">
        <!-- Pomodoro Studio -->
        <section class="card">
          <div class="between" style="margin-bottom:10px">
            <h2>Focus Pomodoro</h2>
            <select id="focusSubSelect" style="width:140px;height:34px">
              ${SUBJECTS.map(s => `<option ${focusSubject === s.label ? 'selected' : ''}>${s.label}</option>`).join('')}
            </select>
          </div>
          <div class="row" style="margin-bottom:12px">
            ${[25, 50, 90, 15].map(m => `
              <button class="sm ${pomoPresetMin === m ? 'primary' : ''}" data-pomo-min="${m}">${m === 90 ? '90m Sprint' : m + 'm'}</button>
            `).join('')}
          </div>
          <div class="between" style="padding:16px;border-radius:14px;background:var(--surface-2);border:1px solid var(--line)">
            <strong id="pomoDisplay" class="mono" style="font-size:38px;letter-spacing:-1px">${pomoM}:${pomoS}</strong>
            <div class="row">
              <button class="primary" id="btnPomoToggle">${pomoInterval ? '⏸ Pause' : '▶ Start'}</button>
              <button id="btnPomoReset">↺ Reset</button>
            </div>
          </div>

          <h3 style="margin-top:16px">Stopwatch + Manual Log</h3>
          <div class="between" style="padding:12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line);margin-top:6px">
            <strong id="swDisplay" class="mono" style="font-size:24px">${swFmt}</strong>
            <div class="row">
              <button class="sm primary" id="btnSwStart">${swStartTs ? 'Running...' : '▶ Start'}</button>
              <button class="sm" id="btnSwStop">■ Stop &amp; Save</button>
            </div>
          </div>
          <div class="row" style="margin-top:10px">
            <input id="manStudyDate" type="date" value="${t}" style="max-width:150px">
            <input id="manStudyHrs" type="number" step="0.25" min="0.25" placeholder="Hours (e.g. 2.5)" style="flex:1">
            <button class="primary sm" id="btnManStudy">+ Log Hours</button>
          </div>
        </section>

        <!-- Offline Ambient Sound Studio -->
        <section class="card">
          <h2>Offline Ambient Sound Studio</h2>
          <p class="small" style="margin:0 0 12px">Zero-network synthesized focus audio using Web Audio API</p>
          <div class="grid-2" style="gap:10px">
            ${[
              ['brown', 'Brown Noise', 'Deep low-pass focus blanket'],
              ['rain', 'Soft Rain', 'Gentle filtered ambient wash'],
              ['gamma40', '40Hz Gamma Beat', 'Alertness binaural carrier'],
              ['drone432', '432Hz Drone', 'Calm harmonic study tone']
            ].map(([id, title, sub]) => `
              <button class="stack" data-snd="${id}" style="align-items:flex-start;text-align:left;padding:12px;border-radius:13px;${activeSnd === id ? 'border-color:var(--primary);background:color-mix(in srgb,var(--primary) 14%,var(--surface-2))' : ''}">
                <b style="font-size:13px">${title}</b>
                <span class="small" style="white-space:normal">${sub}</span>
              </button>
            `).join('')}
          </div>
          <div class="row" style="margin-top:14px">
            <span class="small">Volume</span>
            <input id="sndVolume" type="range" min="0" max="1" step="0.05" value="${getSoundVolume()}" style="flex:1;height:auto;padding:0;border:0;background:transparent">
          </div>
        </section>
      </div>

      <!-- Analytics + 84-Day Streak -->
      <div class="grid-2">
        <section class="card">
          <h2>14-Day Study Hours vs. Goal (${goal}h)</h2>
          <div class="chart-box"><canvas id="studyTrendChart"></canvas></div>
        </section>

        <section class="card">
          <div class="between" style="margin-bottom:10px">
            <h2>12-Week Study Consistency</h2>
            <span class="tag ok">${streak} Day Streak</span>
          </div>
          <div class="heatmap-84">${cells.join('')}</div>
        </section>
      </div>
    </div>
  `;

  container.querySelector('#focusSubSelect')?.addEventListener('change', e => {
    focusSubject = e.target.value;
  });

  container.querySelectorAll('[data-pomo-min]').forEach(btn => {
    btn.addEventListener('click', () => {
      setFocusPreset(Number(btn.dataset.pomoMin), false);
      renderFocus(container, state);
    });
  });

  container.querySelector('#btnPomoToggle')?.addEventListener('click', () => {
    if (pomoInterval) {
      clearInterval(pomoInterval);
      pomoInterval = null;
    } else {
      startPomodoro();
    }
    if (onTimerTickCallback) onTimerTickCallback();
    renderFocus(container, state);
  });

  container.querySelector('#btnPomoReset')?.addEventListener('click', () => {
    setFocusPreset(pomoPresetMin, false);
    renderFocus(container, state);
  });

  container.querySelector('#btnSwStart')?.addEventListener('click', () => {
    if (swStartTs) return;
    swStartTs = Date.now();
    swInterval = setInterval(() => {
      const el = document.getElementById('swDisplay');
      if (el && swStartTs) {
        const sec = Math.floor((Date.now() - swStartTs) / 1000);
        el.textContent = new Date(sec * 1000).toISOString().slice(11, 19);
      }
      if (onTimerTickCallback) onTimerTickCallback();
    }, 1000);
    if (onTimerTickCallback) onTimerTickCallback();
    renderFocus(container, state);
  });

  container.querySelector('#btnSwStop')?.addEventListener('click', () => {
    if (!swStartTs) return;
    const hrs = Math.max(0.05, +((Date.now() - swStartTs) / 3600000).toFixed(2));
    clearInterval(swInterval);
    swInterval = null;
    swStartTs = null;
    logStudySession(today(), focusSubject, hrs);
    if (onTimerTickCallback) onTimerTickCallback();
    showToast(`Saved ${hrs}h to ${focusSubject}`);
  });

  container.querySelector('#btnManStudy')?.addEventListener('click', () => {
    const ds = container.querySelector('#manStudyDate').value || today();
    const h = Number(container.querySelector('#manStudyHrs').value);
    if (!isFinite(h) || h <= 0) return showToast('Enter valid study hours.', true);
    logStudySession(ds, focusSubject, h);
    showToast(`Logged ${h}h (${focusSubject}) for ${ds}`);
  });

  container.querySelectorAll('[data-snd]').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleSound(btn.dataset.snd);
      renderFocus(container, state);
    });
  });

  container.querySelector('#sndVolume')?.addEventListener('input', e => setSoundVolume(e.target.value));

  requestAnimationFrame(() => drawStudyHoursChart('studyTrendChart', goal));
}
