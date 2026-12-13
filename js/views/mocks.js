// Mock Tests & Analytics Studio (720-Mark Logger, Trajectory, Subject Mix & Practice Summary)
import { SUBJECTS } from '../data/syllabus.js';
import { mutateState } from '../core/state.js';
import { esc, showToast, today } from '../core/utils.js';
import { getMockSummary } from '../engines/analytics.js';
import { drawMockTrajectoryChart, drawSubjectDistributionPie } from '../engines/charts.js';

export function renderMocks(container, state) {
  const sum = getMockSummary(state);
  const pAtt = (state.practice || []).reduce((s, p) => s + (Number(p.attempted) || 0), 0);
  const pCor = (state.practice || []).reduce((s, p) => s + (Number(p.correct) || 0), 0);

  container.innerHTML = `
    <div class="stack">
      <div class="grid-4">
        <div class="kpi-card"><small>Mocks Logged</small><strong class="mono">${sum.mocks.length}</strong><div class="kpi-sub">Total full/part tests</div></div>
        <div class="kpi-card"><small>Latest Score</small><strong class="mono">${sum.latest ? `${sum.latest.total}/720` : '—'}</strong><div class="kpi-sub">${sum.latest ? esc(sum.latest.title) : 'Log first test'}</div></div>
        <div class="kpi-card"><small>Best Score</small><strong class="mono">${sum.best ? `${sum.best}/720` : '—'}</strong><div class="kpi-sub">Target: ${sum.target}/720</div></div>
        <div class="kpi-card"><small>Average Score</small><strong class="mono">${sum.avg ? `${sum.avg}/720` : '—'}</strong><div class="kpi-sub">${sum.latest ? (sum.delta >= 0 ? `+${sum.delta} above target` : `${sum.delta} vs target`) : 'Track trajectory'}</div></div>
      </div>

      <div class="grid-2">
        <section class="card">
          <h2>Log 720-Mark Mock Exam</h2>
          <div class="row" style="margin-top:8px">
            <div class="field" style="flex:2"><label>Test Name</label><input id="mkTitle" placeholder="e.g. Major Test 05"></div>
            <div class="field"><label>Date</label><input id="mkDate" type="date" value="${today()}"></div>
          </div>
          <div class="grid-4" style="margin-top:8px">
            <div class="field"><label>Physics (/180)</label><input id="mkPhy" type="number" min="-45" max="180" value="150"></div>
            <div class="field"><label>Chemistry (/180)</label><input id="mkChem" type="number" min="-45" max="180" value="155"></div>
            <div class="field"><label>Botany (/180)</label><input id="mkBot" type="number" min="-45" max="180" value="165"></div>
            <div class="field"><label>Zoology (/180)</label><input id="mkZoo" type="number" min="-45" max="180" value="165"></div>
          </div>
          <div class="between" style="margin-top:10px;padding:9px 12px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line)">
            <span class="small">Auto-calculated Total</span>
            <strong class="mono" id="mkTotalPreview" style="font-size:18px;color:var(--primary)">635 / 720</strong>
          </div>
          <div class="field" style="margin-top:8px">
            <label>Exam Analysis / Weak Areas</label>
            <input id="mkNotes" placeholder="e.g. Key takeaways, silly mistakes">
          </div>
          <div class="row" style="margin-top:12px;justify-content:flex-end">
            <button class="primary" id="btnSaveMock">+ Save Mock Score</button>
          </div>
        </section>

        <section class="card">
          <h2>Score vs. Target Trajectory</h2>
          <div class="chart-box" style="height:260px;margin-top:8px"><canvas id="mockStudioChart"></canvas></div>
        </section>
      </div>

      <div class="grid-2">
        <section class="card">
          <h2>Subject Lecture Mix</h2>
          <div class="chart-box"><canvas id="mockMixPie"></canvas></div>
          <div class="row" style="margin-top:8px;justify-content:center">
            ${SUBJECTS.map(s => `<span class="small"><b style="color:var(${s.colorVar})">●</b> ${s.label}: ${(state.classes || []).filter(c => c.subject === s.id).length}</span>`).join('')}
          </div>
        </section>

        <section class="card">
          <h2>Practice &amp; Mistake Vault Summary</h2>
          <div class="stack" style="margin-top:10px">
            <div class="between" style="padding:10px;border-radius:10px;background:var(--surface-2)"><span class="small">Total MCQs Attempted</span><b class="mono">${pAtt} (${pCor} Correct)</b></div>
            <div class="between" style="padding:10px;border-radius:10px;background:var(--surface-2)"><span class="small">Open Mistake Vault Items</span><b class="mono">${(state.mistakes || []).filter(m => m.status === 'open').length}</b></div>
            <div class="between" style="padding:10px;border-radius:10px;background:var(--surface-2)"><span class="small">Target Score</span><b class="mono">${sum.target} / 720</b></div>
          </div>
        </section>
      </div>

      <section class="card">
        <h2>Mock Test History</h2>
        ${sum.mocks.length ? `
          <div class="table-wrap" style="margin-top:10px">
            <table>
              <thead><tr><th>Date</th><th>Test Title</th><th>Phy</th><th>Chem</th><th>Bot</th><th>Zoo</th><th>Total</th><th>Notes</th><th></th></tr></thead>
              <tbody>
                ${sum.mocks.slice().reverse().map(m => {
                  const tot = (Number(m.phy) || 0) + (Number(m.chem) || 0) + (Number(m.bot) || 0) + (Number(m.zoo) || 0);
                  return `
                    <tr>
                      <td class="mono small">${m.date}</td>
                      <td><b>${esc(m.title)}</b></td>
                      <td class="mono">${m.phy}</td>
                      <td class="mono">${m.chem}</td>
                      <td class="mono">${m.bot}</td>
                      <td class="mono">${m.zoo}</td>
                      <td><span class="tag ${tot >= sum.target ? 'ok' : ''}">${tot}/720</span></td>
                      <td class="small">${esc(m.notes || '—')}</td>
                      <td><button class="sm danger" data-mk-del="${m.id}">✕</button></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty-state" style="margin-top:10px">No mock tests logged yet.</div>`}
      </section>
    </div>
  `;

  const updatePreview = () => {
    const sumVal = ['#mkPhy', '#mkChem', '#mkBot', '#mkZoo']
      .reduce((acc, sel) => acc + (Number(container.querySelector(sel)?.value) || 0), 0);
    const el = container.querySelector('#mkTotalPreview');
    if (el) el.textContent = `${sumVal} / 720`;
  };
  ['#mkPhy', '#mkChem', '#mkBot', '#mkZoo'].forEach(sel => {
    container.querySelector(sel)?.addEventListener('input', updatePreview);
  });

  container.querySelector('#btnSaveMock')?.addEventListener('click', () => {
    const title = container.querySelector('#mkTitle').value.trim() || `Mock Test #${sum.mocks.length + 1}`;
    const date = container.querySelector('#mkDate').value || today();
    const phy = Math.min(180, Number(container.querySelector('#mkPhy').value) || 0);
    const chem = Math.min(180, Number(container.querySelector('#mkChem').value) || 0);
    const bot = Math.min(180, Number(container.querySelector('#mkBot').value) || 0);
    const zoo = Math.min(180, Number(container.querySelector('#mkZoo').value) || 0);
    const notes = container.querySelector('#mkNotes').value.trim();
    mutateState(s => {
      s.mocks.push({ id: 'm-' + Date.now(), date, title, phy, chem, bot, zoo, notes });
    });
    showToast(`Saved "${title}" (${phy + chem + bot + zoo}/720)`);
  });

  container.querySelectorAll('[data-mk-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      mutateState(s => { s.mocks = s.mocks.filter(m => m.id !== btn.dataset.mkDel); });
    });
  });

  requestAnimationFrame(() => {
    drawMockTrajectoryChart('mockStudioChart', sum.mocks, sum.target);
    drawSubjectDistributionPie('mockMixPie', state.classes, SUBJECTS);
  });
}
