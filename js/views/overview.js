// Overview Dashboard: 4 KPIs, 6-Filter Daily Task Widget, Subject Progress, Recent Lectures & Charts
import { SUBJECTS } from '../data/syllabus.js';
import { mutateState } from '../core/state.js';
import { addDays, esc, showToast, today } from '../core/utils.js';
import { computeReadiness } from '../engines/analytics.js';
import { drawSubjectDistributionPie, drawSubjectMasteryChart } from '../engines/charts.js';
import { getOneSlotSchedule, getSpacedRepetitions } from '../engines/planner.js';

let taskFilter = 'all';

export function renderOverview(container, state, { navigate, openQuickClass }) {
  const t = today();
  const readiness = computeReadiness(state);
  const impCount = (state.classes || []).filter(c => c.sourceType === 'imported').length;
  const manCount = (state.classes || []).length - impCount;
  const activeCurCount = SUBJECTS.filter(s => (state.currentChapters?.[s.id] || '').trim()).length;

  const pracAtt = (state.practice || []).reduce((s, p) => s + (Number(p.attempted) || 0), 0);
  const pracCor = (state.practice || []).reduce((s, p) => s + (Number(p.correct) || 0), 0);
  const pracAcc = pracAtt ? `${Math.round((pracCor / pracAtt) * 100)}%` : '—';

  const reps = getSpacedRepetitions(state);
  const oneSlots = getOneSlotSchedule(state, addDays(t, 14));
  const dueCount = reps.filter(r => !r.done && r.date <= t).length + oneSlots.filter(s => !s.done && s.date <= t).length;

  // Build unified filtered tasks
  const combined = [
    ...(state.classes || []).filter(c => c.status !== 'completed').map(c => ({
      cat: 'classes', id: c.id, date: c.date, badge: 'Class', title: `${c.chapter} (Lec ${c.lectureNo || '—'})`, sub: `${c.subject} · ${c.topic}`, done: false
    })),
    ...reps.filter(r => !r.done && r.date <= addDays(t, 7)).map(r => ({
      cat: 'current', id: r.id, date: r.date, badge: r.label, title: r.chapter, sub: `${r.subject} · ${r.topic}`, done: r.done
    })),
    ...oneSlots.filter(s => !s.done && s.date <= addDays(t, 7)).map(s => ({
      cat: 'oneslot', id: s.key, date: s.date, badge: '1-Slot', title: s.chapter, sub: `${s.subject} · ${s.modeLabel}`, done: s.done
    })),
    ...(state.backlogs || []).filter(b => b.pendingLectures > 0).map(b => ({
      cat: 'backlog', id: b.id, date: t, badge: 'Backlog', title: b.chapter, sub: `${b.subject} · ${b.pendingLectures} pending`, done: false
    }))
  ].filter(item => {
    if (taskFilter === 'today') return item.date <= t;
    if (taskFilter === 'upcoming') return item.date > t;
    if (['classes', 'current', 'oneslot', 'backlog'].includes(taskFilter)) return item.cat === taskFilter;
    return true;
  }).sort((a, b) => a.date.localeCompare(b.date));

  const recentClasses = (state.classes || []).slice(-6).reverse();

  container.innerHTML = `
    <div class="stack">
      <div class="grid-4">
        <div class="kpi-card"><small>Total Lectures</small><strong class="mono">${(state.classes || []).length}</strong><div class="kpi-sub">${impCount} Imported · ${manCount} Manual</div></div>
        <div class="kpi-card"><small>Revisions Due/Overdue</small><strong class="mono">${dueCount}</strong><div class="kpi-sub">Spaced Rep + 1-Slot</div></div>
        <div class="kpi-card"><small>Active Current Chapters</small><strong class="mono">${activeCurCount} / 4</strong><div class="kpi-sub">Synced with Manual Classes</div></div>
        <div class="kpi-card"><small>MCQ Practice Accuracy</small><strong class="mono">${pracAcc}</strong><div class="kpi-sub">${pracCor} correct of ${pracAtt} MCQs</div></div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="between" style="margin-bottom:8px">
            <h2>Daily Task</h2>
            <span class="tag">${combined.length} shown</span>
          </div>
          <div class="pill-tabs" style="margin-bottom:10px">
            ${[
              ['all', 'All'], ['today', 'Today'], ['upcoming', 'Upcoming'],
              ['classes', 'Classes'], ['current', 'Current'], ['oneslot', '1-Slot'], ['backlog', 'Backlog']
            ].map(([k, lbl]) => `<button class="pill-tab ${taskFilter === k ? 'active' : ''}" data-ov-f="${k}">${lbl}</button>`).join('')}
          </div>
          <div class="stack" style="max-height:340px;overflow-y:auto">
            ${combined.length ? combined.slice(0, 18).map(it => `
              <div class="between" style="padding:8px 10px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line)">
                <div style="min-width:0;flex:1">
                  <div class="row" style="gap:6px">
                    <span class="tag ${it.date < t ? 'danger' : ''}">${it.date}</span>
                    <span class="tag purple">${esc(it.badge)}</span>
                    <b>${esc(it.title)}</b>
                  </div>
                  <div class="small">${esc(it.sub)}</div>
                </div>
                ${it.cat === 'backlog'
                  ? `<button class="sm primary" data-ov-act="backlog" data-ov-id="${esc(it.id)}">Done 1</button>`
                  : `<input class="check" type="checkbox" data-ov-act="${it.cat}" data-ov-id="${esc(it.id)}">`
                }
              </div>
            `).join('') : `<div class="empty-state">No tasks in this filter.</div>`}
          </div>
        </section>

        <section class="card">
          <div class="between" style="margin-bottom:8px">
            <h2>Subject Progress &amp; Active Chapters</h2>
            <button class="sm primary" id="ovLogBtn">+ Log Class</button>
          </div>
          <div class="stack">
            ${readiness.subStats.map(s => `
              <div style="padding:10px 12px;border-radius:11px;background:var(--surface-2);border:1px solid var(--line)">
                <div class="between">
                  <b style="color:var(${s.colorVar})">${s.label}</b>
                  <span class="mono small">${s.avgMastery}% mastery</span>
                </div>
                <div class="small" style="margin:3px 0">${esc(state.currentChapters?.[s.id] || 'No active chapter')}</div>
                <div class="bar"><i style="width:${s.avgMastery}%;background:var(${s.colorVar})"></i></div>
              </div>
            `).join('')}
          </div>

          <h3 style="margin-top:14px">Recent Lectures</h3>
          <div class="stack">
            ${recentClasses.map(c => `
              <div class="between" style="padding:7px 10px;border-radius:9px;background:var(--surface-2);font-size:12.5px">
                <div><b>${esc(c.chapter)}</b> <span class="small">(${c.subject} · ${c.date})</span></div>
                <span class="tag ${c.status === 'completed' ? 'ok' : 'warn'}">${c.status}</span>
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <div class="grid-2">
        <section class="card">
          <h2>Subject Distribution Pie Chart</h2>
          <div class="chart-box"><canvas id="ovPieChart"></canvas></div>
          <div class="row" style="margin-top:8px;justify-content:center">
            ${SUBJECTS.map(s => `<span class="small"><b style="color:var(${s.colorVar})">●</b> ${s.label}: ${(state.classes || []).filter(c => c.subject === s.id).length}</span>`).join('')}
          </div>
        </section>
        <section class="card">
          <h2>Subject Syllabus Mastery</h2>
          <div class="chart-box"><canvas id="ovBarChart"></canvas></div>
        </section>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-ov-f]').forEach(btn => {
    btn.addEventListener('click', () => { taskFilter = btn.dataset.ovF; renderOverview(container, state, { navigate, openQuickClass }); });
  });
  container.querySelector('#ovLogBtn')?.addEventListener('click', openQuickClass);
  container.querySelectorAll('[data-ov-act]').forEach(el => {
    const evt = el.tagName === 'INPUT' ? 'change' : 'click';
    el.addEventListener(evt, () => {
      const { ovAct, ovId } = el.dataset;
      mutateState(s => {
        if (ovAct === 'classes') {
          const c = s.classes.find(x => x.id === ovId);
          if (c) c.status = 'completed';
        } else if (ovAct === 'current') {
          s.revisionChecks[ovId] = true;
        } else if (ovAct === 'oneslot') {
          s.oneSlotDone[ovId] = true;
        } else if (ovAct === 'backlog') {
          const b = s.backlogs.find(x => x.id === ovId);
          if (b && b.pendingLectures > 0) {
            b.pendingLectures--;
            s.backlogDoneLog.push({ date: today(), chapter: b.chapter });
          }
          s.backlogs = s.backlogs.filter(x => x.pendingLectures > 0);
        }
      });
      showToast('Task updated!');
    });
  });

  requestAnimationFrame(() => {
    drawSubjectDistributionPie('ovPieChart', state.classes, SUBJECTS);
    drawSubjectMasteryChart('ovBarChart', readiness.subStats);
  });
}
