// Dedicated Backlog Manager & Smart Daily Planner (Daily Target + Finish by Target Date)
import { SUBJECTS } from '../data/syllabus.js';
import { mutateState } from '../core/state.js';
import { esc, showToast, today } from '../core/utils.js';
import { getBacklogPlan } from '../engines/planner.js';

export function renderBacklog(container, state) {
  const plan = getBacklogPlan(state);

  container.innerHTML = `
    <div class="stack">
      <section class="card">
        <div class="between" style="margin-bottom:12px">
          <div>
            <h2>Backlog Manager &amp; Smart Daily Planner</h2>
            <p class="small" style="margin:0">
              <b>${plan.totalPending}</b> pending lectures across <b>${(state.backlogs || []).length}</b> chapters ·
              Daily pace: <b>${plan.perDay}/day</b> · Projected finish: <b>${plan.projectedClearDate}</b>
            </p>
          </div>
          <span class="tag ${plan.totalPending > 15 ? 'warn' : 'ok'}">${plan.totalPending} Pending</span>
        </div>

        <div class="row" style="margin-bottom:14px;padding:12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line)">
          <div class="field" style="min-width:215px;max-width:250px">
            <label>Planning Mode</label>
            <select id="bklMode">
              <option value="daily" ${plan.mode === 'daily' ? 'selected' : ''}>Daily Lecture Target</option>
              <option value="deadline" ${plan.mode === 'deadline' ? 'selected' : ''}>Finish by Target Date</option>
            </select>
          </div>
          ${plan.mode === 'daily' ? `
            <div class="field" style="max-width:160px">
              <label>Lectures / Day</label>
              <input id="bklPace" type="number" min="1" max="10" value="${state.backlogDailyTarget || 3}">
            </div>
          ` : `
            <div class="field" style="max-width:170px">
              <label>Clear By Target Date</label>
              <input id="bklDeadline" type="date" value="${plan.deadline}">
            </div>
          `}
        </div>

        <div class="row" style="margin-bottom:14px">
          <div class="field" style="max-width:140px"><label>Subject</label><select id="bklSub">${SUBJECTS.map(s => `<option>${s.label}</option>`).join('')}</select></div>
          <div class="field" style="min-width:190px"><label>Chapter Name</label><input id="bklChap" placeholder="Chapter with pending lectures"></div>
          <div class="field" style="max-width:110px"><label>Pending</label><input id="bklCount" type="number" min="1" value="5"></div>
          <div class="field" style="max-width:120px"><label>Priority</label><select id="bklPrio"><option>High</option><option>Medium</option><option>Low</option></select></div>
          <div class="field" style="max-width:150px"><label>Target Date</label><input id="bklTarget" type="date" value="${plan.deadline}"></div>
          <div class="field" style="max-width:110px;justify-content:flex-end"><button class="primary" id="btnAddBacklog">+ Add</button></div>
        </div>

        ${(state.backlogs || []).length ? `
          <div class="table-wrap">
            <table>
              <thead><tr><th>Subject / Chapter</th><th>Pending</th><th>Priority</th><th>Target Date</th><th>Action</th></tr></thead>
              <tbody>
                ${state.backlogs.map(b => `
                  <tr>
                    <td><b>${esc(b.chapter)}</b><div class="small">${esc(b.subject)}</div></td>
                    <td class="mono"><b>${b.pendingLectures}</b></td>
                    <td><span class="tag ${b.priority === 'High' ? 'danger' : b.priority === 'Medium' ? 'warn' : ''}">${esc(b.priority)}</span></td>
                    <td class="mono small">${esc(b.targetDate || '—')}</td>
                    <td>
                      <div class="row" style="flex-wrap:nowrap">
                        <button class="sm primary" data-bkl-done="${b.id}">✓ Done 1</button>
                        <button class="sm danger" data-bkl-del="${b.id}">Remove</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty-state">Zero backlog! All chapters are cleared.</div>`}
      </section>
    </div>
  `;

  container.querySelector('#bklMode')?.addEventListener('change', e => {
    mutateState(s => { s.backlogMode = e.target.value; });
  });
  container.querySelector('#bklPace')?.addEventListener('change', e => {
    mutateState(s => { s.backlogDailyTarget = Math.max(1, Number(e.target.value) || 2); });
  });
  container.querySelector('#bklDeadline')?.addEventListener('change', e => {
    if (!e.target.value) return;
    mutateState(s => { s.backlogDeadline = e.target.value; });
  });

  container.querySelector('#btnAddBacklog')?.addEventListener('click', () => {
    const subject = container.querySelector('#bklSub').value;
    const chapter = container.querySelector('#bklChap').value.trim();
    const pendingLectures = Math.max(1, Number(container.querySelector('#bklCount').value) || 1);
    const priority = container.querySelector('#bklPrio').value;
    const targetDate = container.querySelector('#bklTarget').value || today();
    if (!chapter) return showToast('Enter a backlog chapter name.', true);
    mutateState(s => {
      s.backlogs.push({ id: 'b-' + Date.now(), subject, chapter, pendingLectures, priority, targetDate });
    });
    showToast(`Added "${chapter}" to Backlog`);
  });

  container.querySelectorAll('[data-bkl-done]').forEach(btn => {
    btn.addEventListener('click', () => {
      mutateState(s => {
        const b = s.backlogs.find(x => x.id === btn.dataset.bklDone);
        if (b && b.pendingLectures > 0) {
          b.pendingLectures--;
          s.backlogDoneLog.push({ date: today(), chapter: b.chapter });
        }
        s.backlogs = s.backlogs.filter(x => x.pendingLectures > 0);
      });
      showToast('Backlog lecture cleared!');
    });
  });

  container.querySelectorAll('[data-bkl-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      mutateState(s => { s.backlogs = s.backlogs.filter(x => x.id !== btn.dataset.bklDel); });
      showToast('Backlog entry removed');
    });
  });
}
