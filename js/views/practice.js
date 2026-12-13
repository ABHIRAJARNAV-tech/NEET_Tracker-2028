// Dedicated Practice View: 7-Source MCQ Practice Log (DPP/KNQ/KPP/NCERT/PYQ/Module/Test) + Mistake Vault
import { SUBJECTS } from '../data/syllabus.js';
import { mapLegacyChapterId } from '../data/legacyMigrator.js';
import { mutateState } from '../core/state.js';
import { esc, showToast, today } from '../core/utils.js';

const SOURCES = ['DPP', 'KNQ', 'KPP', 'NCERT', 'PYQ', 'Module', 'Test'];
let vaultFilter = { category: '', status: '' };

export function renderPractice(container, state) {
  const prac = (state.practice || []).slice().reverse();
  const mistakes = (state.mistakes || []).filter(m => {
    if (vaultFilter.category && m.category !== vaultFilter.category) return false;
    if (vaultFilter.status && m.status !== vaultFilter.status) return false;
    return true;
  }).slice().reverse();

  container.innerHTML = `
    <div class="stack">
      <section class="card">
        <h2>MCQ Question Practice Log</h2>
        <div class="row" style="margin-top:8px">
          <div class="field"><label>Subject</label><select id="pSub">${SUBJECTS.map(s => `<option>${s.label}</option>`).join('')}</select></div>
          <div class="field" style="min-width:190px"><label>Chapter</label><input id="pChap" placeholder="Chapter name"></div>
          <div class="field" style="max-width:130px"><label>Source</label><select id="pSrc">${SOURCES.map(s => `<option>${s}</option>`).join('')}</select></div>
          <div class="field" style="max-width:140px"><label>Date</label><input id="pDate" type="date" value="${today()}"></div>
          <div class="field" style="max-width:105px"><label>Attempted</label><input id="pAtt" type="number" min="1" value="30"></div>
          <div class="field" style="max-width:105px"><label>Correct</label><input id="pCor" type="number" min="0" value="27"></div>
        </div>
        <div class="row" style="margin-top:10px">
          <input id="pNotes" placeholder="Weak concepts / time taken / notes" style="flex:1">
          <button class="primary" id="btnAddPrac">+ Log Practice</button>
        </div>

        <h3 style="margin-top:16px">Practice History (${prac.length})</h3>
        ${prac.length ? `
          <div class="table-wrap" style="margin-top:8px">
            <table>
              <thead><tr><th>Date</th><th>Subject / Chapter</th><th>Source</th><th>Attempted</th><th>Correct</th><th>Accuracy</th><th>Notes</th><th></th></tr></thead>
              <tbody>
                ${prac.map(p => `
                  <tr>
                    <td class="mono small">${p.date}</td>
                    <td><b>${esc(p.chapter)}</b><div class="small">${esc(p.subject)}</div></td>
                    <td><span class="tag">${esc(p.source)}</span></td>
                    <td class="mono">${p.attempted}</td>
                    <td class="mono">${p.correct}</td>
                    <td><b class="mono">${p.attempted ? Math.round((p.correct / p.attempted) * 100) : 0}%</b></td>
                    <td class="small">${esc(p.notes || '—')}</td>
                    <td><button class="sm danger" data-p-del="${p.id}">✕</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty-state" style="margin-top:8px">No practice sessions logged yet.</div>`}
      </section>

      <section class="card">
        <div class="between" style="margin-bottom:10px">
          <div>
            <h2>Mistake Vault &amp; Concept Error Log</h2>
            <p class="small" style="margin:0">Capture missed NCERT lines, formula slips, and conceptual gaps</p>
          </div>
          <button class="sm no-print" id="btnPrintVault">Print Revision Sheet</button>
        </div>

        <div class="row no-print" style="margin-bottom:10px">
          <select id="mvSub" style="max-width:130px">${SUBJECTS.map(s => `<option>${s.label}</option>`).join('')}</select>
          <input id="mvChap" placeholder="Chapter" style="max-width:190px">
          <select id="mvCat" style="max-width:170px">
            <option>Conceptual Gap</option><option>NCERT Line Missed</option><option>Formula Forgotten</option><option>Calculation / Silly Error</option><option>Time Pressure</option>
          </select>
          <input id="mvQ" placeholder="Question / Mistake summary" style="flex:1;min-width:180px">
          <input id="mvFix" placeholder="Golden takeaway / rule" style="flex:1;min-width:180px">
          <button class="primary sm" id="btnAddMistake">+ Log Error</button>
        </div>

        <div class="row no-print" style="margin-bottom:10px">
          <select id="mvFilterCat" style="max-width:190px">
            <option value="">All Categories</option>
            ${['Conceptual Gap', 'NCERT Line Missed', 'Formula Forgotten', 'Calculation / Silly Error', 'Time Pressure'].map(c => `<option ${vaultFilter.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
          <select id="mvFilterStatus" style="max-width:150px">
            <option value="">All Status</option>
            <option value="open" ${vaultFilter.status === 'open' ? 'selected' : ''}>Open</option>
            <option value="resolved" ${vaultFilter.status === 'resolved' ? 'selected' : ''}>Resolved</option>
          </select>
        </div>

        <div class="stack">
          ${mistakes.length ? mistakes.map(m => `
            <div class="between" style="padding:10px 12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line)">
              <div style="flex:1;min-width:0">
                <div class="row" style="gap:6px;margin-bottom:3px">
                  <span class="tag ${m.status === 'open' ? 'warn' : 'ok'}">${m.status}</span>
                  <span class="tag purple">${esc(m.category)}</span>
                  <b>${esc(m.subject)} · ${esc(m.chapter)}</b>
                </div>
                <div style="font-size:13px;font-weight:700">${esc(m.question)}</div>
                <div class="small" style="color:var(--ok);margin-top:2px">Takeaway: ${esc(m.fix)}</div>
              </div>
              <div class="row no-print">
                <button class="sm" data-mv-toggle="${m.id}">${m.status === 'open' ? 'Resolve' : 'Reopen'}</button>
                <button class="sm danger" data-mv-del="${m.id}">✕</button>
              </div>
            </div>
          `).join('') : `<div class="empty-state">No mistakes in this filter.</div>`}
        </div>
      </section>
    </div>
  `;

  container.querySelector('#btnAddPrac')?.addEventListener('click', () => {
    const subject = container.querySelector('#pSub').value;
    const chapter = container.querySelector('#pChap').value.trim() || 'General';
    const source = container.querySelector('#pSrc').value;
    const date = container.querySelector('#pDate').value || today();
    const attempted = Math.max(1, Number(container.querySelector('#pAtt').value) || 0);
    const correct = Math.min(attempted, Math.max(0, Number(container.querySelector('#pCor').value) || 0));
    const notes = container.querySelector('#pNotes').value.trim();

    mutateState(s => {
      s.practice.push({ id: 'p-' + Date.now(), date, subject, chapter, source, attempted, correct, notes });
      const chId = mapLegacyChapterId(subject, chapter);
      if (chId && source === 'DPP') {
        s.chapterProgress[chId] = s.chapterProgress[chId] || { lecturesDone: 0, ncertReads: 0, dppDone: false, pyqAttempted: 0, pyqCorrect: 0 };
        s.chapterProgress[chId].dppDone = true;
      }
    });
    showToast(`Logged ${source} (${correct}/${attempted}) for ${chapter}`);
  });

  container.querySelectorAll('[data-p-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      mutateState(s => { s.practice = s.practice.filter(x => x.id !== btn.dataset.pDel); });
    });
  });

  container.querySelector('#btnAddMistake')?.addEventListener('click', () => {
    const q = container.querySelector('#mvQ').value.trim();
    if (!q) return showToast('Enter a mistake summary.', true);
    const subject = container.querySelector('#mvSub').value;
    const chapter = container.querySelector('#mvChap').value.trim() || 'General';
    const category = container.querySelector('#mvCat').value;
    const fix = container.querySelector('#mvFix').value.trim() || 'Review NCERT & concept notes';
    mutateState(s => {
      s.mistakes.push({ id: 'mv-' + Date.now(), date: today(), subject, chapter, category, question: q, fix, status: 'open' });
    });
    showToast('Added error to Mistake Vault');
  });

  container.querySelectorAll('[data-mv-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      mutateState(s => {
        const m = s.mistakes.find(x => x.id === btn.dataset.mvToggle);
        if (m) m.status = m.status === 'open' ? 'resolved' : 'open';
      });
    });
  });

  container.querySelectorAll('[data-mv-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      mutateState(s => { s.mistakes = s.mistakes.filter(x => x.id !== btn.dataset.mvDel); });
    });
  });

  container.querySelector('#mvFilterCat')?.addEventListener('change', e => { vaultFilter.category = e.target.value; renderPractice(container, state); });
  container.querySelector('#mvFilterStatus')?.addEventListener('change', e => { vaultFilter.status = e.target.value; renderPractice(container, state); });
  container.querySelector('#btnPrintVault')?.addEventListener('click', () => window.print());
}
