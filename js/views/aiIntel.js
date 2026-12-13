// Dedicated AI Intel & Warning Hub View
import { computeReadiness } from '../engines/analytics.js';
import { drawSubjectMasteryChart } from '../engines/charts.js';
import { esc } from '../core/utils.js';

export function renderAiIntel(container, state, { navigate }) {
  const r = computeReadiness(state);
  const C = 2 * Math.PI * 42;
  const dash = ((r.score / 100) * C).toFixed(1);

  container.innerHTML = `
    <div class="stack">
      <section class="card">
        <div class="between">
          <div>
            <h2>AI Intel &amp; Warning Hub</h2>
            <p class="small" style="margin:0">Real-time NEET exam readiness, backlog pressure &amp; spaced-repetition diagnostics</p>
          </div>
          <span class="tag ${r.score >= 70 ? 'ok' : r.score >= 40 ? 'warn' : 'danger'}">${r.score}% Readiness</span>
        </div>

        <div class="row" style="margin-top:16px;gap:20px;align-items:center">
          <div style="position:relative;width:104px;height:104px;flex-shrink:0">
            <svg width="104" height="104" viewBox="0 0 104 104" style="transform:rotate(-90deg)">
              <circle cx="52" cy="52" r="42" fill="none" stroke="var(--ring-track)" stroke-width="9"/>
              <circle cx="52" cy="52" r="42" fill="none" stroke="var(--primary)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${dash} ${C.toFixed(1)}"/>
            </svg>
            <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1">
              <strong class="mono" style="font-size:24px">${r.score}</strong>
              <span class="small" style="font-size:9px;font-weight:800">READY</span>
            </div>
          </div>

          <div class="grid-3" style="flex:1;min-width:240px">
            <div class="kpi-card"><small>Syllabus Mastery</small><strong class="mono">${r.syllabusMastery}%</strong><div class="kpi-sub">Across 72 NEET chapters</div></div>
            <div class="kpi-card"><small>Revision Adherence</small><strong class="mono">${r.revAdherence}%</strong><div class="kpi-sub">Active D+1..D+14 checks</div></div>
            <div class="kpi-card"><small>Backlog Pressure</small><strong class="mono">${r.backlog.totalPending}</strong><div class="kpi-sub">Clears by ${r.backlog.projectedClearDate}</div></div>
          </div>
        </div>
      </section>

      <div class="grid-2">
        <section class="card">
          <h2>Strategic Alerts &amp; Recommendations</h2>
          <div class="stack" style="margin-top:10px">
            ${r.alerts.map(al => `
              <div style="padding:12px;border-radius:12px;background:var(--surface-2);border:1px solid color-mix(in srgb,var(--${al.level === 'warn' ? 'warn' : 'primary'}) 45%,var(--line))">
                <div style="font-weight:800;font-size:13.5px">${esc(al.title)}</div>
                <div class="small" style="margin-top:3px">${esc(al.detail)}</div>
              </div>
            `).join('')}
          </div>
          <div class="row" style="margin-top:12px">
            <button class="primary sm" id="aiGoBacklog">Open Backlog Pacer</button>
            <button class="sm" id="aiGoRev">Open Revisions</button>
            <button class="sm" id="aiGoSyl">Open Tracker</button>
          </div>
        </section>

        <section class="card">
          <h2>Subject Mastery Radar</h2>
          <div class="chart-box" style="margin-top:8px"><canvas id="aiSubChart"></canvas></div>
        </section>
      </div>
    </div>
  `;

  container.querySelector('#aiGoBacklog')?.addEventListener('click', () => navigate('backlog'));
  container.querySelector('#aiGoRev')?.addEventListener('click', () => navigate('revision'));
  container.querySelector('#aiGoSyl')?.addEventListener('click', () => navigate('syllabus'));
  requestAnimationFrame(() => drawSubjectMasteryChart('aiSubChart', r.subStats));
}
