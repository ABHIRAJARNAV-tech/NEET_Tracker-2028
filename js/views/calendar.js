// Dedicated Calendar & Weekly PW Class Schedule View + Edit Weekly Schedule Modal
import { SUBJECTS } from '../data/syllabus.js';
import { mutateState } from '../core/state.js';
import { addDays, closeModal, esc, openModal, showToast, today } from '../core/utils.js';
import { formatSlotMode, getOneSlotSchedule, getSpacedRepetitions } from '../engines/planner.js';

let calDate = new Date();
let selectedDate = today();

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SUB_OPTS = ['None', ...SUBJECTS.map(s => s.label)];

export function renderCalendar(container, state) {
  const y = calDate.getFullYear();
  const m = calDate.getMonth();
  const first = new Date(y, m, 1);
  const start = new Date(y, m, 1 - first.getDay());
  const monthLabel = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const t = today();

  const horizon = addDays(t, 60);
  const slots = getOneSlotSchedule(state, horizon);
  const reps = getSpacedRepetitions(state);
  const pwUntil = state.pwClassesUntil || '2027-02-03';

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(start);
    dt.setDate(start.getDate() + i);
    const ds = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const dow = dt.getDay();
    const wk = state.weeklySchedule?.[dow];
    const hasPw = ds <= pwUntil && wk?.classes?.length;
    const slot = slots.find(s => s.date === ds);
    const dayReps = reps.filter(r => r.date === ds && !r.done);
    cells.push(`
      <button class="cal-cell ${dt.getMonth() !== m ? 'dim' : ''} ${ds === t ? 'today' : ''} ${ds === selectedDate ? 'selected' : ''}" data-cal-ds="${ds}">
        <span class="cal-num">${dt.getDate()}</span>
        ${hasPw ? `<span class="cal-chip">${wk.classes.join(' + ')}</span>` : ''}
        ${slot ? `<span class="cal-chip purple">1S: ${esc(slot.subject)}</span>` : ''}
        ${dayReps.length ? `<span class="cal-chip warn">${dayReps.length} Rev</span>` : ''}
      </button>
    `);
  }

  const selDow = new Date(selectedDate + 'T00:00:00').getDay();
  const selWk = state.weeklySchedule?.[selDow];
  const selSlot = slots.find(s => s.date === selectedDate);
  const selReps = reps.filter(r => r.date === selectedDate);

  container.innerHTML = `
    <div class="stack">
      <section class="card">
        <div class="between" style="margin-bottom:12px">
          <h2>Integrated 1-Slot Study Calendar</h2>
          <div class="row" style="align-items:center">
            <label class="home-date-picker">
              <span>PW Classes Until:</span>
              <input type="date" id="pwUntilInp" value="${pwUntil}">
            </label>
            <button class="sm primary" id="btnEditWeekly1">✎ Edit Weekly Schedule</button>
            <div class="row" style="flex-wrap:nowrap;gap:6px">
              <button class="sm" id="calPrev">‹ Prev</button>
              <b style="min-width:128px;text-align:center;white-space:nowrap">${monthLabel}</b>
              <button class="sm" id="calNext">Next ›</button>
            </div>
          </div>
        </div>

        <div class="cal-grid">
          ${DAY_NAMES.map(d => `<div class="cal-head">${d}</div>`).join('')}
          ${cells.join('')}
        </div>

        <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
        <h3>Selected Date: ${selectedDate}</h3>
        <div class="stack" style="margin-top:8px">
          <div class="between" style="padding:8px 10px;border-radius:10px;background:var(--surface-2)">
            <span class="small">PW Classes</span>
            <b>${selectedDate <= pwUntil && selWk?.classes?.length ? selWk.classes.join(' & ') : 'Mock Test / Catch-Up'}</b>
          </div>
          <div class="between" style="padding:8px 10px;border-radius:10px;background:var(--surface-2)">
            <span class="small">1-Slot Revision</span>
            <b>${selSlot ? `${selSlot.subject}: ${esc(selSlot.chapter)} (${selSlot.modeLabel})` : 'Off / Mock Day'}</b>
          </div>
          ${selReps.map(r => `
            <div class="between" style="padding:8px 10px;border-radius:10px;background:var(--surface-2)">
              <span><span class="tag purple">${r.label}</span> <b>${esc(r.chapter)}</b></span>
              <input class="check" type="checkbox" ${r.done ? 'checked' : ''} data-cal-rev="${esc(r.id)}">
            </div>
          `).join('')}
        </div>
      </section>

      <section class="card">
        <div class="between" style="margin-bottom:10px">
          <h2>Weekly PW Class &amp; 1-Slot Revision Schedule</h2>
          <button class="sm primary" id="btnEditWeekly2">✎ Edit Schedule</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Day</th><th>1-Slot Daily Plan</th><th>4:00–5:45 PM</th><th>6:15–8:00 PM / 6:30–8:30 PM</th></tr></thead>
            <tbody>
              ${[1, 2, 3, 4, 5, 6, 0].map(dow => {
                const cfg = state.weeklySchedule?.[dow] || { slot1: 'None', slotMode: 'mock', classes: [] };
                return `
                  <tr>
                    <td><b>${DAY_NAMES[dow]}</b></td>
                    <td>${cfg.slot1 && cfg.slot1 !== 'None' ? `<span class="tag">${esc(cfg.slot1)}</span> <span class="small">${esc(formatSlotMode(cfg.slotMode))}</span>` : '<span class="small">Mock Test &amp; Catch-up</span>'}</td>
                    <td>${cfg.classes?.[0] ? `<span class="tag purple">${esc(cfg.classes[0])}</span>` : '<span class="small">—</span>'}</td>
                    <td>${cfg.classes?.[1] ? `<span class="tag ok">${esc(cfg.classes[1])}</span>` : '<span class="small">—</span>'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  container.querySelector('#pwUntilInp')?.addEventListener('change', e => {
    if (!e.target.value) return;
    mutateState(s => { s.pwClassesUntil = e.target.value; });
    showToast(`PW classes end date set to ${e.target.value}`);
  });
  container.querySelector('#calPrev')?.addEventListener('click', () => {
    calDate = new Date(y, m - 1, 1);
    renderCalendar(container, state);
  });
  container.querySelector('#calNext')?.addEventListener('click', () => {
    calDate = new Date(y, m + 1, 1);
    renderCalendar(container, state);
  });
  container.querySelectorAll('[data-cal-ds]').forEach(btn => {
    btn.addEventListener('click', () => { selectedDate = btn.dataset.calDs; renderCalendar(container, state); });
  });
  container.querySelectorAll('[data-cal-rev]').forEach(cb => {
    cb.addEventListener('change', () => mutateState(s => { s.revisionChecks[cb.dataset.calRev] = cb.checked; }));
  });

  const openWeeklyModal = () => {
    openModal(`
      <h2>Edit Weekly PW &amp; 1-Slot Schedule</h2>
      <div class="stack" style="margin-top:10px">
        ${[1, 2, 3, 4, 5, 6, 0].map(dow => {
          const cfg = state.weeklySchedule?.[dow] || { slot1: 'None', slotMode: 'mock', classes: [] };
          return `
            <div style="padding:10px;border-radius:11px;background:var(--surface-2);border:1px solid var(--line)">
              <b style="display:block;margin-bottom:6px">${DAY_NAMES[dow]}</b>
              <div class="grid-3" style="gap:8px">
                <div class="field"><label>1-Slot Subject</label><select data-wk-s1="${dow}">${SUB_OPTS.map(o => `<option ${cfg.slot1 === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
                <div class="field"><label>4:00 PM Class</label><select data-wk-c1="${dow}">${SUB_OPTS.map(o => `<option ${(cfg.classes?.[0] || 'None') === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
                <div class="field"><label>6:15 PM Class</label><select data-wk-c2="${dow}">${SUB_OPTS.map(o => `<option ${(cfg.classes?.[1] || 'None') === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="row" style="margin-top:14px;justify-content:flex-end">
        <button id="wkCancel">Cancel</button>
        <button class="primary" id="wkSave">Save Weekly Schedule</button>
      </div>
    `);
    document.getElementById('wkCancel')?.addEventListener('click', closeModal);
    document.getElementById('wkSave')?.addEventListener('click', () => {
      mutateState(s => {
        [1, 2, 3, 4, 5, 6, 0].forEach(dow => {
          const slot1 = document.querySelector(`[data-wk-s1="${dow}"]`).value;
          const c1 = document.querySelector(`[data-wk-c1="${dow}"]`).value;
          const c2 = document.querySelector(`[data-wk-c2="${dow}"]`).value;
          const prevMode = s.weeklySchedule?.[dow]?.slotMode || 'rev_prac';
          s.weeklySchedule[dow] = {
            slot1,
            slotMode: slot1 === 'None' ? 'mock' : (prevMode === 'mock' ? 'rev_prac' : prevMode),
            classes: [c1, c2].filter(x => x && x !== 'None')
          };
        });
      });
      closeModal();
      showToast('Weekly schedule updated!');
    });
  };
  container.querySelector('#btnEditWeekly1')?.addEventListener('click', openWeeklyModal);
  container.querySelector('#btnEditWeekly2')?.addEventListener('click', openWeeklyModal);
}
