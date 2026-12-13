// Interactive 4-Subject NEET UG Syllabus Matrix (Desktop Table + Mobile Cards, In-Place Updates)
import { NEET_SYLLABUS, SUBJECTS } from '../data/syllabus.js';
import { mutateState } from '../core/state.js';
import { esc, showToast } from '../core/utils.js';
import { computeChapterMastery } from '../engines/analytics.js';

let filters = { subject: '', classLevel: '', weightage: '', query: '' };

export function setSyllabusFilter(patch) {
  filters = { ...filters, ...patch };
}

export function renderSyllabus(container, state) {
  const rows = NEET_SYLLABUS.filter(ch => {
    if (filters.subject && ch.subject !== filters.subject) return false;
    if (filters.classLevel && ch.classLevel !== filters.classLevel) return false;
    if (filters.weightage && ch.weightage !== filters.weightage) return false;
    if (filters.query && !ch.name.toLowerCase().includes(filters.query.toLowerCase())) return false;
    return true;
  });

  const countLabel = `${rows.length} ${rows.length === 1 ? 'Chapter' : 'Chapters'}`;

  container.innerHTML = `
    <div class="stack">
      <section class="card">
        <div class="between" style="margin-bottom:12px">
          <div>
            <h2>NEET UG Syllabus Mastery Matrix</h2>
            <p class="small" style="margin:0">Track Lectures, NCERT Readings, DPP/Module &amp; PYQ Accuracy with live mastery scoring</p>
          </div>
          <span class="tag" id="sylCountBadge">${countLabel}</span>
        </div>

        <div class="row">
          <div class="field" style="min-width:200px">
            <label>Search Chapter</label>
            <input id="sylSearch" placeholder="e.g. Rotational, Genetics, Thermodynamics..." value="${esc(filters.query)}">
          </div>
          <div class="field" style="max-width:170px">
            <label>Subject</label>
            <select id="sylSub">
              <option value="">All 4 Subjects</option>
              ${SUBJECTS.map(s => `<option value="${s.id}" ${filters.subject === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="max-width:130px">
            <label>Class</label>
            <select id="sylClass">
              <option value="">11 &amp; 12</option>
              <option value="11" ${filters.classLevel === '11' ? 'selected' : ''}>Class 11</option>
              <option value="12" ${filters.classLevel === '12' ? 'selected' : ''}>Class 12</option>
            </select>
          </div>
          <div class="field" style="max-width:150px">
            <label>NEET Weightage</label>
            <select id="sylWeight">
              <option value="">All Weightage</option>
              <option value="High" ${filters.weightage === 'High' ? 'selected' : ''}>High Yield</option>
              <option value="Medium" ${filters.weightage === 'Medium' ? 'selected' : ''}>Medium</option>
              <option value="Low" ${filters.weightage === 'Low' ? 'selected' : ''}>Low</option>
            </select>
          </div>
        </div>
      </section>

      ${rows.length ? `
        <div class="table-wrap desktop-table-only">
          <table>
            <thead>
              <tr>
                <th>Chapter</th>
                <th>Lectures</th>
                <th>NCERT Reads</th>
                <th>DPP</th>
                <th>PYQ Attempted</th>
                <th>PYQ Correct</th>
                <th>Mastery</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(ch => {
                const p = state.chapterProgress?.[ch.id] || {};
                const mastery = computeChapterMastery(ch, p);
                const wClass = ch.weightage === 'High' ? 'warn' : ch.weightage === 'Low' ? '' : 'purple';
                return `
                  <tr data-ch-id="${ch.id}">
                    <td>
                      <div style="font-weight:750">${esc(ch.name)}</div>
                      <div class="row" style="gap:6px;margin-top:3px">
                        <span class="small">${ch.subject} · Class ${ch.classLevel}</span>
                        <span class="tag ${wClass}" style="padding:1px 6px;font-size:10px">${ch.weightage}</span>
                      </div>
                    </td>
                    <td>
                      <div class="row" style="flex-wrap:nowrap;gap:4px">
                        <input type="number" min="0" max="60" value="${Number(p.lecturesDone) || 0}" data-field="lecturesDone" style="width:62px;height:32px">
                        <span class="small mono">/ ${ch.targetLectures}</span>
                      </div>
                    </td>
                    <td>
                      <input type="number" min="0" max="10" value="${Number(p.ncertReads) || 0}" data-field="ncertReads" style="width:62px;height:32px">
                    </td>
                    <td>
                      <input class="check" type="checkbox" ${p.dppDone ? 'checked' : ''} data-field="dppDone">
                    </td>
                    <td>
                      <input type="number" min="0" value="${Number(p.pyqAttempted) || 0}" data-field="pyqAttempted" style="width:74px;height:32px">
                    </td>
                    <td>
                      <input type="number" min="0" value="${Number(p.pyqCorrect) || 0}" data-field="pyqCorrect" style="width:74px;height:32px">
                    </td>
                    <td data-mastery-cell>
                      <b class="mono">${mastery}%</b>
                      <div class="bar" style="width:82px;margin-top:4px"><i style="width:${mastery}%"></i></div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="mobile-cards">
          ${rows.map(ch => {
            const p = state.chapterProgress?.[ch.id] || {};
            const mastery = computeChapterMastery(ch, p);
            return `
              <div class="card compact" data-ch-id="${ch.id}">
                <div class="between">
                  <div>
                    <div style="font-weight:800">${esc(ch.name)}</div>
                    <div class="small">${ch.subject} · Class ${ch.classLevel} · ${ch.weightage} Yield</div>
                  </div>
                  <span class="tag mono" data-mastery-badge>${mastery}%</span>
                </div>
                <div class="bar" style="margin:8px 0"><i data-mastery-bar style="width:${mastery}%"></i></div>
                <div class="grid-2" style="gap:8px;margin-top:8px">
                  <div class="field"><label>Lectures (/ ${ch.targetLectures})</label><input type="number" min="0" value="${Number(p.lecturesDone) || 0}" data-field="lecturesDone"></div>
                  <div class="field"><label>NCERT Reads</label><input type="number" min="0" max="10" value="${Number(p.ncertReads) || 0}" data-field="ncertReads"></div>
                  <div class="field"><label>PYQ Attempted</label><input type="number" min="0" value="${Number(p.pyqAttempted) || 0}" data-field="pyqAttempted"></div>
                  <div class="field"><label>PYQ Correct</label><input type="number" min="0" value="${Number(p.pyqCorrect) || 0}" data-field="pyqCorrect"></div>
                </div>
                <label class="row" style="margin-top:8px;cursor:pointer">
                  <input class="check" type="checkbox" ${p.dppDone ? 'checked' : ''} data-field="dppDone">
                  <span class="small"><b>DPP / Module Complete</b></span>
                </label>
              </div>
            `;
          }).join('')}
        </div>
      ` : `<div class="card"><div class="empty-state">No chapters match the current filters.</div></div>`}
    </div>
  `;

  const bindFilter = (id, key, evt = 'change') => {
    container.querySelector(id)?.addEventListener(evt, e => {
      filters[key] = e.target.value;
      renderSyllabus(container, state);
      if (id === '#sylSearch') {
        const inp = container.querySelector('#sylSearch');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }
    });
  };
  bindFilter('#sylSearch', 'query', 'input');
  bindFilter('#sylSub', 'subject');
  bindFilter('#sylClass', 'classLevel');
  bindFilter('#sylWeight', 'weightage');

  // In-place updates (preserves focus across inputs!)
  container.querySelectorAll('[data-ch-id] [data-field]').forEach(input => {
    input.addEventListener('change', () => {
      const host = input.closest('[data-ch-id]');
      const chId = host.dataset.chId;
      const field = input.dataset.field;
      const val = field === 'dppDone' ? input.checked : Math.max(0, Number(input.value) || 0);
      const chapter = NEET_SYLLABUS.find(c => c.id === chId);

      mutateState(s => {
        s.chapterProgress[chId] = s.chapterProgress[chId] || {};
        s.chapterProgress[chId][field] = val;
        if (field === 'pyqCorrect' && (s.chapterProgress[chId].pyqAttempted || 0) < val) {
          s.chapterProgress[chId].pyqAttempted = val;
        }
        if (field === 'pyqAttempted' && (s.chapterProgress[chId].pyqCorrect || 0) > val) {
          s.chapterProgress[chId].pyqCorrect = val;
        }
      }, { skipRender: true });

      const updated = state.chapterProgress[chId];
      const pyqAInp = host.querySelector('[data-field="pyqAttempted"]');
      const pyqCInp = host.querySelector('[data-field="pyqCorrect"]');
      if (pyqAInp) pyqAInp.value = updated.pyqAttempted || 0;
      if (pyqCInp) pyqCInp.value = updated.pyqCorrect || 0;

      const mastery = computeChapterMastery(chapter, updated);
      const cell = host.querySelector('[data-mastery-cell]');
      if (cell) cell.innerHTML = `<b class="mono">${mastery}%</b><div class="bar" style="width:82px;margin-top:4px"><i style="width:${mastery}%"></i></div>`;
      const badge = host.querySelector('[data-mastery-badge]');
      if (badge) badge.textContent = `${mastery}%`;
      const mBar = host.querySelector('[data-mastery-bar]');
      if (mBar) mBar.style.width = `${mastery}%`;
      showToast(`Saved ${chapter.name} (${mastery}% mastery)`);
    });
  });
}
