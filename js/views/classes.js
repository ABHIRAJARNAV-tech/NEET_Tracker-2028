// Classes View: Log Class Entry with Manual/Imported Classification + Linked DPP/KNQ/KPP Practice + 299+ History
import { NEET_SYLLABUS, SUBJECTS } from '../data/syllabus.js';
import { mapLegacyChapterId } from '../data/legacyMigrator.js';
import { mutateState } from '../core/state.js';
import { esc, showToast, today } from '../core/utils.js';

let classFilters = { query: '', sourceType: '', subject: '', status: '' };

export function renderClasses(container, state) {
  const filtered = (state.classes || []).filter(c => {
    const stype = c.sourceType || (String(c.id || '').startsWith('pdf-') ? 'imported' : 'manual');
    if (classFilters.sourceType && stype !== classFilters.sourceType) return false;
    if (classFilters.subject && c.subject !== classFilters.subject) return false;
    if (classFilters.status && c.status !== classFilters.status) return false;
    if (classFilters.query && !(c.chapter + ' ' + c.topic + ' ' + c.lectureNo).toLowerCase().includes(classFilters.query.toLowerCase())) return false;
    return true;
  }).slice().reverse();

  const chapterOptions = sub => NEET_SYLLABUS.filter(c => c.subject === sub).map(c => `<option value="${esc(c.name)}"></option>`).join('');

  container.innerHTML = `
    <div class="stack">
      <section class="card">
        <h2>Log Class Entry</h2>
        <div class="row" style="margin-top:8px">
          <div class="field">
            <label>Subject</label>
            <select id="clsSub">${SUBJECTS.map(s => `<option>${s.label}</option>`).join('')}</select>
          </div>
          <div class="field" style="min-width:215px">
            <label>Classification</label>
            <select id="clsSourceType">
              <option value="manual">Manual · Current Chapter</option>
              <option value="imported">Imported · 1-Slot Queue</option>
            </select>
          </div>
          <div class="field" style="min-width:190px">
            <label>Chapter Name</label>
            <input id="clsChap" list="clsChapList" placeholder="Chapter name">
            <datalist id="clsChapList">${chapterOptions('Physics')}</datalist>
          </div>
          <div class="field" style="max-width:110px">
            <label>Lecture No.</label>
            <input id="clsNo" placeholder="e.g. 05">
          </div>
          <div class="field" style="max-width:145px">
            <label>Class Date</label>
            <input id="clsDate" type="date" value="${today()}">
          </div>
          <div class="field" style="max-width:120px">
            <label>Duration (min)</label>
            <input id="clsDur" type="number" min="15" value="105">
          </div>
        </div>

        <div class="field" style="margin-top:10px">
          <label>Lecture Topic / Notes</label>
          <input id="clsTopic" placeholder="Topic covered in class">
        </div>

        <!-- Separate Linked DPP / KNQ / KPP Practice Cards -->
        <div style="margin-top:12px;padding:13px;border:1px solid var(--line);border-radius:14px;background:var(--surface-2)">
          <h3 style="margin:0 0 3px">Practice completed with this class</h3>
          <p class="small" style="margin:0 0 10px">Select each practice type separately. Counts are saved individually in Practice.</p>
          <div class="grid-3">
            ${['DPP', 'KNQ', 'KPP'].map(src => `
              <div style="padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--surface)">
                <label class="row" style="cursor:pointer;margin-bottom:8px">
                  <input class="check" type="checkbox" id="chk-${src}" data-prac-toggle="${src}">
                  <b>${src}</b>
                </label>
                <div class="grid-2" style="gap:8px">
                  <div class="field"><label>Questions</label><input id="att-${src}" type="number" min="0" value="0" disabled></div>
                  <div class="field"><label>Correct</label><input id="cor-${src}" type="number" min="0" value="0" disabled></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="row" style="margin-top:12px;justify-content:flex-end">
          <button class="primary" id="btnAddClass">+ Add Class</button>
        </div>
      </section>

      <section class="card">
        <div class="between" style="margin-bottom:10px">
          <h2>Lecture History (${filtered.length})</h2>
          <div class="row">
            <input id="clsSearch" placeholder="Search chapter, topic, lecture..." value="${esc(classFilters.query)}" style="width:210px">
            <select id="clsSrcF" style="width:175px">
              <option value="">All Sources</option>
              <option value="imported" ${classFilters.sourceType === 'imported' ? 'selected' : ''}>Imported · 1-Slot</option>
              <option value="manual" ${classFilters.sourceType === 'manual' ? 'selected' : ''}>Manual · Current</option>
            </select>
            <select id="clsSubF" style="width:135px">
              <option value="">All Subjects</option>
              ${SUBJECTS.map(s => `<option ${classFilters.subject === s.label ? 'selected' : ''}>${s.label}</option>`).join('')}
            </select>
            <select id="clsStatF" style="width:125px">
              <option value="">All Status</option>
              <option value="completed" ${classFilters.status === 'completed' ? 'selected' : ''}>Completed</option>
              <option value="pending" ${classFilters.status === 'pending' ? 'selected' : ''}>Pending</option>
            </select>
          </div>
        </div>

        ${filtered.length ? `
          <div class="table-wrap">
            <table>
              <thead><tr><th>Subject &amp; Chapter</th><th>Lecture / Topic</th><th>Date</th><th>Duration</th><th>Source</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${filtered.map(c => {
                  const stype = c.sourceType || (String(c.id || '').startsWith('pdf-') ? 'imported' : 'manual');
                  return `
                    <tr>
                      <td><b>${esc(c.chapter)}</b><div class="small">${esc(c.subject)}</div></td>
                      <td>${c.lectureNo ? `Lec ${esc(c.lectureNo)} · ` : ''}${esc(c.topic || '—')}</td>
                      <td class="mono small">${c.date}</td>
                      <td class="small">${c.durationMin ? `${c.durationMin}m` : '—'}</td>
                      <td><span class="tag ${stype === 'imported' ? '' : 'purple'}">${stype === 'imported' ? '1-Slot' : 'Current'}</span></td>
                      <td><span class="tag ${c.status === 'completed' ? 'ok' : 'warn'}">${esc(c.status)}</span></td>
                      <td>
                        <div class="row" style="flex-wrap:nowrap">
                          <button class="sm" data-cls-toggle="${c.id}">${c.status === 'completed' ? 'Pending' : 'Complete'}</button>
                          <button class="sm danger" data-cls-del="${c.id}">✕</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty-state">No lectures match this filter.</div>`}
      </section>
    </div>
  `;

  container.querySelector('#clsSub')?.addEventListener('change', e => {
    const dl = container.querySelector('#clsChapList');
    if (dl) dl.innerHTML = chapterOptions(e.target.value);
  });

  container.querySelectorAll('[data-prac-toggle]').forEach(cb => {
    cb.addEventListener('change', () => {
      const src = cb.dataset.pracToggle;
      container.querySelector(`#att-${src}`).disabled = !cb.checked;
      container.querySelector(`#cor-${src}`).disabled = !cb.checked;
    });
  });

  container.querySelector('#btnAddClass')?.addEventListener('click', () => {
    const subject = container.querySelector('#clsSub').value;
    const sourceType = container.querySelector('#clsSourceType').value;
    const chapter = container.querySelector('#clsChap').value.trim();
    if (!chapter) return showToast('Enter a chapter name first.', true);
    const lectureNo = container.querySelector('#clsNo').value.trim();
    const date = container.querySelector('#clsDate').value || today();
    const durationMin = Math.max(10, Number(container.querySelector('#clsDur').value) || 90);
    const topic = container.querySelector('#clsTopic').value.trim();

    const linkedRecords = [];
    ['DPP', 'KNQ', 'KPP'].forEach(src => {
      if (container.querySelector(`#chk-${src}`)?.checked) {
        const attempted = Math.max(0, Number(container.querySelector(`#att-${src}`).value) || 0);
        const correct = Math.min(attempted, Math.max(0, Number(container.querySelector(`#cor-${src}`).value) || 0));
        if (attempted > 0) linkedRecords.push({ source: src, attempted, correct });
      }
    });

    mutateState(s => {
      s.classes.push({
        id: 'c-' + Date.now(),
        subject,
        chapter,
        lectureNo,
        date,
        durationMin,
        topic,
        status: 'completed',
        sourceType
      });
      if (sourceType === 'manual') s.currentChapters[subject] = chapter;
      const chId = mapLegacyChapterId(subject, chapter);
      if (chId) {
        s.chapterProgress[chId] = s.chapterProgress[chId] || { lecturesDone: 0, ncertReads: 0, dppDone: false, pyqAttempted: 0, pyqCorrect: 0 };
        s.chapterProgress[chId].lecturesDone += 1;
        if (linkedRecords.some(r => r.source === 'DPP')) s.chapterProgress[chId].dppDone = true;
      }
      linkedRecords.forEach((r, i) => {
        s.practice.push({ id: `p-${Date.now()}-${i}`, date, subject, chapter, source: r.source, attempted: r.attempted, correct: r.correct, notes: topic });
      });
    });
    showToast(`Logged ${subject}: ${chapter}${linkedRecords.length ? ` + ${linkedRecords.map(r => r.source).join(', ')}` : ''}`);
  });

  container.querySelectorAll('[data-cls-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      mutateState(s => {
        const c = s.classes.find(x => x.id === btn.dataset.clsToggle);
        if (c) c.status = c.status === 'completed' ? 'pending' : 'completed';
      });
    });
  });

  container.querySelectorAll('[data-cls-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      mutateState(s => { s.classes = s.classes.filter(x => x.id !== btn.dataset.clsDel); });
      showToast('Lecture entry removed');
    });
  });

  const bindF = (sel, key, evt = 'change') => {
    container.querySelector(sel)?.addEventListener(evt, e => {
      classFilters[key] = e.target.value;
      renderClasses(container, state);
      if (sel === '#clsSearch') {
        const inp = container.querySelector('#clsSearch');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }
    });
  };
  bindF('#clsSearch', 'query', 'input');
  bindF('#clsSrcF', 'sourceType');
  bindF('#clsSubF', 'subject');
  bindF('#clsStatF', 'status');
}
