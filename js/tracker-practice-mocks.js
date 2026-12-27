// ── 10. MOCK TESTS, PRACTICE, MISTAKE VAULT & CHAPTER TRACKER ──
function autoCalcMockTotal() {
  const b = parseFloat(document.getElementById('mtBot')?.value);
  const z = parseFloat(document.getElementById('mtZoo')?.value);
  const c = parseFloat(document.getElementById('mtChem')?.value);
  const p = parseFloat(document.getElementById('mtPhy')?.value);
  if ([b, z, c, p].some(v => isFinite(v))) {
    const sum = (isFinite(b) ? b : 0) + (isFinite(z) ? z : 0) + (isFinite(c) ? c : 0) + (isFinite(p) ? p : 0);
    document.getElementById('mtTotal').value = sum;
  }
}

function addMockTestEntry() {
  const name = document.getElementById('mtName').value.trim() || `NEET Mock Test #${(db.mockTests?.length || 0) + 1}`;
  const date = document.getElementById('mtDate').value || today();
  const target = Math.min(720, Math.max(0, +document.getElementById('mtTarget').value || 660));
  const bot = +document.getElementById('mtBot').value || 0;
  const zoo = +document.getElementById('mtZoo').value || 0;
  const chem = +document.getElementById('mtChem').value || 0;
  const phy = +document.getElementById('mtPhy').value || 0;
  const totalInput = document.getElementById('mtTotal').value;
  const total = totalInput !== '' ? +totalInput : (bot + zoo + chem + phy);
  const notes = document.getElementById('mtNotes').value.trim();

  if (!Array.isArray(db.mockTests)) db.mockTests = [];
  db.mockTests.push({ id: 'mt-' + Date.now(), name, date, target, bot, zoo, chem, phy, total, notes });

  ['mtName', 'mtBot', 'mtZoo', 'mtChem', 'mtPhy', 'mtTotal', 'mtNotes'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  saveDB();
  showToast(`🏆 Logged Mock Test: ${total}/720`);
}

function deleteMockTest(id) {
  db.mockTests = (db.mockTests || []).filter(m => m.id !== id);
  saveDB();
  showToast('Mock test deleted');
}

function openEditMockModal(id) {
  const m = (db.mockTests || []).find(x => x.id === id);
  if (!m) return;
  openModal(`
    <h2>✎ Edit Mock Test Score</h2>
    <div class="row">
      <div class="field"><label>Test Name</label><input id="emMtName" value="${esc(m.name)}"></div>
      <div class="field"><label>Exam Date</label><input type="date" id="emMtDate" value="${m.date}"></div>
      <div class="field"><label>Target Score (/720)</label><input type="number" id="emMtTarget" value="${m.target || 660}"></div>
    </div>
    <div class="row" style="margin-top:10px">
      <div class="field"><label>Botany (/180)</label><input type="number" id="emMtBot" value="${m.bot}"></div>
      <div class="field"><label>Zoology (/180)</label><input type="number" id="emMtZoo" value="${m.zoo}"></div>
      <div class="field"><label>Chemistry (/180)</label><input type="number" id="emMtChem" value="${m.chem}"></div>
      <div class="field"><label>Physics (/180)</label><input type="number" id="emMtPhy" value="${m.phy}"></div>
      <div class="field"><label>Total (/720)</label><input type="number" id="emMtTotal" value="${m.total}"></div>
    </div>
    <div class="field" style="margin-top:10px"><label>Analysis / Notes</label><input id="emMtNotes" value="${esc(m.notes || '')}"></div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="primary" onclick="saveEditedMock('${m.id}')">Save Mock Test</button>
    </div>
  `);
}

function saveEditedMock(id) {
  const m = (db.mockTests || []).find(x => x.id === id);
  if (!m) return;
  m.name = document.getElementById('emMtName').value.trim() || m.name;
  m.date = document.getElementById('emMtDate').value || m.date;
  m.target = +document.getElementById('emMtTarget').value || 660;
  m.bot = +document.getElementById('emMtBot').value || 0;
  m.zoo = +document.getElementById('emMtZoo').value || 0;
  m.chem = +document.getElementById('emMtChem').value || 0;
  m.phy = +document.getElementById('emMtPhy').value || 0;
  m.total = +document.getElementById('emMtTotal').value || (m.bot + m.zoo + m.chem + m.phy);
  m.notes = document.getElementById('emMtNotes').value.trim();
  closeEditModal();
  saveDB();
  showToast('✓ Mock test updated');
}

function applyPlus4Minus1() {
  const calc = (cId, wId) => {
    const c = Math.max(0, +document.getElementById(cId)?.value || 0);
    const w = Math.max(0, +document.getElementById(wId)?.value || 0);
    return (c * 4) - w;
  };
  document.getElementById('mtBot').value = calc('mcBotC', 'mcBotW');
  document.getElementById('mtZoo').value = calc('mcZooC', 'mcZooW');
  document.getElementById('mtChem').value = calc('mcChemC', 'mcChemW');
  document.getElementById('mtPhy').value = calc('mcPhyC', 'mcPhyW');
  autoCalcMockTotal();
  showToast('✓ Calculated +4 / -1 scores');
}

function renderMockTests() {
  const list = [...(db.mockTests || [])].sort((a, b) => a.date.localeCompare(b.date));
  const cntEl = document.getElementById('mockCountStat');
  const cntSub = document.getElementById('mockCountSub');
  const latEl = document.getElementById('mockLatestStat');
  const latSub = document.getElementById('mockLatestSub');
  const avgEl = document.getElementById('mockAvgTag');
  const bestEl = document.getElementById('mockBestTag');
  const bestSub = document.getElementById('mockBestSub');
  const trendSub = document.getElementById('mockTrendSub');
  const gapEl = document.getElementById('mockGapSummary');
  const detailEl = document.getElementById('mockLatestDetail');
  const tableEl = document.getElementById('mockHistoryTable');

  if (list.length) {
    const avg = Math.round(list.reduce((s, m) => s + (+m.total || 0), 0) / list.length);
    const best = Math.max(...list.map(m => +m.total || 0));
    const bestTest = list.find(m => (+m.total || 0) === best);
    const latest = list[list.length - 1];
    const prev = list.length > 1 ? list[list.length - 2] : null;
    const prevDiff = prev ? (latest.total - prev.total) : null;
    const gap = (latest.target || 660) - latest.total;

    if (cntEl) cntEl.textContent = String(list.length);
    if (cntSub) cntSub.textContent = `Latest: ${latest.date}`;
    if (latEl) latEl.textContent = `${latest.total} / 720`;
    if (latSub) latSub.textContent = prevDiff === null
      ? `Target: ${latest.target || 660}/720`
      : `${prevDiff >= 0 ? '▲ +' + prevDiff : '▼ ' + prevDiff} vs previous mock`;
    if (avgEl) avgEl.textContent = `${avg} / 720`;
    if (bestEl) bestEl.textContent = `${best} / 720`;
    if (bestSub) bestSub.textContent = bestTest ? esc(bestTest.name) : 'Personal record';
    if (trendSub) trendSub.textContent = `Avg Biology: ${Math.round(list.reduce((s, m) => s + (+m.bot || 0) + (+m.zoo || 0), 0) / list.length)}/360`;
    if (gapEl) gapEl.textContent = gap <= 0 ? `🎉 +${Math.abs(gap)} above target (${latest.date})` : `${gap} marks to target (${latest.date})`;

    if (detailEl) {
      const subs = [
        ['Botany', +latest.bot || 0, 'var(--orange)'],
        ['Zoology', +latest.zoo || 0, 'var(--primary)'],
        ['Chemistry', +latest.chem || 0, 'var(--purple)'],
        ['Physics', +latest.phy || 0, 'var(--primary2)']
      ];
      const strongest = [...subs].sort((a, b) => b[1] - a[1])[0];
      const weakest = [...subs].sort((a, b) => a[1] - b[1])[0];
      const avgSub = key => Math.round(list.reduce((s, m) => s + (+m[key] || 0), 0) / list.length);

      detailEl.innerHTML = `
        <div class="between" style="margin-bottom:8px">
          <b>${esc(latest.name)} · ${latest.date}</b>
          <span class="tag ${gap <= 0 ? '' : 'due'}">${gap <= 0 ? '+' + Math.abs(gap) + ' above target' : gap + ' to target'}</span>
        </div>
        <div class="row" style="margin-bottom:10px">
          <span class="tag">💪 Strongest: ${strongest[0]} (${strongest[1]}/180)</span>
          <span class="tag due">🎯 Focus: ${weakest[0]} (${weakest[1]}/180)</span>
        </div>
        ${subs.map(([label, val, col]) => {
          const pct = Math.max(0, Math.min(100, Math.round((val / 180) * 100)));
          return `<div style="margin-bottom:8px">
            <div class="between small"><b>${label}</b><span class="mono-num"><b>${val} / 180</b> (${pct}%)</span></div>
            <div class="bar" style="margin-top:3px"><i style="width:${pct}%;background:${col}"></i></div>
          </div>`;
        }).join('')}
        <div class="metricline" style="margin-top:8px"><span class="muted">Subject Averages (${list.length} tests)</span><span class="small mono-num">Bot ${avgSub('bot')} · Zoo ${avgSub('zoo')} · Chem ${avgSub('chem')} · Phy ${avgSub('phy')}</span></div>
        <div class="metricline"><span class="muted">Notes</span><span class="small">${esc(latest.notes || '—')}</span></div>
      `;
    }
  } else {
    if (cntEl) cntEl.textContent = '0';
    if (cntSub) cntSub.textContent = 'Log your first mock below';
    if (latEl) latEl.textContent = '—';
    if (latSub) latSub.textContent = 'Target: 660 / 720';
    if (avgEl) avgEl.textContent = '— / 720';
    if (bestEl) bestEl.textContent = '— / 720';
    if (bestSub) bestSub.textContent = 'Personal record';
    if (trendSub) trendSub.textContent = 'Consistency across mocks';
    if (gapEl) gapEl.textContent = '';
    if (detailEl) detailEl.innerHTML = '<div class="empty">Log a mock test above to see subject-wise progress bars, strongest/weakest areas, and target gap analysis.</div>';
  }

  if (tableEl) {
    tableEl.innerHTML = list.length ? `<div class="hist-card-list">${list.slice().reverse().map(m => {
      const diff = m.total - (m.target || 660);
      const pillCls = diff >= 0 ? '' : diff >= -60 ? 'warn' : 'bad';
      return `<article class="hist-card">
        <div class="hist-card-top">
          <div class="hist-card-main">
            <div class="hist-card-title">${esc(m.name)}</div>
            <div class="hist-card-sub">${esc(m.date)} · Target ${m.target || 660}</div>
          </div>
          <div class="hist-card-right">
            <span class="score-pill ${pillCls}">${m.total}/720</span>
            <span class="tag ${diff >= 0 ? '' : 'late'}">${diff >= 0 ? '+' + diff : diff} gap</span>
          </div>
        </div>
        <div class="row" style="gap:5px;flex-wrap:wrap">
          <span class="tag blue">Bot ${m.bot}</span>
          <span class="tag blue">Zoo ${m.zoo}</span>
          <span class="tag purple">Chem ${m.chem}</span>
          <span class="tag purple">Phy ${m.phy}</span>
        </div>
        ${m.notes ? `<div class="hist-card-body small">${esc(m.notes)}</div>` : ''}
        <div class="hist-card-actions">
          <button type="button" class="sm" onclick="openEditMockModal('${m.id}')">✎ Edit</button>
          <button type="button" class="sm danger" onclick="deleteMockTest('${m.id}')" aria-label="Delete mock test">✕ Delete</button>
        </div>
      </article>`;
    }).join('')}</div>` : '<div class="empty">No mock tests recorded yet.</div>';
  }
  requestAnimationFrame(drawMockScoreChart);
}

function addPractice() {
  const attempted = +document.getElementById('pAttempt').value || 0;
  const correct = +document.getElementById('pCorrect').value || 0;
  if (attempted <= 0) return showToast('Enter attempted question count.', true);
  if (correct > attempted) return showToast('Correct answers cannot exceed attempted.', true);
  db.practice.push({
    id: 'p-' + Date.now(),
    subject: document.getElementById('pSub').value,
    chapter: document.getElementById('pChap').value.trim() || 'General Practice',
    source: document.getElementById('pSource').value,
    date: document.getElementById('pDate').value || today(),
    attempted,
    correct,
    notes: document.getElementById('pNotes').value.trim()
  });
  document.getElementById('pChap').value = '';
  document.getElementById('pAttempt').value = '0';
  document.getElementById('pCorrect').value = '0';
  document.getElementById('pNotes').value = '';
  saveDB();
  showToast(`✓ Logged ${attempted} MCQs (${Math.round((correct / attempted) * 100)}% accuracy)`);
}

function deletePractice(id) {
  openModal(`
    <h2>🗑 Delete Practice Record?</h2>
    <p class="small">Are you sure you want to remove this practice log entry?</p>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="danger" onclick="confirmDeletePractice('${esc(id)}')">Delete</button>
    </div>
  `);
}

function confirmDeletePractice(id) {
  db.practice = (db.practice || []).filter(p => p.id !== id);
  closeEditModal();
  saveDB();
  showToast('Practice entry deleted');
}

function openEditPracticeModal(id) {
  const p = (db.practice || []).find(x => x.id === id);
  if (!p) return;
  const sources = ['DPP', 'KPP/KNQ', 'KNQ', 'KPP', 'Class Question', 'NCERT', 'PYQ', 'Module', 'Test'];
  const srcList = sources.includes(p.source) ? sources : [p.source, ...sources];
  openModal(`
    <h2>✎ Edit Practice Log</h2>
    <div class="row">
      <div class="field"><label>Subject</label>
        <select id="emPrSub">${SUBS.map(s => `<option ${p.subject === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Source</label>
        <select id="emPrSource">${srcList.map(src => `<option value="${esc(src)}" ${p.source === src ? 'selected' : ''}>${esc(src)}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Date</label><input type="date" id="emPrDate" value="${esc(p.date || today())}"></div>
    </div>
    <div class="row" style="margin-top:10px">
      <div class="field" style="flex:2"><label>Chapter</label><input id="emPrChap" value="${esc(p.chapter || '')}" placeholder="Chapter name"></div>
      <div class="field"><label>Attempted</label><input id="emPrAttempt" type="number" min="0" inputmode="numeric" value="${Number(p.attempted) || 0}"></div>
      <div class="field"><label>Correct</label><input id="emPrCorrect" type="number" min="0" inputmode="numeric" value="${Number(p.correct) || 0}"></div>
    </div>
    <div class="field" style="margin-top:10px"><label>Practice Notes</label><input id="emPrNotes" value="${esc(p.notes || '')}" placeholder="Optional practice observations..."></div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="primary" onclick="saveEditedPractice('${esc(p.id)}')">Save Changes</button>
    </div>
  `);
}

function saveEditedPractice(id) {
  const p = (db.practice || []).find(x => x.id === id);
  if (!p) return;
  const attempted = Math.max(0, Number(document.getElementById('emPrAttempt')?.value) || 0);
  const correct = Math.max(0, Number(document.getElementById('emPrCorrect')?.value) || 0);
  if (attempted <= 0) return showToast('Enter attempted question count.', true);
  if (correct > attempted) return showToast('Correct answers cannot exceed attempted.', true);
  p.subject = document.getElementById('emPrSub')?.value || p.subject;
  p.source = document.getElementById('emPrSource')?.value || p.source;
  p.date = document.getElementById('emPrDate')?.value || p.date;
  p.chapter = document.getElementById('emPrChap')?.value.trim() || 'General Practice';
  p.attempted = attempted;
  p.correct = correct;
  p.notes = document.getElementById('emPrNotes')?.value.trim() || '';
  closeEditModal();
  saveDB();
  showToast(`✓ Practice updated (${attempted} MCQs · ${Math.round((correct / attempted) * 100)}%)`);
}

let practiceFilterSub = '';
let practiceFilterSrc = '';
function setPracticeSubFilter(sub) {
  practiceFilterSub = practiceFilterSub === sub ? '' : (sub || '');
  renderPractice();
}
function setPracticeSrcFilter(src) {
  practiceFilterSrc = practiceFilterSrc === src ? '' : (src || '');
  renderPractice();
}
function renderPractice() {
  (db.practice || []).forEach((p, idx) => {
    if (!p.id) p.id = `p-legacy-${idx}-${Date.now()}`;
  });
  const all = db.practice || [];
  const filtered = all.filter(p =>
    (!practiceFilterSub || p.subject === practiceFilterSub) &&
    (!practiceFilterSrc || p.source === practiceFilterSrc)
  );
  const totAtt = filtered.reduce((s, p) => s + (+p.attempted || 0), 0);
  const totCor = filtered.reduce((s, p) => s + (+p.correct || 0), 0);
  const totAcc = totAtt ? Math.round((totCor / totAtt) * 100) : 0;

  const chMap = new Map();
  all.forEach(p => {
    const key = `${p.subject}||${p.chapter}`;
    const prev = chMap.get(key) || { subject: p.subject, chapter: p.chapter, att: 0, cor: 0 };
    prev.att += (+p.attempted || 0);
    prev.cor += (+p.correct || 0);
    chMap.set(key, prev);
  });
  const weakest = [...chMap.values()]
    .filter(c => c.att >= 10)
    .map(c => ({ ...c, acc: Math.round((c.cor / c.att) * 100) }))
    .sort((a, b) => a.acc - b.acc)[0] || null;

  const srcSet = [...new Set(all.map(p => p.source).filter(Boolean))];
  const summaryHtml = all.length ? `
    <div class="prac-kpi-grid">
      <div class="prac-kpi-card"><small>Questions (${filtered.length})</small><b>${totAtt}</b></div>
      <div class="prac-kpi-card"><small>Accuracy</small><b style="color:${totAcc >= 80 ? 'var(--primary)' : totAcc >= 60 ? 'var(--orange)' : 'var(--red)'}">${totAtt ? totAcc + '%' : '—'}</b></div>
    </div>
    <div class="weakest-banner">
      <span style="font-size:16px;line-height:1.2" aria-hidden="true">⚠</span>
      <div style="min-width:0">
        <small>Weakest (≥10 Q)</small>
        <b>${weakest ? `${esc(weakest.chapter)} · <span>${weakest.acc}%</span>` : 'Log 10+ Qs in a chapter to spot weak areas'}</b>
      </div>
    </div>
    <div class="row" style="gap:5px;margin-bottom:6px;flex-wrap:wrap">
      <button type="button" class="chip-btn ${!practiceFilterSub ? 'on' : ''}" onclick="practiceFilterSub='';renderPractice()">All</button>
      ${SUBS.map(s => `<button type="button" class="chip-btn ${practiceFilterSub === s ? 'on' : ''}" onclick="setPracticeSubFilter('${s}')">${s}</button>`).join('')}
    </div>
    <div class="row" style="gap:5px;margin-bottom:10px;flex-wrap:wrap">
      <button type="button" class="chip-btn ${!practiceFilterSrc ? 'on' : ''}" onclick="practiceFilterSrc='';renderPractice()">All Src</button>
      ${srcSet.map(src => `<button type="button" class="chip-btn ${practiceFilterSrc === src ? 'on' : ''}" onclick="setPracticeSrcFilter('${esc(src)}')">${esc(src === 'Class Question' ? 'Class Q' : src)}</button>`).join('')}
    </div>
  ` : '';

  document.getElementById('practiceTable').innerHTML = summaryHtml + (filtered.length ? `<div class="hist-card-list">${filtered.slice().reverse().map(p => {
    const pct = p.attempted ? Math.round((p.correct / p.attempted) * 100) : 0;
    const pillCls = pct >= 85 ? '' : pct >= 65 ? 'warn' : 'bad';
    return `<article class="hist-card">
      <div class="hist-card-top">
        <div class="hist-card-main">
          <div class="hist-card-title">${esc(p.chapter)}</div>
          <div class="hist-card-sub">${esc(p.subject)} · ${esc(p.date)}</div>
        </div>
        <div class="hist-card-right">
          <span class="score-pill ${pillCls}">${p.correct}/${p.attempted} · ${pct}%</span>
          <span class="tag purple">${esc(p.source === 'Class Question' ? 'Class Q' : p.source)}</span>
        </div>
      </div>
      ${p.notes ? `<div class="hist-card-body small">${esc(p.notes)}</div>` : ''}
      <div class="hist-card-actions">
        <button type="button" class="sm" onclick="openEditPracticeModal('${esc(p.id)}')">✎ Edit</button>
        <button type="button" class="sm danger" onclick="deletePractice('${esc(p.id)}')" aria-label="Delete practice entry">✕</button>
      </div>
    </article>`;
  }).join('')}</div>` : `<div class="empty">${all.length ? 'No practice logs match the selected filters.' : 'No practice sessions logged yet.'}</div>`);
}

function togglePracticeForm(forceOpen) {
  const el = document.getElementById('practiceFormCard');
  if (!el) return;
  const open = typeof forceOpen === 'boolean' ? forceOpen : !el.classList.contains('open');
  el.classList.toggle('open', open);
  const btn = document.getElementById('togglePracticeFormBtn');
  if (btn) btn.textContent = open ? '− Hide Form' : '＋ Log Practice';
  if (open) el.querySelector('#pChap')?.focus({ preventScroll: true });
}
function toggleMistakeForm(forceOpen) {
  const el = document.getElementById('mistakeFormCard');
  if (!el) return;
  const open = typeof forceOpen === 'boolean' ? forceOpen : !el.classList.contains('open');
  el.classList.toggle('open', open);
  const btn = document.getElementById('toggleMistakeFormBtn');
  if (btn) btn.textContent = open ? '− Hide' : '＋ Add Mistake';
  if (open) el.querySelector('#mvQues')?.focus({ preventScroll: true });
}

function addMistakeVault() {
  const ques = document.getElementById('mvQues').value.trim();
  const fix = document.getElementById('mvFix').value.trim();
  if (!ques) return showToast('Enter a question or mistake summary.', true);
  db.mistakeVault.push({
    id: 'mv-' + Date.now(),
    date: today(),
    subject: document.getElementById('mvSub').value,
    chapter: document.getElementById('mvChap').value.trim() || 'General',
    category: document.getElementById('mvCat').value,
    question: ques,
    fix: fix || 'Revise NCERT & formula',
    status: 'open',
    nextReview: plus(today(), 3)
  });
  document.getElementById('mvQues').value = '';
  document.getElementById('mvFix').value = '';
  saveDB();
  showToast('🛡️ Added error to Mistake Vault (review in 3d)');
}
function toggleMistakeStatus(id) {
  const m = db.mistakeVault.find(x => x.id === id);
  if (m) {
    m.status = m.status === 'open' ? 'resolved' : 'open';
    if (m.status === 'open') m.nextReview = today();
    else m.lastReviewed = today();
    saveDB();
  }
}
function scheduleMistakeReview(id, days) {
  const m = (db.mistakeVault || []).find(x => x.id === id);
  if (!m) return;
  m.status = 'open';
  m.nextReview = plus(today(), Number(days) || 3);
  saveDB();
  showToast(`✓ Mistake review scheduled for ${m.nextReview} (+${days}d)`);
}
function deleteMistake(id) {
  db.mistakeVault = db.mistakeVault.filter(x => x.id !== id);
  saveDB();
}
function getDueOpenMistakes() {
  const ds = today();
  return (db.mistakeVault || []).filter(m =>
    m && m.status === 'open' && (!m.nextReview || m.nextReview <= ds)
  );
}
function updateHomeMistakeQuizStrip() {
  const strip = document.getElementById('homeMistakeQuizStrip');
  const textEl = document.getElementById('homeMistakeQuizText');
  const dueCount = getDueOpenMistakes().length;
  if (strip) strip.style.display = dueCount > 0 ? 'flex' : 'none';
  if (textEl) textEl.innerHTML = `🧠 <b>${dueCount}</b> due mistake${dueCount === 1 ? '' : 's'} ready for recall`;
  const qBtn = document.getElementById('mvQuizBtn');
  if (qBtn) qBtn.textContent = dueCount > 0 ? `🧠 Quiz Me (${dueCount})` : '🧠 Quiz All';
}

let mvQuizQueue = [];
let mvQuizIndex = 0;
let mvQuizRevealed = false;

function openMistakeQuiz() {
  const due = getDueOpenMistakes();
  const openAll = (db.mistakeVault || []).filter(m => m && m.status === 'open');
  mvQuizQueue = (due.length ? due : openAll).map(m => m.id);
  mvQuizIndex = 0;
  mvQuizRevealed = false;
  if (!mvQuizQueue.length) {
    showToast('🎉 Zero open mistakes left to quiz!');
    return;
  }
  const modal = document.getElementById('mistakeQuizModal');
  if (modal) modal.classList.add('open');
  renderMistakeQuizCard();
}
function closeMistakeQuiz() {
  document.getElementById('mistakeQuizModal')?.classList.remove('open');
}
function revealQuizFix() {
  mvQuizRevealed = true;
  renderMistakeQuizCard();
}
function rateQuizMistake(action) {
  const id = mvQuizQueue[mvQuizIndex];
  const m = (db.mistakeVault || []).find(x => x.id === id);
  if (m) {
    if (action === 'master') {
      m.status = 'resolved';
      m.lastReviewed = today();
    } else {
      m.status = 'open';
      m.nextReview = plus(today(), Number(action) || 1);
    }
    saveDB();
    updateHomeMistakeQuizStrip();
  }
  mvQuizIndex++;
  mvQuizRevealed = false;
  if (mvQuizIndex >= mvQuizQueue.length) {
    closeMistakeQuiz();
    showToast('🎉 Quiz complete! Great active recall session.');
    return;
  }
  renderMistakeQuizCard();
}
function renderMistakeQuizCard() {
  const body = document.getElementById('mistakeQuizBody');
  if (!body) return;
  const id = mvQuizQueue[mvQuizIndex];
  const m = (db.mistakeVault || []).find(x => x.id === id);
  if (!m) { closeMistakeQuiz(); return; }
  body.innerHTML = `
    <div class="between" style="margin-bottom:6px">
      <span class="tag purple">${mvQuizIndex + 1} / ${mvQuizQueue.length}</span>
      <span class="tag due">${esc(m.category)}</span>
    </div>
    <div class="quiz-card">
      <div class="small"><b>${esc(m.chapter)}</b> · ${esc(m.subject)} · ${esc(m.date)}</div>
      <div class="quiz-question">${esc(m.question)}</div>
      ${mvQuizRevealed ? `
        <div class="quiz-answer"><b>Fix / Takeaway:</b><br>${esc(m.fix)}</div>
        <div class="quiz-rate-row">
          <button type="button" class="sm danger" onclick="rateQuizMistake(1)">Again (1d)</button>
          <button type="button" class="sm" onclick="rateQuizMistake(3)">Hard (+3d)</button>
          <button type="button" class="sm" onclick="rateQuizMistake(7)">Good (+7d)</button>
          <button type="button" class="sm primary" onclick="rateQuizMistake('master')">✓ Master</button>
        </div>
      ` : `
        <button type="button" class="primary form-cta-full" style="margin-top:14px" onclick="revealQuizFix()">Reveal Fix / Answer</button>
      `}
    </div>
  `;
}

function renderMistakeVault() {
  const fc = document.getElementById('mvFilterCat')?.value || '';
  const fs = document.getElementById('mvFilterStatus')?.value || '';
  const ds = today();
  const arr = (db.mistakeVault || []).filter(m => (!fc || m.category === fc) && (!fs || m.status === fs));
  const el = document.getElementById('mistakeVaultTable');
  updateHomeMistakeQuizStrip();
  if (!el) return;
  el.innerHTML = arr.length ? `<div class="hist-card-list">${arr.slice().reverse().map(m => {
    const due = m.status === 'open' && (!m.nextReview || m.nextReview <= ds);
    return `<article class="hist-card">
      <div class="hist-card-top">
        <div class="hist-card-main">
          <div class="hist-card-title">${esc(m.chapter)}</div>
          <div class="hist-card-sub">${esc(m.subject)} · ${esc(m.date)}</div>
        </div>
        <div class="hist-card-right">
          <span class="tag ${m.status === 'open' ? (due ? 'late' : 'blue') : ''}">${m.status === 'open' ? (due ? 'Due Now' : (m.nextReview || 'Review')) : 'Mastered'}</span>
          <span class="tag due">${esc(m.category)}</span>
        </div>
      </div>
      <div class="hist-card-body">${esc(m.question)}</div>
      <div class="hist-card-fix"><b>Fix:</b> ${esc(m.fix)}</div>
      <div class="hist-card-actions">
        <button type="button" class="sm ${m.status === 'open' ? 'primary' : ''}" onclick="toggleMistakeStatus('${m.id}')">${m.status === 'open' ? '✓ Master' : 'Reopen'}</button>
        ${m.status === 'open' ? `
          <button type="button" class="sm" onclick="scheduleMistakeReview('${m.id}',3)">+3d</button>
          <button type="button" class="sm" onclick="scheduleMistakeReview('${m.id}',7)">+7d</button>
          <button type="button" class="sm" onclick="scheduleMistakeReview('${m.id}',14)">+14d</button>
        ` : ''}
        <button type="button" class="sm danger" onclick="deleteMistake('${m.id}')" aria-label="Delete mistake">✕</button>
      </div>
    </article>`;
  }).join('')}</div>` : '<div class="empty">No mistakes logged in the vault yet.</div>';
}
function printMistakeVault() {
  const pa = document.getElementById('printArea');
  const items = db.mistakeVault || [];
  pa.style.display = 'block';
  pa.innerHTML = `
    <h2>NEET Study OS — Mistake Vault Revision Sheet (${today()})</h2>
    <table border="1" cellspacing="0" cellpadding="8" style="width:100%;border-collapse:collapse;font-size:12px">
      <thead><tr><th>Subject / Chapter</th><th>Category</th><th>Mistake</th><th>Correct Takeaway</th></tr></thead>
      <tbody>${items.length ? items.map(m => `<tr><td><b>${esc(m.subject)}</b> · ${esc(m.chapter)}</td><td>${esc(m.category)}</td><td>${esc(m.question)}</td><td><b>${esc(m.fix)}</b></td></tr>`).join('') : '<tr><td colspan="4">No mistakes logged yet.</td></tr>'}</tbody>
    </table>
  `;
  window.print();
  pa.style.display = 'none';
}

const FULL_NEET_SYLLABUS = [
  ['Botany', 'The Living World', 'Low', 'Diversity in the Living World', '11', 1.0],
  ['Botany', 'Biological Classification', 'High', 'Diversity in the Living World', '11', 3.0],
  ['Botany', 'Plant Kingdom', 'High', 'Diversity in the Living World', '11', 3.0],
  ['Botany', 'Morphology of Flowering Plants', 'High', 'Structural Organisation in Plants & Animals', '11', 3.2],
  ['Botany', 'Anatomy of Flowering Plants', 'High', 'Structural Organisation in Plants & Animals', '11', 2.5],
  ['Botany', 'Cell - The Unit of Life', 'High', 'Cell: Structure and Functions', '11', 3.5],
  ['Botany', 'Cell Cycle and Cell Division', 'High', 'Cell: Structure and Functions', '11', 3.5],
  ['Botany', 'Photosynthesis in Higher Plants', 'High', 'Plant Physiology', '11', 3.0],
  ['Botany', 'Respiration in Plants', 'Medium', 'Plant Physiology', '11', 2.2],
  ['Botany', 'Plant Growth and Development', 'Medium', 'Plant Physiology', '11', 2.5],
  ['Botany', 'Sexual Reproduction in Flowering Plants', 'High', 'Reproduction', '12', 3.5],
  ['Botany', 'Principles of Inheritance and Variation', 'High', 'Genetics & Evolution', '12', 4.2],
  ['Botany', 'Molecular Basis of Inheritance', 'High', 'Genetics & Evolution', '12', 4.5],
  ['Botany', 'Microbes in Human Welfare', 'Medium', 'Biology in Human Welfare', '12', 1.8],
  ['Botany', 'Organisms, Populations & Ecosystem', 'High', 'Ecology', '12', 2.2],
  ['Botany', 'Biodiversity and Conservation', 'Medium', 'Ecology', '12', 1.4],

  ['Zoology', 'Animal Kingdom', 'High', 'Diversity in the Living World', '11', 3.8],
  ['Zoology', 'Structural Organisation in Animal', 'Medium', 'Structural Organisation in Animals', '11', 3.2],
  ['Zoology', 'Biomolecules', 'High', 'Cell: Structure and Functions', '11', 3.8],
  ['Zoology', 'Breathing and Exchange of Gases', 'Medium', 'Human Physiology', '11', 2.5],
  ['Zoology', 'Body Fluids and Circulation', 'High', 'Human Physiology', '11', 3.2],
  ['Zoology', 'Excretory Products and their Elimination', 'Medium', 'Human Physiology', '11', 2.5],
  ['Zoology', 'Locomotion and Movement', 'Medium', 'Human Physiology', '11', 2.5],
  ['Zoology', 'Neural Control and Coordination', 'Medium', 'Human Physiology', '11', 2.5],
  ['Zoology', 'Chemical Coordination and Integration', 'High', 'Human Physiology', '11', 3.2],
  ['Zoology', 'Human Reproduction & Reproductive Health', 'High', 'Reproduction', '12', 4.5],
  ['Zoology', 'Evolution', 'Medium', 'Genetics & Evolution', '12', 2.8],
  ['Zoology', 'Human Health and Disease', 'High', 'Biology in Human Welfare', '12', 4.0],
  ['Zoology', 'Biotechnology: Principles & Applications', 'High', 'Biotechnology', '12', 6.5],

  ['Chemistry', 'Some Basic Concepts of Chemistry', 'High', 'Physical', '11', 2.2],
  ['Chemistry', 'Structure of Atom', 'High', 'Physical', '11', 2.0],
  ['Chemistry', 'Thermodynamics', 'High', 'Physical', '11', 2.5],
  ['Chemistry', 'Chemical Equilibrium', 'High', 'Physical', '11', 1.5],
  ['Chemistry', 'Ionic Equilibrium', 'High', 'Physical', '11', 2.0],
  ['Chemistry', 'Redox Reaction', 'Medium', 'Physical', '11', 1.2],
  ['Chemistry', 'Periodic Table', 'Medium', 'Inorganic', '11', 1.8],
  ['Chemistry', 'Chemical Bonding', 'High', 'Inorganic', '11', 3.5],
  ['Chemistry', 'The p-Block Elements', 'Medium', 'Inorganic', '11', 2.0],
  ['Chemistry', 'Purification, Characterisation, Qualitative & Quantitative', 'Medium', 'Organic', '11', 1.3],
  ['Chemistry', 'Some Basic Principles and Techniques (IUPAC Naming)', 'High', 'Organic', '11', 1.5],
  ['Chemistry', 'Some Basic Principle & Technique (Isomerism)', 'High', 'Organic', '11', 2.0],
  ['Chemistry', 'Hydrocarbons', 'High', 'Organic', '11', 2.3],
  ['Chemistry', 'Solutions', 'High', 'Physical', '12', 2.2],
  ['Chemistry', 'Electrochemistry', 'High', 'Physical', '12', 2.5],
  ['Chemistry', 'Chemical Kinetics', 'High', 'Physical', '12', 2.0],
  ['Chemistry', 'd and f Block Elements', 'High', 'Inorganic', '12', 2.2],
  ['Chemistry', 'Coordination Compounds', 'High', 'Inorganic', '12', 3.0],
  ['Chemistry', 'Haloalkanes and Haloarenes', 'Medium', 'Organic', '12', 1.5],
  ['Chemistry', 'Alcohols, Phenols and Ethers', 'High', 'Organic', '12', 1.8],
  ['Chemistry', 'Aldehydes, Ketones & Carboxylic Acids', 'High', 'Organic', '12', 2.0],
  ['Chemistry', 'Amines & Biomolecules', 'High', 'Organic', '12', 2.0],

  ['Physics', 'Basic Maths', 'Medium', 'Mathematical Foundations', '11', 0.5],
  ['Physics', 'Vectors', 'Medium', 'Mathematical Foundations', '11', 0.5],
  ['Physics', 'Units and Dimension', 'High', 'Units & Measurement', '11', 2.2],
  ['Physics', 'Motion in a Straight Line', 'Medium', 'Kinematics', '11', 1.0],
  ['Physics', 'Motion in a Plane', 'Medium', 'Kinematics', '11', 1.0],
  ['Physics', 'Laws of Motion', 'High', 'Laws of Motion & Energy', '11', 2.0],
  ['Physics', 'Work, Energy and Power', 'High', 'Laws of Motion & Energy', '11', 2.0],
  ['Physics', 'Centre of Mass and System of Particles', 'High', 'Rotational Dynamics & Gravitation', '11', 1.5],
  ['Physics', 'Rotational Motion', 'High', 'Rotational Dynamics & Gravitation', '11', 2.5],
  ['Physics', 'Gravitation', 'Medium', 'Rotational Dynamics & Gravitation', '11', 1.8],
  ['Physics', 'Mechanical Properties of Solids', 'Low', 'Properties of Matter', '11', 0.5],
  ['Physics', 'Mechanical Properties of Fluids', 'Medium', 'Properties of Matter', '11', 1.4],
  ['Physics', 'Thermal Properties of Solids', 'Medium', 'Thermal Physics', '11', 0.7],
  ['Physics', 'Thermodynamics', 'High', 'Thermal Physics', '11', 2.2],
  ['Physics', 'Kinetic Theory of Gases', 'Medium', 'Thermal Physics', '11', 1.4],
  ['Physics', 'Oscillations', 'Medium', 'Oscillations & Waves', '11', 1.4],
  ['Physics', 'Waves', 'Medium', 'Oscillations & Waves', '11', 1.4],
  ['Physics', 'Electric Charges and Fields', 'High', 'Electrostatics & Current', '12', 2.0],
  ['Physics', 'Electrostatic Potential and Capacitance', 'High', 'Electrostatics & Current', '12', 2.0],
  ['Physics', 'Current Electricity', 'High', 'Electrostatics & Current', '12', 3.0],
  ['Physics', 'Moving Charges and Magnetism', 'High', 'Magnetism & EMI', '12', 2.5],
  ['Physics', 'Electromagnetic Induction & AC', 'High', 'Magnetism & EMI', '12', 2.2],
  ['Physics', 'Ray Optics and Optical Instruments', 'High', 'Optics', '12', 2.5],
  ['Physics', 'Wave Optics', 'Medium', 'Optics', '12', 1.5],
  ['Physics', 'Dual Nature, Atoms & Nuclei', 'High', 'Modern Physics & Electronics', '12', 2.7],
  ['Physics', 'Semiconductor Electronics', 'High', 'Modern Physics & Electronics', '12', 2.6]
];

const TRACKER_ALIASES = {
  'physics||mathematical tools': 'Physics||Basic Maths',
  'physics||units and measurements': 'Physics||Units and Dimension',
  'physics||thermal properties of matter': 'Physics||Thermal Properties of Solids',
  'physics||kinetic theory': 'Physics||Kinetic Theory of Gases',
  'chemistry||classification of elements & periodicity in properties': 'Chemistry||Periodic Table',
  'chemistry||chemical bonding and molecular structure': 'Chemistry||Chemical Bonding',
  'chemistry||hydrocarbon': 'Chemistry||Hydrocarbons',
  'botany||cell: the unit of life': 'Botany||Cell - The Unit of Life',
  'zoology||structural organisation in animals': 'Zoology||Structural Organisation in Animal',
  'zoology||chemical cooardination and integration': 'Zoology||Chemical Coordination and Integration'
};

let trackerViewMode = 'cards';
let trackerSubFilterVal = '';
let lastTrackerRows = [];

function getTrackerRefBook(subject) {
  if (subject === 'Botany' || subject === 'Zoology') return 'PW NCERT Punch';
  if (subject === 'Chemistry') return 'Balaji (NA/MSC/VKJ)';
  if (subject === 'Physics') return 'DC Pandey - NEET';
  return 'Ref Book';
}

function getTrackerNcertReads(v) {
  if (!v) return 0;
  if (v.ncertReads !== undefined && v.ncertReads !== null) return Math.max(0, Number(v.ncertReads) || 0);
  return v.ncert ? 1 : 0;
}

function computeTrackerMastery(lecCount, v, dppCount) {
  const entry = v || {};
  const ncertReads = getTrackerNcertReads(entry);
  const lecPts = lecCount > 0 ? 10 : 0;
  const notesPts = (entry.pwNotes ? 5 : 0) + (entry.shortNotes ? 5 : 0);
  const ncertPts = ncertReads >= 3 ? 20 : ncertReads === 2 ? 17 : ncertReads === 1 ? 13 : 0;
  const allenDone = ['allenEx1', 'allenEx2', 'allenEx3', 'allenExtraEdge', 'allenNcrRace'].filter(k => entry[k]).length;
  const allenPts = (allenDone / 5) * 20;
  const dppRefPts = ((entry.dpps || dppCount > 0) ? 8 : 0) + (entry.refBook ? 7 : 0);
  const pyqA = Number(entry.pyqAttempted) || 0;
  const pyqC = Number(entry.pyqCorrect) || 0;
  const pyqPts = pyqA > 0 ? (pyqC / pyqA) * 15 : (entry.mtgPyq ? 10 : 0);
  const testRevDone = ['test1', 'test2', 'rev1', 'rev2', 'rev3', 'rev4'].filter(k => entry[k]).length;
  const testRevPts = (testRevDone / 6) * 10;
  return Math.min(100, Math.round(lecPts + notesPts + ncertPts + allenPts + dppRefPts + pyqPts + testRevPts));
}

function setTrackerViewMode(mode) {
  trackerViewMode = mode === 'sheet' ? 'sheet' : 'cards';
  document.querySelectorAll('#tracker [data-tview]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tview === trackerViewMode);
  });
  renderChapterTracker();
}

function setTrackerSubjectTab(sub) {
  trackerSubFilterVal = sub || '';
  document.querySelectorAll('#trackerSubTabs [data-tsub]').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.tsub || '') === trackerSubFilterVal);
  });
  renderChapterTracker();
}

const NEET_PYQ_YEAR_PROFILES = {
  avg: { label: '5-Yr NEET Avg', overrides: {} },
  '2025': {
    label: 'NEET 2025 Pattern',
    overrides: {
      'Physics||Current Electricity': 4.0,
      'Physics||Ray Optics and Optical Instruments': 3.5,
      'Physics||Dual Nature, Atoms & Nuclei': 4.0,
      'Physics||Semiconductor Electronics': 3.5,
      'Physics||Rotational Motion': 3.0,
      'Chemistry||Coordination Compounds': 4.0,
      'Chemistry||Thermodynamics': 3.5,
      'Chemistry||Some Basic Principle & Technique (Isomerism)': 3.0,
      'Chemistry||Chemical Bonding': 3.5,
      'Botany||Molecular Basis of Inheritance': 5.0,
      'Botany||Principles of Inheritance and Variation': 5.0,
      'Botany||Cell Cycle and Cell Division': 4.0,
      'Zoology||Biotechnology: Principles & Applications': 7.0,
      'Zoology||Human Health and Disease': 4.5
    }
  },
  '2024': {
    label: 'NEET 2024 Pattern',
    overrides: {
      'Botany||Molecular Basis of Inheritance': 5.0,
      'Botany||Photosynthesis in Higher Plants': 4.0,
      'Botany||Organisms, Populations & Ecosystem': 3.5,
      'Zoology||Biomolecules': 4.5,
      'Zoology||Human Reproduction & Reproductive Health': 5.0,
      'Zoology||Biotechnology: Principles & Applications': 6.0,
      'Chemistry||Electrochemistry': 3.5,
      'Chemistry||Solutions': 3.0,
      'Chemistry||d and f Block Elements': 3.0,
      'Physics||Electric Charges and Fields': 3.0,
      'Physics||Moving Charges and Magnetism': 3.5,
      'Physics||Thermodynamics': 3.0
    }
  },
  '2023': {
    label: 'NEET 2023 Pattern',
    overrides: {
      'Zoology||Animal Kingdom': 4.5,
      'Zoology||Chemical Coordination and Integration': 4.0,
      'Zoology||Body Fluids and Circulation': 4.0,
      'Botany||Morphology of Flowering Plants': 4.0,
      'Botany||Biological Classification': 3.5,
      'Chemistry||Aldehydes, Ketones & Carboxylic Acids': 3.0,
      'Chemistry||Hydrocarbons': 3.5,
      'Chemistry||Chemical Kinetics': 3.0,
      'Physics||Laws of Motion': 3.0,
      'Physics||Units and Dimension': 3.0,
      'Physics||Work, Energy and Power': 3.0
    }
  }
};

function getChapterPyqWeight(subject, chapter, baseAvg = 1.5) {
  const key = subject + '||' + chapter;
  const overrides = (db && db.pyqWeightOverrides) || {};
  if (overrides[key] !== undefined && overrides[key] !== null && overrides[key] !== '') {
    return Math.max(0, Number(overrides[key]) || 0);
  }
  const preset = (db && db.pyqExamPreset) || 'avg';
  const yearMap = NEET_PYQ_YEAR_PROFILES[preset]?.overrides || {};
  if (yearMap[key] !== undefined) return Number(yearMap[key]);
  return Number(baseAvg) || 1.5;
}

function setPyqExamPreset(preset) {
  db.pyqExamPreset = NEET_PYQ_YEAR_PROFILES[preset] ? preset : 'avg';
  saveDB();
  if (document.getElementById('pyqWeightsModalHost')) renderPyqWeightsModalTable();
  showToast(`✓ Switched PYQ calibration to ${NEET_PYQ_YEAR_PROFILES[db.pyqExamPreset].label}`);
}

function setChapterPyqWeightOverride(encodedKey, val) {
  const k = decodeURIComponent(encodedKey);
  db.pyqWeightOverrides = db.pyqWeightOverrides || {};
  const trimmed = String(val ?? '').trim();
  if (trimmed === '') {
    delete db.pyqWeightOverrides[k];
  } else {
    db.pyqWeightOverrides[k] = Math.max(0, Math.min(15, Number(trimmed) || 0));
  }
  saveDB();
  if (document.getElementById('pyqWeightsModalHost')) renderPyqWeightsModalTable();
}

function resetPyqWeightOverrides() {
  db.pyqWeightOverrides = {};
  saveDB();
  if (document.getElementById('pyqWeightsModalHost')) renderPyqWeightsModalTable();
  showToast('↺ Restored chapter PYQ weights to active year preset');
}

function renderPyqWeightsModalTable() {
  const host = document.getElementById('pyqWeightsModalHost');
  if (!host) return;
  const subF = document.getElementById('pwModalSubFilter')?.value || '';
  const q = (document.getElementById('pwModalSearch')?.value || '').trim().toLowerCase();
  const rows = buildTrackerRows('all72').filter(r => {
    if (subF && r.subject !== subF) return false;
    if (q && !r.chapter.toLowerCase().includes(q) && !r.unit.toLowerCase().includes(q)) return false;
    return true;
  });
  const baseLookup = new Map();
  FULL_NEET_SYLLABUS.forEach(([s, ch, _y, _u, _c, avgQs]) => baseLookup.set(s + '||' + ch, avgQs));
  const overrides = db.pyqWeightOverrides || {};
  const preset = db.pyqExamPreset || 'avg';

  const subSums = ['Botany', 'Zoology', 'Chemistry', 'Physics'].map(sub => {
    const m = Math.round(buildTrackerRows('all72').filter(r => r.subject === sub).reduce((s, r) => s + r.avgQs * 4, 0));
    return `<span class="tag blue">${sub}: ${m}M</span>`;
  }).join('');

  host.innerHTML = `
    <div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:wrap">${subSums}</div>
    <div class="tablewrap" style="max-height:390px">
      <table>
        <thead><tr><th>Chapter</th><th>Subject / Unit</th><th>Baseline</th><th>Active Qs / Paper</th><th>Marks (×4)</th></tr></thead>
        <tbody>${rows.map(r => {
          const encK = encodeURIComponent(r.key);
          const base = baseLookup.get(r.key) ?? 1.5;
          const isEdited = overrides[r.key] !== undefined;
          return `<tr>
            <td><b>${esc(r.chapter)}</b> ${isEdited ? '<span class="tag purple" style="font-size:9.5px;padding:1px 5px">Edited</span>' : ''}</td>
            <td class="small">${esc(r.subject)} · ${esc(r.unit)}</td>
            <td class="small">${base}Q (${Math.round(base * 4)}M)</td>
            <td>
              <input type="number" min="0" max="15" step="0.5" value="${r.avgQs}" style="width:74px;height:30px;padding:2px 6px"
                onchange="setChapterPyqWeightOverride('${encK}', this.value)">
            </td>
            <td><b>${Math.round(r.avgQs * 4)} M</b></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>
    <div class="small" style="margin-top:8px">Active preset: <b>${esc(NEET_PYQ_YEAR_PROFILES[preset]?.label || '5-Yr NEET Avg')}</b> · Clear a custom value or reset to fall back to the active preset.</div>
  `;
}

function openPyqWeightsModal() {
  openModal(`
    <div class="between" style="margin-bottom:8px">
      <h2 style="margin:0">⚖️ Editable NEET PYQ Weightage Calibrator</h2>
      <div class="row">
        <button type="button" class="sm danger" onclick="resetPyqWeightOverrides()">↺ Reset Custom</button>
        <button type="button" class="sm" onclick="closeEditModal()">✕ Close</button>
      </div>
    </div>
    <div class="small" style="margin-bottom:10px">Switch exam year pattern or tune expected Questions/Paper for any chapter (including custom logged chapters). Changes calibrate AI Intel &amp; Tracker upside live.</div>
    <div class="toolbar">
      <select id="pwModalPreset" onchange="setPyqExamPreset(this.value)" style="max-width:190px">
        <option value="avg" ${(db.pyqExamPreset || 'avg') === 'avg' ? 'selected' : ''}>5-Yr NEET Avg</option>
        <option value="2025" ${db.pyqExamPreset === '2025' ? 'selected' : ''}>NEET 2025 Pattern</option>
        <option value="2024" ${db.pyqExamPreset === '2024' ? 'selected' : ''}>NEET 2024 Pattern</option>
        <option value="2023" ${db.pyqExamPreset === '2023' ? 'selected' : ''}>NEET 2023 Pattern</option>
      </select>
      <select id="pwModalSubFilter" onchange="renderPyqWeightsModalTable()" style="max-width:150px">
        <option value="">All Subjects</option>
        <option>Botany</option><option>Zoology</option><option>Chemistry</option><option>Physics</option>
      </select>
      <input id="pwModalSearch" placeholder="Filter chapter..." oninput="renderPyqWeightsModalTable()" style="flex:1;min-width:150px">
    </div>
    <div id="pyqWeightsModalHost"></div>
  `);
  renderPyqWeightsModalTable();
}

function buildTrackerRows(scope = 'sheet11') {
  const metaLookup = new Map();
  FULL_NEET_SYLLABUS.forEach(([subject, chapter, yld, unit, cls, avgQs], idx) => {
    metaLookup.set((subject + '||' + chapter).toLowerCase(), {
      subject, chapter, yield: yld, unit, classLevel: cls, avgQs: Number(avgQs) || 1.5, order: idx
    });
  });

  const canonKey = (subject, chapter) => {
    const raw = ((subject || 'Other') + '||' + String(chapter || '').trim()).toLowerCase().replace(/\s+/g, ' ');
    return TRACKER_ALIASES[raw] || ((subject || 'Other') + '||' + String(chapter || '').trim());
  };

  const map = new Map();
  const ensure = (subject, chapter) => {
    const key = canonKey(subject, chapter);
    if (!map.has(key)) {
      const [sub, ch] = key.split('||');
      const meta = metaLookup.get(key.toLowerCase()) || {};
      const resolvedQs = getChapterPyqWeight(sub, ch, meta.avgQs || 1.5);
      map.set(key, {
        key,
        subject: sub,
        chapter: ch,
        lectures: 0,
        unit: meta.unit || 'General',
        yield: meta.yield || '',
        classLevel: meta.classLevel || '',
        avgQs: resolvedQs,
        order: meta.order ?? 999
      });
    }
    return map.get(key);
  };

  (db.classes || []).forEach(c => {
    if (!c.chapter) return;
    ensure(c.subject || 'Other', c.chapter).lectures++;
  });
  Object.entries(db.currentChapters || {}).forEach(([subject, chapter]) => {
    if (chapter) ensure(subject, chapter);
  });
  Object.keys(db.chapterTracker || {}).forEach(k => {
    const [sub, ...rest] = k.split('||');
    if (sub && rest.length) ensure(sub, rest.join('||'));
  });

  if (scope === 'sheet11' || scope === 'all72') {
    FULL_NEET_SYLLABUS.forEach(([subject, chapter, _yld, _unit, cls]) => {
      if (scope === 'all72' || cls === '11') ensure(subject, chapter);
    });
  }

  const store = db.chapterTracker || {};
  return [...map.values()].map(r => {
    const v = store[r.key] || {};
    const prac = (db.practice || []).filter(p => canonKey(p.subject, p.chapter) === r.key);
    const dppCount = prac.filter(p => String(p.source || '').toUpperCase() === 'DPP').length;
    const attempted = prac.reduce((n, p) => n + (+p.attempted || 0), 0);
    const correct = prac.reduce((n, p) => n + (+p.correct || 0), 0);
    const ncertReads = getTrackerNcertReads(v);
    const mastery = computeTrackerMastery(r.lectures, v, dppCount);
    return { ...r, v, dppCount, attempted, correct, ncertReads, mastery };
  });
}

function renderTrackerKpis(rows) {
  const kpiHost = document.getElementById('trackerKpiBar');
  if (!kpiHost) return;
  const total = rows.length || 1;
  const avgMastery = rows.length ? Math.round(rows.reduce((s, r) => s + r.mastery, 0) / rows.length) : 0;
  const ncertChDone = rows.filter(r => r.ncertReads > 0).length;
  const totalNcertReads = rows.reduce((s, r) => s + r.ncertReads, 0);
  const allenSlots = rows.length * 5;
  const allenDone = rows.reduce((s, r) => s + ['allenEx1', 'allenEx2', 'allenEx3', 'allenExtraEdge', 'allenNcrRace'].filter(k => r.v[k]).length, 0);
  const allenPct = allenSlots ? Math.round((allenDone / allenSlots) * 100) : 0;
  const shortNotesDone = rows.filter(r => r.v.shortNotes).length;
  const pyqDone = rows.filter(r => r.v.mtgPyq || (Number(r.v.pyqAttempted) || 0) > 0).length;
  const revDone = rows.reduce((s, r) => s + ['test1', 'test2', 'rev1', 'rev2', 'rev3', 'rev4'].filter(k => r.v[k]).length, 0);

  kpiHost.innerHTML = `
    <div class="tracker-kpi"><small>Avg Mastery</small><b style="color:var(--primary)">${avgMastery}%</b></div>
    <div class="tracker-kpi"><small>NCERT Read Count</small><b>${totalNcertReads}× <span class="small" style="font-weight:700">(${ncertChDone}/${total})</span></b></div>
    <div class="tracker-kpi"><small>Allen Modules</small><b style="color:var(--primary2)">${allenPct}%</b></div>
    <div class="tracker-kpi"><small>Short Notes &amp; PYQs</small><b>${shortNotesDone}/${total} <span class="small" style="font-weight:700">· ${pyqDone} PYQ</span></b></div>
    <div class="tracker-kpi"><small>Tests &amp; Revisions</small><b style="color:var(--purple)">${revDone} Done</b></div>
  `;
}

function renderChapterTracker() {
  const host = document.getElementById('chapterTrackerTable');
  if (!host || !db) return;
  const search = (document.getElementById('trackerSearch')?.value || '').trim().toLowerCase();
  const scope = document.getElementById('trackerCatalogScope')?.value || 'sheet11';
  const sortBy = document.getElementById('trackerSortBy')?.value || 'unit';

  let rows = buildTrackerRows(scope).filter(r => {
    if (trackerSubFilterVal && r.subject !== trackerSubFilterVal) return false;
    if (search && !r.chapter.toLowerCase().includes(search) && !r.unit.toLowerCase().includes(search) && !r.subject.toLowerCase().includes(search)) return false;
    return true;
  });

  if (sortBy === 'mastery-asc') rows.sort((a, b) => a.mastery - b.mastery || a.order - b.order);
  else if (sortBy === 'mastery-desc') rows.sort((a, b) => b.mastery - a.mastery || a.order - b.order);
  else if (sortBy === 'ncert-asc') rows.sort((a, b) => a.ncertReads - b.ncertReads || a.order - b.order);
  else rows.sort((a, b) => a.order - b.order || a.subject.localeCompare(b.subject) || a.chapter.localeCompare(b.chapter));

  lastTrackerRows = rows;
  renderTrackerKpis(rows);

  const countTag = document.getElementById('trackerChapterCount');
  if (countTag) countTag.textContent = `${rows.length} ${rows.length === 1 ? 'Chapter' : 'Chapters'}`;

  if (!rows.length) {
    host.innerHTML = '<div class="empty">No chapters match this filter.</div>';
    return;
  }

  const chip = (encK, field, label, on) => `<button type="button" class="chip-btn ${on ? 'on' : ''}" data-field="${field}" onclick="toggleTrackerBool('${encK}','${field}',this)">${on ? '✓ ' : ''}${label}</button>`;
  const sheetCell = (encK, field, on, titleText = '') => `<td><button type="button" class="chip-btn ${on ? 'on' : ''}" data-field="${field}" title="${esc(titleText)}" onclick="toggleTrackerBool('${encK}','${field}',this)">${on ? '✓' : '–'}</button></td>`;

  if (trackerViewMode === 'sheet') {
    host.innerHTML = `<div class="tablewrap" style="max-height:640px"><table class="sheet-table">
      <thead>
        <tr>
          <th rowspan="2">Unit / Branch &amp; Chapter</th>
          <th rowspan="2" title="Logged Lectures">Lec</th>
          <th rowspan="2" title="PW Class Notes">PW</th>
          <th rowspan="2" title="No. of times NCERT Read">NCERT</th>
          <th rowspan="2" title="Short Notes">SN</th>
          <th colspan="5">ALLEN MODULE</th>
          <th rowspan="2" title="DPPs">DPP</th>
          <th rowspan="2" title="MTG PYQs">PYQ</th>
          <th rowspan="2" title="Subject Reference Book">Ref</th>
          <th colspan="2">TEST</th>
          <th colspan="4">REVISION</th>
          <th rowspan="2" title="MTG PYQ Attempted / Correct">Q / C</th>
          <th rowspan="2" title="Mastery %">Mastery</th>
        </tr>
        <tr>
          <th title="Allen Exercise 1">EX1</th><th title="Allen Exercise 2">EX2</th><th title="Allen Exercise 3">EX3</th><th title="Allen Extra Edge">EXT</th><th title="Allen NCR & RACE">NCR</th>
          <th title="Test 1">1</th><th title="Test 2">2</th>
          <th title="Revision 1">1</th><th title="Revision 2">2</th><th title="Revision 3">3</th><th title="Revision 4">4</th>
        </tr>
      </thead>
      <tbody>${rows.map(r => {
        const encK = encodeURIComponent(r.key);
        const v = r.v || {};
        const pyqA = Number(v.pyqAttempted) || 0;
        const pyqC = Number(v.pyqCorrect) || 0;
        const refLabel = getTrackerRefBook(r.subject);
        const refShort = r.subject === 'Physics' ? 'DCP' : r.subject === 'Chemistry' ? 'Balaji' : 'Punch';
        return `<tr data-tracker-row="${encK}" data-lec="${r.lectures}" data-dpp="${r.dppCount}">
          <td>
            <div style="font-weight:800;font-size:12px;line-height:1.2">${esc(r.chapter)}</div>
            <div class="small" style="font-size:10px">${esc(r.subject)} · ${esc(r.unit)} · ~${r.avgQs}Q</div>
          </td>
          <td><b>${r.lectures}</b></td>
          ${sheetCell(encK, 'pwNotes', v.pwNotes, 'PW Notes')}
          <td>
            <div class="ncert-stepper">
              <button type="button" onclick="stepNcertReads('${encK}',-1,this)">-</button>
              <span data-ncert-val>${r.ncertReads}×</span>
              <button type="button" onclick="stepNcertReads('${encK}',1,this)">+</button>
            </div>
          </td>
          ${sheetCell(encK, 'shortNotes', v.shortNotes, 'Short Notes')}
          ${sheetCell(encK, 'allenEx1', v.allenEx1, 'Allen EX - 1')}
          ${sheetCell(encK, 'allenEx2', v.allenEx2, 'Allen EX - 2')}
          ${sheetCell(encK, 'allenEx3', v.allenEx3, 'Allen EX - 3')}
          ${sheetCell(encK, 'allenExtraEdge', v.allenExtraEdge, 'Allen Extra Edge')}
          ${sheetCell(encK, 'allenNcrRace', v.allenNcrRace, 'Allen NCR & RACE')}
          ${sheetCell(encK, 'dpps', v.dpps || r.dppCount > 0, 'DPPs')}
          ${sheetCell(encK, 'mtgPyq', v.mtgPyq, 'MTG PYQs')}
          <td><button type="button" class="chip-btn ${v.refBook ? 'on' : ''}" data-field="refBook" title="${esc(refLabel)}" onclick="toggleTrackerBool('${encK}','refBook',this)">${v.refBook ? '✓ ' : ''}${refShort}</button></td>
          ${sheetCell(encK, 'test1', v.test1, 'Test 1')}
          ${sheetCell(encK, 'test2', v.test2, 'Test 2')}
          ${sheetCell(encK, 'rev1', v.rev1, 'Revision 1')}
          ${sheetCell(encK, 'rev2', v.rev2, 'Revision 2')}
          ${sheetCell(encK, 'rev3', v.rev3, 'Revision 3')}
          ${sheetCell(encK, 'rev4', v.rev4, 'Revision 4')}
          <td>
            <div class="pyq-mini-wrap">
              <input type="number" min="0" value="${pyqA}" data-field="pyqAttempted" title="PYQ Attempted" onchange="updateChapterTracker('${encK}','pyqAttempted',this.value,this)">
              <input type="number" min="0" max="${pyqA}" value="${pyqC}" data-field="pyqCorrect" title="PYQ Correct" onchange="updateChapterTracker('${encK}','pyqCorrect',this.value,this)">
            </div>
          </td>
          <td data-mastery-cell><b>${r.mastery}%</b><div class="bar" style="width:48px;margin:3px auto 0"><i style="width:${r.mastery}%"></i></div></td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;
    return;
  }

  host.innerHTML = `<div class="tracker-cards">${rows.map(r => {
    const encK = encodeURIComponent(r.key);
    const v = r.v || {};
    const pyqA = Number(v.pyqAttempted) || 0;
    const pyqC = Number(v.pyqCorrect) || 0;
    const pyqAcc = pyqA ? Math.round((pyqC / pyqA) * 100) : 0;
    const refLabel = getTrackerRefBook(r.subject);
    return `<div class="tracker-card" data-tracker-row="${encK}" data-lec="${r.lectures}" data-dpp="${r.dppCount}">
      <div class="between" style="align-items:flex-start">
        <div>
          <div style="font-weight:850;font-size:15px;line-height:1.25">${esc(r.chapter)}</div>
          <div class="small" style="margin-top:3px">
            <span class="tag blue" style="padding:1px 7px;font-size:10px">${esc(r.subject)}</span>
            ${esc(r.unit)}
            ${r.yield ? ` · <span class="tag ${r.yield === 'High' ? 'due' : r.yield === 'Medium' ? 'purple' : ''}" style="padding:1px 6px;font-size:10px">${r.yield} · ~${r.avgQs}Q (${Math.round(r.avgQs * 4)}M)</span>` : ''}
            ${r.classLevel ? ` · Cl ${r.classLevel}` : ''}
          </div>
        </div>
        <div data-mastery-cell style="text-align:right;min-width:72px">
          <b style="font-size:16px;color:var(--primary)">${r.mastery}%</b>
          <div class="bar" style="width:72px;margin-top:4px"><i style="width:${r.mastery}%"></i></div>
        </div>
      </div>

      <div class="between" style="gap:8px;padding:6px 10px;border-radius:11px;background:var(--surface)">
        <div class="row" style="gap:8px">
          <span class="chip-group-label">NCERT Reads</span>
          <div class="ncert-stepper">
            <button type="button" onclick="stepNcertReads('${encK}',-1,this)">-</button>
            <span data-ncert-val>${r.ncertReads}×</span>
            <button type="button" onclick="stepNcertReads('${encK}',1,this)">+</button>
          </div>
        </div>
        <div class="small"><b>${r.lectures}</b> Lec · <b>${r.dppCount}</b> DPP logs (${r.attempted}Q)</div>
      </div>

      <div class="chip-row">
        <span class="chip-group-label">Notes &amp; Drills</span>
        ${chip(encK, 'pwNotes', 'PW Notes', v.pwNotes)}
        ${chip(encK, 'shortNotes', 'Short Notes', v.shortNotes)}
        ${chip(encK, 'dpps', 'DPPs', v.dpps || r.dppCount > 0)}
        ${chip(encK, 'mtgPyq', 'MTG PYQs', v.mtgPyq)}
        ${chip(encK, 'refBook', refLabel, v.refBook)}
      </div>

      <div class="chip-row">
        <span class="chip-group-label">Allen Module</span>
        ${chip(encK, 'allenEx1', 'EX - 1', v.allenEx1)}
        ${chip(encK, 'allenEx2', 'EX - 2', v.allenEx2)}
        ${chip(encK, 'allenEx3', 'EX - 3', v.allenEx3)}
        ${chip(encK, 'allenExtraEdge', 'Extra Edge', v.allenExtraEdge)}
        ${chip(encK, 'allenNcrRace', 'NCR & RACE', v.allenNcrRace)}
      </div>

      <div class="between" style="gap:8px;flex-wrap:wrap">
        <div class="chip-row">
          <span class="chip-group-label">Test &amp; Rev</span>
          ${chip(encK, 'test1', 'T1', v.test1)}
          ${chip(encK, 'test2', 'T2', v.test2)}
          ${chip(encK, 'rev1', 'R1', v.rev1)}
          ${chip(encK, 'rev2', 'R2', v.rev2)}
          ${chip(encK, 'rev3', 'R3', v.rev3)}
          ${chip(encK, 'rev4', 'R4', v.rev4)}
        </div>
        <div class="row" style="gap:6px">
          <span class="small">PYQs:</span>
          <input type="number" min="0" value="${pyqA}" data-field="pyqAttempted" title="MTG PYQs Attempted" style="width:62px;height:28px;padding:2px 6px;font-size:12px" onchange="updateChapterTracker('${encK}','pyqAttempted',this.value,this)">
          <input type="number" min="0" max="${pyqA}" value="${pyqC}" data-field="pyqCorrect" title="MTG PYQs Correct" style="width:62px;height:28px;padding:2px 6px;font-size:12px" onchange="updateChapterTracker('${encK}','pyqCorrect',this.value,this)">
          <span class="small" data-pyq-acc>${pyqA ? `${pyqAcc}%` : '—'}</span>
        </div>
      </div>
    </div>`;
  }).join('')}</div>`;
}

function refreshTrackerNodeInPlace(encodedKey, el) {
  const k = decodeURIComponent(encodedKey);
  const entry = (db.chapterTracker && db.chapterTracker[k]) || {};
  const rowEl = el ? el.closest('[data-tracker-row]') : document.querySelector(`[data-tracker-row="${encodedKey}"]`);
  const lecCount = rowEl ? Number(rowEl.dataset.lec) || 0 : 0;
  const dppCount = rowEl ? Number(rowEl.dataset.dpp) || 0 : 0;
  const mastery = computeTrackerMastery(lecCount, entry, dppCount);

  if (rowEl) {
    const mCell = rowEl.querySelector('[data-mastery-cell]');
    if (mCell) {
      const isTable = rowEl.tagName === 'TR';
      mCell.innerHTML = isTable
        ? `<b>${mastery}%</b><div class="bar" style="width:48px;margin:3px auto 0"><i style="width:${mastery}%"></i></div>`
        : `<b style="font-size:16px;color:var(--primary)">${mastery}%</b><div class="bar" style="width:72px;margin-top:4px"><i style="width:${mastery}%"></i></div>`;
    }
    const nVal = rowEl.querySelector('[data-ncert-val]');
    if (nVal) nVal.textContent = `${getTrackerNcertReads(entry)}×`;
    const attInp = rowEl.querySelector('input[data-field="pyqAttempted"]');
    const corInp = rowEl.querySelector('input[data-field="pyqCorrect"]');
    if (attInp) attInp.value = entry.pyqAttempted || 0;
    if (corInp) corInp.max = entry.pyqAttempted || 0;
    const accSpan = rowEl.querySelector('[data-pyq-acc]');
    if (accSpan) {
      const a = Number(entry.pyqAttempted) || 0;
      const c = Number(entry.pyqCorrect) || 0;
      accSpan.textContent = a ? `${Math.round((c / a) * 100)}%` : '—';
    }
  }

  const cachedRow = lastTrackerRows.find(r => r.key === k);
  if (cachedRow) {
    cachedRow.v = entry;
    cachedRow.ncertReads = getTrackerNcertReads(entry);
    cachedRow.mastery = mastery;
    renderTrackerKpis(lastTrackerRows);
  }
}

function stepNcertReads(encodedKey, delta, el) {
  const k = decodeURIComponent(encodedKey);
  db.chapterTracker = db.chapterTracker || {};
  const entry = db.chapterTracker[k] = db.chapterTracker[k] || {};
  const next = Math.max(0, getTrackerNcertReads(entry) + delta);
  entry.ncertReads = next;
  entry.ncert = next > 0;
  refreshTrackerNodeInPlace(encodedKey, el);
  saveDB(true);
  renderHomeDashboard();
  renderAiIntelWidget();
  showToast(`✓ NCERT read count: ${next}×`);
}

function toggleTrackerBool(encodedKey, field, el) {
  const k = decodeURIComponent(encodedKey);
  db.chapterTracker = db.chapterTracker || {};
  const entry = db.chapterTracker[k] = db.chapterTracker[k] || {};
  const next = !entry[field];
  entry[field] = next;
  if (el) {
    el.classList.toggle('on', next);
    if (el.closest('.sheet-table')) {
      if (field === 'refBook') {
        const sub = k.split('||')[0];
        const refShort = sub === 'Physics' ? 'DCP' : sub === 'Chemistry' ? 'Balaji' : 'Punch';
        el.textContent = (next ? '✓ ' : '') + refShort;
      } else {
        el.textContent = next ? '✓' : '–';
      }
    } else {
      const rawLabel = el.textContent.replace(/^✓\s*/, '');
      el.textContent = (next ? '✓ ' : '') + rawLabel;
    }
  }
  refreshTrackerNodeInPlace(encodedKey, el);
  saveDB(true);
  renderHomeDashboard();
  renderAiIntelWidget();
  showToast('✓ Chapter checklist updated');
}

function updateChapterTracker(encodedKey, field, value, el) {
  const k = decodeURIComponent(encodedKey);
  db.chapterTracker = db.chapterTracker || {};
  const entry = db.chapterTracker[k] = db.chapterTracker[k] || {};
  if (field === 'ncert') {
    const cnt = value ? Math.max(1, getTrackerNcertReads(entry)) : 0;
    entry.ncertReads = cnt;
    entry.ncert = cnt > 0;
  } else {
    entry[field] = Math.max(0, Number(value) || 0);
  }
  if (field === 'pyqCorrect' && (entry.pyqAttempted || 0) < entry.pyqCorrect) {
    entry.pyqAttempted = entry.pyqCorrect;
  }
  refreshTrackerNodeInPlace(encodedKey, el);
  saveDB(true);
  renderHomeDashboard();
  renderAiIntelWidget();
  showToast('✓ Chapter progress updated');
}

// ── 11. BACKLOG PLANNER ──
function addBacklog() {
  const chapter = document.getElementById('bChap').value.trim();
  if (!chapter) return showToast('Enter a backlog chapter name.', true);
  db.backlogs.push({
    id: 'b-' + Date.now(),
    subject: document.getElementById('bSub').value,
    chapter,
    count: Math.max(1, +document.getElementById('bCount').value || 1),
    priority: document.getElementById('bPriority').value,
    target: document.getElementById('bTarget').value
  });
  document.getElementById('bChap').value = '';
  saveDB();
  showToast(`Added "${chapter}" to Backlog`);
}

function openEditBacklogModal(id) {
  const b = db.backlogs.find(x => x.id === id);
  if (!b) return;
  openModal(`
    <h2>✎ Edit Backlog Entry</h2>
    <div class="row">
      <div class="field"><label>Subject</label>
        <select id="ebSub">${SUBS.map(s => `<option ${b.subject === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Priority</label>
        <select id="ebPrio">${['High', 'Medium', 'Low'].map(p => `<option ${b.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
      </div>
    </div>
    <div class="row" style="margin-top:10px">
      <div class="field"><label>Chapter Name</label><input id="ebChap" value="${esc(b.chapter)}"></div>
      <div class="field"><label>Pending Lectures</label><input type="number" min="1" id="ebCount" value="${b.count}"></div>
      <div class="field"><label>Target Date</label><input type="date" id="ebTarget" value="${b.target || ''}"></div>
    </div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="primary" onclick="saveEditedBacklog('${b.id}')">Save Backlog</button>
    </div>
  `);
}
function saveEditedBacklog(id) {
  const b = db.backlogs.find(x => x.id === id);
  if (!b) return;
  b.subject = document.getElementById('ebSub').value;
  b.priority = document.getElementById('ebPrio').value;
  b.chapter = document.getElementById('ebChap').value.trim() || b.chapter;
  b.count = Math.max(1, +document.getElementById('ebCount').value || 1);
  b.target = document.getElementById('ebTarget').value;
  closeEditModal();
  saveDB();
  showToast('✓ Backlog updated');
}
function backlogDoneOne(id) {
  const b = db.backlogs.find(x => x.id === id);
  if (b) {
    if (!Array.isArray(db.backlogCompletionLog)) db.backlogCompletionLog = [];
    const logId = 'blog-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    const entry = {
      logId,
      date: today(),
      backlogId: id,
      subject: b.subject,
      chapter: b.chapter,
      priority: b.priority || 'Medium',
      target: b.target || ''
    };
    if (typeof wcOnExternalBacklogDone === 'function') {
      const matchedTaskId = wcOnExternalBacklogDone(entry);
      if (matchedTaskId) entry.wcTaskId = matchedTaskId;
    }
    db.backlogCompletionLog.push(entry);
    if (--b.count <= 0) db.backlogs = db.backlogs.filter(x => x.id !== id);
    showToast(`✓ Completed 1 backlog lecture of ${b.chapter}`);
  }
  saveDB();
}
function undoBacklogDoneLog(logIdOrIdx) {
  db.backlogCompletionLog = db.backlogCompletionLog || [];
  let idx = db.backlogCompletionLog.findIndex(x => x.logId === logIdOrIdx);
  if (idx < 0 && !isNaN(Number(logIdOrIdx))) idx = Number(logIdOrIdx);
  const entry = db.backlogCompletionLog[idx];
  if (!entry) return;
  db.backlogCompletionLog.splice(idx, 1);
  const existing = (db.backlogs || []).find(x => x.id === entry.backlogId || (x.subject === entry.subject && x.chapter === entry.chapter));
  if (existing) existing.count = (Number(existing.count) || 0) + 1;
  else db.backlogs.push({ id: entry.backlogId || ('b-' + Date.now()), subject: entry.subject, chapter: entry.chapter, count: 1, priority: entry.priority || 'Medium', target: entry.target || '' });
  if (typeof wcOnExternalBacklogUndo === 'function') wcOnExternalBacklogUndo(entry);
  saveDB();
  showToast(`Restored 1 backlog lecture of ${entry.chapter}`);
}
function removeBacklog(id) {
  db.backlogs = db.backlogs.filter(x => x.id !== id);
  saveDB();
  showToast('Backlog item removed');
}

function smartBacklogPlan() {
  const units = [];
  (db.backlogs || []).forEach((b, bi) => {
    for (let i = 0; i < Math.max(0, +b.count || 0); i++) units.push({ b, index: i, bi });
  });
  const settings = db.backlogSettings || { mode: 'daily', perDay: 3, deadline: '' };
  const rank = { High: 0, Medium: 1, Low: 2 };
  units.sort((a, b) => (rank[a.b.priority] ?? 1) - (rank[b.b.priority] ?? 1) || (a.b.target || '9999').localeCompare(b.b.target || '9999'));
  const ds = today();
  const doneTodayCount = (db.backlogCompletionLog || []).filter(x => x.date === ds).length;
  let perDay = Math.max(1, +settings.perDay || 3);
  let cursor = ds;
  if (settings.mode === 'deadline' && settings.deadline) {
    const days = Math.max(1, Math.ceil((dateObj(settings.deadline) - dateObj(cursor)) / 86400000) + 1);
    perDay = Math.max(1, Math.ceil((units.length + doneTodayCount) / days));
  }
  const out = [];
  let isFirstDay = true;
  while (units.length) {
    const batchSize = isFirstDay ? Math.max(0, perDay - doneTodayCount) : perDay;
    isFirstDay = false;
    if (batchSize > 0) {
      const batch = units.splice(0, batchSize);
      batch.forEach(u => out.push({ ...u, date: cursor }));
    }
    cursor = plus(cursor, 1);
  }
  return out;
}

function updatePlannerModeUI() {
  const mode = document.getElementById('backlogMode').value;
  document.getElementById('dailyTargetField').style.display = mode === 'daily' ? '' : 'none';
  document.getElementById('deadlineField').style.display = mode === 'deadline' ? '' : 'none';
  db.backlogSettings = {
    mode,
    perDay: Math.max(1, +document.getElementById('dailyTarget').value || 3),
    deadline: document.getElementById('plannerDeadline').value
  };
  saveDB();
}

function renderBacklogs() {
  const settings = db.backlogSettings || { mode: 'daily', perDay: 3, deadline: '' };
  const modeSel = document.getElementById('backlogMode');
  const dtInp = document.getElementById('dailyTarget');
  const dlInp = document.getElementById('plannerDeadline');
  if (modeSel && modeSel.value !== settings.mode) modeSel.value = settings.mode;
  if (dtInp && document.activeElement !== dtInp) dtInp.value = settings.perDay || 3;
  if (dlInp && settings.deadline && document.activeElement !== dlInp) dlInp.value = settings.deadline;
  document.getElementById('dailyTargetField').style.display = settings.mode === 'daily' ? '' : 'none';
  document.getElementById('deadlineField').style.display = settings.mode === 'deadline' ? '' : 'none';

  const plan = smartBacklogPlan();
  const planEl = document.getElementById('backlogAIPlan');
  if (planEl) {
    planEl.innerHTML = plan.length
      ? `Smart Plan: <b>${plan.length}</b> pending lecture(s) across <b>${db.backlogs.length}</b> chapter(s) · Projected finish: <b>${plan[plan.length - 1].date}</b>`
      : '🎉 Zero backlog lectures remaining!';
  }
  document.getElementById('backlogTable').innerHTML = db.backlogs.length ? `<div class="tablewrap"><table class="compact-table">
    <thead><tr><th>Subject &amp; Chapter</th><th>Pending Lectures</th><th>Priority</th><th>Target Date</th><th>Actions</th></tr></thead>
    <tbody>${db.backlogs.map(b => `
      <tr>
        <td><b>${esc(b.chapter)}</b><div class="small">${esc(b.subject)}</div></td>
        <td><b>${b.count}</b></td>
        <td><span class="tag ${b.priority === 'High' ? 'late' : b.priority === 'Medium' ? 'due' : ''}">${esc(b.priority)}</span></td>
        <td>${esc(b.target || '—')}</td>
        <td>
          <div class="row">
            <button class="sm" onclick="openEditBacklogModal('${b.id}')">✎ Edit</button>
            <button class="sm primary" onclick="backlogDoneOne('${b.id}')">✓ Done 1</button>
            <button class="sm danger" onclick="removeBacklog('${b.id}')">Remove</button>
          </div>
        </td>
      </tr>
    `).join('')}</tbody></table></div>` : '<div class="empty">No backlog items. You are completely caught up!</div>';
}

