// Revision View: 1-Slot Revision (Today's Slot Card + Table + Editable Queues) & Current Chapter Sub-Tab
import { SUBJECTS } from '../data/syllabus.js';
import { mutateState } from '../core/state.js';
import { addDays, esc, showToast, today } from '../core/utils.js';
import { getOneSlotSchedule, getSpacedRepetitions } from '../engines/planner.js';

let revSubtab = 'oneslot';
let slotFilter = 'due';
let slotSubFilter = '';

export function renderRevision(container, state) {
  const t = today();
  const refDate = t < (state.oneSlotStartDate || t) ? state.oneSlotStartDate : t;
  const schedule = getOneSlotSchedule(state, addDays(refDate, 45));
  const todaySlots = schedule.filter(s => s.date === refDate);

  const filteredSlots = schedule.filter(s => {
    if (slotSubFilter && s.subject !== slotSubFilter) return false;
    if (slotFilter === 'due') return !s.done && s.date <= refDate;
    if (slotFilter === 'upcoming') return !s.done && s.date > refDate;
    if (slotFilter === 'done') return s.done;
    return true;
  });

  const reps = getSpacedRepetitions(state);

  container.innerHTML = `
    <div class="stack">
      <div class="pill-tabs">
        <button class="pill-tab ${revSubtab === 'oneslot' ? 'active' : ''}" data-rev-sub="oneslot">1-Slot Revision</button>
        <button class="pill-tab ${revSubtab === 'current' ? 'active' : ''}" data-rev-sub="current">Current Chapter (${reps.filter(r => !r.done && r.date <= t).length} due)</button>
      </div>

      ${revSubtab === 'oneslot' ? `
        <section class="card">
          <div class="between" style="margin-bottom:12px">
            <div>
              <h2>1-Slot Daily Revision Scheduler</h2>
              <p class="small" style="margin:0">Cycles daily through your priority chapter queues</p>
            </div>
            <div class="row">
              <span class="small">Start Date:</span>
              <input type="date" id="oneSlotStartInp" value="${state.oneSlotStartDate || t}" style="width:150px;height:34px">
            </div>
          </div>

          ${todaySlots.length ? todaySlots.map(ts => `
            <div style="padding:14px;border-radius:14px;background:var(--surface-2);border:1px solid var(--line);margin-bottom:12px">
              <div class="between">
                <span class="tag">Today's 1-Slot · ${esc(ts.subject)} (${ts.date})</span>
                <span class="tag purple">${esc(ts.modeLabel)} · Cycle ${ts.cycle} (#${ts.orderIndex}/${ts.totalInQueue})</span>
              </div>
              <h3 style="font-size:18px;margin:10px 0">${esc(ts.chapter)}</h3>
              <label class="row" style="cursor:pointer;font-weight:750">
                <input class="check" type="checkbox" ${ts.done ? 'checked' : ''} data-slot-done="${esc(ts.key)}">
                <span>Mark Today's 1-Slot Complete</span>
              </label>
            </div>
          `).join('') : `<div class="tag warn" style="margin-bottom:12px">Today (${refDate}) is a Mock Test &amp; Catch-Up Day</div>`}

          <div class="row" style="margin-bottom:10px">
            <select id="slotFilterSel" style="max-width:160px">
              <option value="due" ${slotFilter === 'due' ? 'selected' : ''}>Due &amp; Overdue</option>
              <option value="upcoming" ${slotFilter === 'upcoming' ? 'selected' : ''}>Upcoming</option>
              <option value="done" ${slotFilter === 'done' ? 'selected' : ''}>Completed</option>
              <option value="all" ${slotFilter === 'all' ? 'selected' : ''}>All</option>
            </select>
            <select id="slotSubSel" style="max-width:150px">
              <option value="">All Subjects</option>
              ${SUBJECTS.map(s => `<option ${slotSubFilter === s.label ? 'selected' : ''}>${s.label}</option>`).join('')}
            </select>
          </div>

          ${filteredSlots.length ? `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Subject</th><th>Chapter</th><th>Daily Mode</th><th>Cycle</th><th>Status</th><th>Done</th></tr></thead>
                <tbody>
                  ${filteredSlots.slice(0, 24).map(s => `
                    <tr>
                      <td class="mono small">${s.date}</td>
                      <td><span class="tag">${esc(s.subject)}</span></td>
                      <td><b>${esc(s.chapter)}</b></td>
                      <td class="small">${esc(s.modeLabel)}</td>
                      <td class="mono small">C${s.cycle} (#${s.orderIndex}/${s.totalInQueue})</td>
                      <td><span class="tag ${s.done ? 'ok' : s.date < t ? 'danger' : 'warn'}">${s.done ? 'Done' : s.date < t ? 'Overdue' : 'Scheduled'}</span></td>
                      <td><input class="check" type="checkbox" ${s.done ? 'checked' : ''} data-slot-done="${esc(s.key)}"></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty-state">No 1-Slot revisions match this filter.</div>`}
        </section>

        <section class="card">
          <h2>Subject 1-Slot Chapter Queues</h2>
          <div class="grid-2" style="margin-top:10px">
            ${SUBJECTS.map(sub => {
              const list = state.oneSlotQueues?.[sub.id] || [];
              return `
                <div style="padding:12px;border-radius:14px;background:var(--surface-2);border:1px solid var(--line)">
                  <div class="between" style="margin-bottom:8px">
                    <b>${sub.label} Queue (${list.length})</b>
                    <span class="small">↑/↓ reorder</span>
                  </div>
                  <div class="stack" style="max-height:220px;overflow-y:auto">
                    ${list.map((ch, idx) => `
                      <div class="row" style="flex-wrap:nowrap">
                        <span class="mono small" style="width:22px">#${idx + 1}</span>
                        <div style="flex:1;padding:6px 9px;border-radius:8px;background:var(--surface);border:1px solid var(--line);font-size:12px;font-weight:700">${esc(ch)}</div>
                        <button class="sm" data-q-move="${sub.id}|${idx}|-1">↑</button>
                        <button class="sm" data-q-move="${sub.id}|${idx}|1">↓</button>
                        <button class="sm danger" data-q-del="${sub.id}|${idx}">✕</button>
                      </div>
                    `).join('')}
                  </div>
                  <div class="row" style="margin-top:8px">
                    <input placeholder="Add chapter to ${sub.label}..." data-q-add-inp="${sub.id}" style="flex:1;height:34px">
                    <button class="sm primary" data-q-add-btn="${sub.id}">+ Add</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : `
        <section class="card">
          <div class="between" style="margin-bottom:10px">
            <div>
              <h2>Current Chapter Revision (D+1 / D+3 / D+7 / D+14)</h2>
              <p class="small" style="margin:0">Active chapters synced from your Manual Classes</p>
            </div>
            <button class="sm primary" id="btnSyncCur">↻ Sync from Manual Classes</button>
          </div>
          <div class="grid-4" style="margin-bottom:14px">
            ${SUBJECTS.map(s => `
              <div style="padding:10px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line)">
                <b style="font-size:11.5px;color:var(${s.colorVar})">${s.label}</b>
                <input value="${esc(state.currentChapters?.[s.id] || '')}" placeholder="Set active chapter..." data-cur-sub="${s.id}" style="margin-top:5px;height:34px;font-size:12.5px">
              </div>
            `).join('')}
          </div>

          <div class="stack">
            ${reps.filter(r => !r.done).slice(0, 24).map(r => `
              <label class="between" style="padding:9px 12px;border-radius:11px;background:var(--surface-2);border:1px solid var(--line);cursor:pointer">
                <div>
                  <div class="row" style="gap:6px">
                    <span class="tag ${r.date < t ? 'danger' : ''}">${r.date}</span>
                    <span class="tag purple">${r.label}</span>
                    <b>${esc(r.chapter)}</b>
                  </div>
                  <div class="small">${esc(r.subject)} · ${esc(r.topic)}</div>
                </div>
                <input class="check" type="checkbox" data-rev-check="${esc(r.id)}">
              </label>
            `).join('') || `<div class="empty-state">All spaced-repetition checkpoints are complete!</div>`}
          </div>
        </section>
      `}
    </div>
  `;

  container.querySelectorAll('[data-rev-sub]').forEach(btn => {
    btn.addEventListener('click', () => { revSubtab = btn.dataset.revSub; renderRevision(container, state); });
  });
  container.querySelector('#slotFilterSel')?.addEventListener('change', e => { slotFilter = e.target.value; renderRevision(container, state); });
  container.querySelector('#slotSubSel')?.addEventListener('change', e => { slotSubFilter = e.target.value; renderRevision(container, state); });
  container.querySelector('#oneSlotStartInp')?.addEventListener('change', e => {
    if (!e.target.value) return;
    mutateState(s => { s.oneSlotStartDate = e.target.value; });
  });
  container.querySelectorAll('[data-slot-done]').forEach(cb => {
    cb.addEventListener('change', () => {
      mutateState(s => { s.oneSlotDone[cb.dataset.slotDone] = cb.checked; });
      showToast(cb.checked ? '1-Slot marked complete!' : '1-Slot reopened');
    });
  });
  container.querySelectorAll('[data-rev-check]').forEach(cb => {
    cb.addEventListener('change', () => {
      mutateState(s => { s.revisionChecks[cb.dataset.revCheck] = cb.checked; });
      showToast('Revision checkpoint completed!');
    });
  });
  container.querySelectorAll('[data-cur-sub]').forEach(inp => {
    inp.addEventListener('change', () => {
      mutateState(s => { s.currentChapters[inp.dataset.curSub] = inp.value.trim(); });
      showToast(`Updated ${inp.dataset.curSub} active chapter`);
    });
  });
  container.querySelector('#btnSyncCur')?.addEventListener('click', () => {
    mutateState(s => {
      SUBJECTS.forEach(sub => {
        const latest = (s.classes || []).slice().reverse().find(c => c.subject === sub.id && c.sourceType !== 'imported' && String(c.id || '').indexOf('pdf-') !== 0);
        if (latest) s.currentChapters[sub.id] = latest.chapter;
      });
    });
    showToast('Synced active chapters from Manual Classes!');
  });
  container.querySelectorAll('[data-q-move]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [sub, idxStr, dirStr] = btn.dataset.qMove.split('|');
      const i = Number(idxStr), d = Number(dirStr);
      mutateState(s => {
        const arr = s.oneSlotQueues[sub];
        if (!arr || i + d < 0 || i + d >= arr.length) return;
        [arr[i], arr[i + d]] = [arr[i + d], arr[i]];
      });
    });
  });
  container.querySelectorAll('[data-q-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [sub, idxStr] = btn.dataset.qDel.split('|');
      mutateState(s => { s.oneSlotQueues[sub].splice(Number(idxStr), 1); });
    });
  });
  container.querySelectorAll('[data-q-add-btn]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sub = btn.dataset.qAddBtn;
      const val = container.querySelector(`[data-q-add-inp="${sub}"]`)?.value.trim();
      if (!val) return;
      mutateState(s => { s.oneSlotQueues[sub].push(val); });
      showToast(`Added "${val}" to ${sub} queue`);
    });
  });
}
