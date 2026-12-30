// ── 12. CALENDAR & WEEKLY SCHEDULE ──
let calYear = new Date().getFullYear(), calMonth = new Date().getMonth(), selectedCalDate = today();

function changeMonth(delta) {
  const d = new Date(calYear, calMonth + delta, 1);
  calYear = d.getFullYear();
  calMonth = d.getMonth();
  renderCalendar();
}
function selectCalendarDate(ds) {
  selectedCalDate = ds;
  renderCalendar();
}

function updateOneSlotStartDate(val) {
  if (!val) return;
  db.oneSlotStartDate = val;
  saveDB();
  showToast(`1-Slot start date updated to ${val}`);
}

function updatePwClassEndDate(val) {
  if (!val) return;
  db.classCalEnd = val;
  saveDB();
  showToast(`PW class schedule extended until ${val}`);
}

function renderWeeklyScheduleTable() {
  const endInput = document.getElementById('pwClassEndDateInput');
  if (endInput && endInput.value !== getClassCalEnd()) endInput.value = getClassCalEnd();
  const tbody = document.getElementById('weeklyScheduleTableBody');
  if (!tbody) return;
  const wp = db.oneSlotWeeklyPlan || buildDefaultOneSlotWeeklyPlan();
  const cp = db.pwClassWeeklyPlan || buildDefaultPwClassWeeklyPlan();
  const order = [1, 2, 3, 4, 5, 6, 0];

  tbody.innerHTML = order.map(dow => {
    const dayName = DAY_NAMES[dow];
    const isSun = dow === 0;
    const os = wp[dow] || { subject: 'None', mode: 'off' };
    const cl = cp[dow] || ['None', 'None'];

    let oneSlotCell = '';
    if (!os.subject || os.subject === 'None' || os.mode === 'off') {
      oneSlotCell = `<span class="tag due">Full-Length Mock Test &amp; Catch-up</span>`;
    } else {
      const cls = os.mode === 'prac_same' ? 'prac' : (SUB_SLOT_CLASS[os.subject] || 'chem');
      const label = `${os.subject} — ${formatOneSlotModeLabel(os.subject, os.mode)}`;
      oneSlotCell = `<span class="slot ${cls}">${esc(label)}</span>`;
    }

    const renderClassSlot = (sub, fallbackTag) => {
      if (!sub || sub === 'None') return `<span class="tag">${fallbackTag}</span>`;
      const cls = SUB_SLOT_CLASS[sub] || 'chem';
      return `<span class="slot ${cls}">${esc(sub)}</span>`;
    };

    return `<tr>
      <td><span class="day-pill ${isSun ? 'sun' : ''}">${dayName}</span></td>
      <td>${oneSlotCell}</td>
      <td>${renderClassSlot(cl[0], isSun ? 'Buffer Slot' : 'No Fixed Class')}</td>
      <td>${renderClassSlot(cl[1], isSun ? 'Weekly Reset' : 'No Fixed Class')}</td>
    </tr>`;
  }).join('');
}

function openWeeklyScheduleModal() {
  const wp = db.oneSlotWeeklyPlan || buildDefaultOneSlotWeeklyPlan();
  const cp = db.pwClassWeeklyPlan || buildDefaultPwClassWeeklyPlan();
  const order = [1, 2, 3, 4, 5, 6, 0];
  const subOptions = ['Botany', 'Zoology', 'Chemistry', 'Physics', 'None'];
  const modeOptions = [
    ['rev_prac', 'Revision + Question Practice (Advances Queue)'],
    ['rev_only', 'Chapter Revision Only (Advances Queue)'],
    ['prac_same', 'Question Practice (Same Chapter Studied Earlier)'],
    ['prac_new', 'Question Practice (Advances Queue)'],
    ['off', 'Mock Test / Catch-up Day (No 1-Slot Chapter)']
  ];

  openModal(`
    <h2>✎ Edit 1-Slot Weekly Schedule &amp; PW Class End Date</h2>
    <p class="small">Changes update the <b>1-Slot Revision</b> tab, <b>Overview Daily Task</b> tab, and <b>Calendar</b> immediately.</p>
    <div class="field" style="margin:10px 0 14px">
      <label>📅 PW Class Schedule Active Until</label>
      <input type="date" id="wmClassEndDate" value="${getClassCalEnd()}">
    </div>
    <div style="max-height:360px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--surface2)">
      ${order.map(dow => {
        const os = wp[dow] || { subject: 'None', mode: 'off' };
        const cl = cp[dow] || ['None', 'None'];
        return `
        <div style="padding:10px 0;border-bottom:1px solid var(--line)">
          <div class="between" style="margin-bottom:6px">
            <b>${DAY_NAMES[dow]}</b>
            <span class="small">1-Slot &amp; PW Classes</span>
          </div>
          <div class="row">
            <div class="field" style="min-width:125px">
              <label>1-Slot Subject</label>
              <select id="wm-os-sub-${dow}">
                ${subOptions.map(s => `<option value="${s}" ${os.subject === s ? 'selected' : ''}>${s === 'None' ? 'No Subject (Rest/Mock)' : s}</option>`).join('')}
              </select>
            </div>
            <div class="field" style="min-width:210px;flex:2">
              <label>1-Slot Activity Mode</label>
              <select id="wm-os-mode-${dow}">
                ${modeOptions.map(([val, text]) => `<option value="${val}" ${os.mode === val ? 'selected' : ''}>${text}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="row" style="margin-top:6px">
            <div class="field">
              <label>PW Class Slot 1 (4:00–5:45 PM)</label>
              <select id="wm-cl1-${dow}">
                ${subOptions.map(s => `<option value="${s}" ${cl[0] === s ? 'selected' : ''}>${s === 'None' ? 'No Class' : s}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>PW Class Slot 2 (6:15 / 6:30 PM)</label>
              <select id="wm-cl2-${dow}">
                ${subOptions.map(s => `<option value="${s}" ${cl[1] === s ? 'selected' : ''}>${s === 'None' ? 'No Class' : s}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>
    <div class="row" style="margin-top:14px;justify-content:space-between">
      <button class="sm" onclick="resetDefaultWeeklySchedule()">↺ Reset Default</button>
      <div class="row">
        <button onclick="closeEditModal()">Cancel</button>
        <button class="primary" onclick="saveWeeklyScheduleModal()">Save Schedule</button>
      </div>
    </div>
  `);
}

function saveWeeklyScheduleModal() {
  const newEnd = document.getElementById('wmClassEndDate')?.value;
  if (newEnd) db.classCalEnd = newEnd;

  const newOs = {};
  const newCl = {};
  [1, 2, 3, 4, 5, 6, 0].forEach(dow => {
    const sub = document.getElementById(`wm-os-sub-${dow}`)?.value || 'None';
    let mode = document.getElementById(`wm-os-mode-${dow}`)?.value || 'off';
    if (sub === 'None') mode = 'off';
    else if (mode === 'off') mode = 'rev_prac';
    newOs[dow] = { subject: sub, mode };

    const c1 = document.getElementById(`wm-cl1-${dow}`)?.value || 'None';
    const c2 = document.getElementById(`wm-cl2-${dow}`)?.value || 'None';
    newCl[dow] = [c1, c2];
  });

  db.oneSlotWeeklyPlan = newOs;
  db.pwClassWeeklyPlan = newCl;
  closeEditModal();
  saveDB();
  showToast('✓ Weekly schedule saved');
}

function resetDefaultWeeklySchedule() {
  db.oneSlotWeeklyPlan = buildDefaultOneSlotWeeklyPlan();
  db.pwClassWeeklyPlan = buildDefaultPwClassWeeklyPlan();
  closeEditModal();
  saveDB();
  showToast('Weekly schedule reset to default');
}

function renderCalendar() {
  renderWeeklyScheduleTable();
  const first = new Date(calYear, calMonth, 1);
  const start = new Date(calYear, calMonth, 1);
  start.setDate(1 - first.getDay());
  document.getElementById('calendarMonth').textContent = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const horizonEnd = plus(fmtDate(new Date(calYear, calMonth + 2, 1)), 15);
  const oneSlot = generateOneSlotSchedule(horizonEnd);
  const curOcc = currentChapterOccurrences();
  const backs = smartBacklogPlan();
  const aiBlocks = Array.isArray(db.aiTimeBlocks) ? db.aiTimeBlocks : [];

  let html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="cal-dayname">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const ds = fmtDate(d);
    const os = oneSlot.filter(x => x.date === ds);
    const co = curOcc.filter(x => x.date === ds);
    const bk = backs.filter(x => x.date === ds);
    const ab = aiBlocks.filter(x => x.date === ds && !x.done);
    const cl = classesForDate(ds);
    const isCurMonth = d.getMonth() === calMonth;
    html += `<button class="cal-cell ${isCurMonth ? '' : 'dim'} ${ds === selectedCalDate ? 'selected' : ''} ${ds === today() ? 'today' : ''}" onclick="selectCalendarDate('${ds}')">
      <span class="cal-num">${d.getDate()}</span>
      ${cl.length ? `<span class="cal-event cls">▣ ${cl.map(c => c[0]).join(' + ')}</span>` : ''}
      ${os.length ? `<span class="cal-event">↻ 1-Slot: ${esc(os[0].subject)}</span>` : ''}
      ${co.length ? `<span class="cal-event cur">✎ ${co.length} Current</span>` : ''}
      ${ab.length ? `<span class="cal-event ai">⚡ ${ab.length} AI Focus</span>` : ''}
      ${bk.length ? `<span class="cal-event backlog">⚑ ${bk.length} Backlog</span>` : ''}
    </button>`;
  }
  document.getElementById('calendarGrid').innerHTML = html;
  document.getElementById('selectedDateTitle').textContent = dateObj(selectedCalDate).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const dayOs = oneSlot.filter(x => x.date === selectedCalDate);
  const dayCo = curOcc.filter(x => x.date === selectedCalDate);
  const dayBk = backs.filter(x => x.date === selectedCalDate);
  const dayAb = aiBlocks.filter(x => x.date === selectedCalDate);
  const dayCl = classesForDate(selectedCalDate);
  let tasks = '';
  const hasOverride = !!(db.pwClassOverrides && Array.isArray(db.pwClassOverrides[selectedCalDate]));
  const isTodaySel = selectedCalDate === today();
  if (dayCl.length) {
    tasks += `<div class="day-task between">
      <div>
        <span class="tag blue">PW Classes</span>
        ${hasOverride ? '<span class="tag purple" style="font-size:10px;padding:1px 6px">Custom</span>' : ''}
        <b>${dayCl.map(c => esc(c[0])).join(' &amp; ')}</b>
        ${isTodaySel ? '<span class="tag due" style="font-size:10px;padding:1px 6px">Today</span>' : ''}
      </div>
      <div class="row" style="gap:6px;flex-shrink:0">
        <button type="button" class="sm primary" onclick="openEditDateClassesModal('${selectedCalDate}')">✎ Edit ${isTodaySel ? "Today's " : ''}Class</button>
      </div>
    </div>`;
  } else {
    tasks += `<div class="day-task between">
      <div>
        <span class="tag">PW Classes</span>
        ${hasOverride ? '<span class="tag due" style="font-size:10px;padding:1px 6px">Holiday / Off</span>' : ''}
        <span class="small">No PW classes scheduled${isTodaySel ? ' today' : ''}</span>
      </div>
      <button type="button" class="sm primary" onclick="openEditDateClassesModal('${selectedCalDate}')">✎ ${hasOverride ? 'Edit' : 'Add'} ${isTodaySel ? "Today's " : ''}Class</button>
    </div>`;
  }
  dayAb.forEach(b => {
    tasks += `<div class="day-task between">
      <div>
        <span class="tag">⚡ AI Block · ${esc(b.timeSlot || 'Focus')} (${b.hours || 1.5}h)</span>
        <b>${esc(b.chapter)}</b>
        <span class="small">(${esc(b.subject)} · ${esc(b.task || 'High-ROI Focus')}${b.marksPotential ? ` · +${b.marksPotential}M ROI` : ''})</span>
      </div>
      <div class="row" style="gap:6px">
        <input class="check" type="checkbox" ${b.done ? 'checked' : ''} onchange="toggleAiTimeBlock('${b.id}',this.checked)">
        <button type="button" class="sm danger" onclick="deleteAiTimeBlock('${b.id}')" title="Remove block">✕</button>
      </div>
    </div>`;
  });
  dayCo.forEach(t => {
    tasks += `<div class="day-task between">
      <div><span class="tag purple">Current · ${t.label}</span> <b>${esc(t.chapter)}</b> <span class="small">(${t.subject} · ${esc(t.topic)})</span></div>
      <input class="check" type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleCurrentChapterCheck('${t.item.id}','${t.key}',this.checked)">
    </div>`;
  });
  dayOs.forEach(t => {
    tasks += `<div class="day-task between">
      <div><span class="tag ${t.isPracticeOnly ? 'purple' : 'blue'}">1-Slot · ${esc(t.taskMode)}</span> <b>${esc(t.chapter)}</b> <span class="small">(${t.subject} · Cycle ${t.cycle})</span></div>
      <input class="check" type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTwoSlotCheck('${t.checkKey}', this.checked)">
    </div>`;
  });
  dayBk.forEach(t => {
    tasks += `<div class="day-task between">
      <div><span class="tag due">Backlog</span> <b>${esc(t.b.chapter)}</b> <span class="small">(${t.b.subject})</span></div>
      <button class="sm" onclick="backlogDoneOne('${t.b.id}')">Complete 1</button>
    </div>`;
  });
  document.getElementById('selectedDayTasks').innerHTML = tasks || '<div class="empty">No scheduled revisions, classes, AI blocks, or backlog tasks on this date.</div>';
}

function toggleAiTimeBlock(id, done) {
  db.aiTimeBlocks = db.aiTimeBlocks || [];
  const item = db.aiTimeBlocks.find(b => b.id === id);
  if (!item) return;
  item.done = !!done;
  saveDB();
  showToast(item.done ? `✓ Completed AI block: ${item.chapter}` : `Reopened AI block: ${item.chapter}`);
}

function deleteAiTimeBlock(id) {
  db.aiTimeBlocks = (db.aiTimeBlocks || []).filter(b => b.id !== id);
  saveDB();
  showToast('Removed scheduled AI time-block');
}

function openEditDateClassesModal(ds) {
  const targetDate = ds || today();
  const hasOverride = !!(db.pwClassOverrides && Array.isArray(db.pwClassOverrides[targetDate]));
  const dow = dateObj(targetDate).getDay();
  const weeklyPlan = (db.pwClassWeeklyPlan || buildDefaultPwClassWeeklyPlan())[dow] || ['None', 'None'];
  const currentSlots = hasOverride ? db.pwClassOverrides[targetDate] : weeklyPlan;
  const s1 = currentSlots[0] || 'None';
  const s2 = currentSlots[1] || 'None';
  const s3 = currentSlots[2] || 'None';
  const opts = ['None', 'Botany', 'Zoology', 'Chemistry', 'Physics'];
  const niceDate = dateObj(targetDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const renderOpts = sel => opts.map(o => `<option value="${o}" ${o === sel ? 'selected' : ''}>${o === 'None' ? 'No Class' : o}</option>`).join('');

  openModal(`
    <h2>✎ Edit PW Classes — ${esc(niceDate)}</h2>
    <p class="small">Changes apply only to <b>${esc(targetDate)}</b>${targetDate === today() ? ' (Today)' : ''} and update Home, Overview, Overdue tracking &amp; Calendar immediately.</p>
    <div class="row" style="margin-top:12px">
      <div class="field"><label>Slot 1 (4:00–5:45 PM)</label><select id="edcSlot1">${renderOpts(s1)}</select></div>
      <div class="field"><label>Slot 2 (6:15 / 6:30 PM)</label><select id="edcSlot2">${renderOpts(s2)}</select></div>
      <div class="field"><label>Extra Slot (Optional)</label><select id="edcSlot3">${renderOpts(s3)}</select></div>
    </div>
    <div class="row" style="margin-top:14px;justify-content:space-between;flex-wrap:wrap;gap:8px">
      <div class="row" style="gap:6px">
        <button type="button" class="sm danger" onclick="markDateClassHoliday('${esc(targetDate)}')">No Class / Holiday</button>
        ${hasOverride ? `<button type="button" class="sm" onclick="resetDateClassesOverride('${esc(targetDate)}')">↺ Weekly Default</button>` : ''}
      </div>
      <div class="row" style="gap:6px">
        <button type="button" onclick="closeEditModal()">Cancel</button>
        <button type="button" class="primary" onclick="saveDateClassesOverride('${esc(targetDate)}')">Save Class</button>
      </div>
    </div>
  `);
}

function saveDateClassesOverride(ds) {
  if (!db.pwClassOverrides || typeof db.pwClassOverrides !== 'object') db.pwClassOverrides = {};
  const s1 = document.getElementById('edcSlot1')?.value || 'None';
  const s2 = document.getElementById('edcSlot2')?.value || 'None';
  const s3 = document.getElementById('edcSlot3')?.value || 'None';
  const raw = [s1, s2, s3].filter(x => x && x !== 'None');
  db.pwClassOverrides[ds] = raw.length ? raw : ['None'];
  closeEditModal();
  saveDB();
  showToast(raw.length ? `✓ Updated ${ds} classes: ${raw.join(' & ')}` : `✓ Marked ${ds} as No Class / Holiday`);
}

function markDateClassHoliday(ds) {
  if (!db.pwClassOverrides || typeof db.pwClassOverrides !== 'object') db.pwClassOverrides = {};
  db.pwClassOverrides[ds] = ['None'];
  closeEditModal();
  saveDB();
  showToast(`✓ Marked ${ds} as Holiday (No PW Class)`);
}

function resetDateClassesOverride(ds) {
  if (db.pwClassOverrides && ds in db.pwClassOverrides) delete db.pwClassOverrides[ds];
  closeEditModal();
  saveDB();
  showToast(`↺ Reset ${ds} to weekly class schedule`);
}

// ── 13. CANVAS CHARTS ──
function chartCanvas(id) {
  const c = document.getElementById(id);
  if (!c) return null;
  const r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  const w = Math.max(280, r.width || 420), h = Math.max(170, r.height || 200);
  c.width = w * d;
  c.height = h * d;
  const x = c.getContext('2d');
  x.scale(d, d);
  return { c, x, w, h };
}
function cssv(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }

function renderOverviewCharts() {
  const z1 = chartCanvas('ovSubjectPieChart');
  if (z1) {
    const { x, w, h } = z1;
    const vals = SUBS.map(s => db.classes.filter(c => c.subject === s).length);
    const total = vals.reduce((a, b) => a + b, 0) || 1;
    const tagEl = document.getElementById('ovPieTotalTag');
    if (tagEl) tagEl.textContent = `${total} Total Lectures`;

    let a = -Math.PI / 2, cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.37, inner = r * 0.58;
    x.clearRect(0, 0, w, h);
    vals.forEach((v, i) => {
      const b = a + (v / total) * Math.PI * 2;
      x.beginPath();
      x.arc(cx, cy, r, a, b);
      x.arc(cx, cy, inner, b, a, true);
      x.closePath();
      x.fillStyle = palette[i];
      x.fill();
      a = b;
    });
    x.textAlign = 'center';
    x.fillStyle = cssv('--text');
    x.font = '800 22px system-ui';
    x.fillText(String(total), cx, cy + 4);
    x.font = '10px system-ui';
    x.fillStyle = cssv('--muted');
    x.fillText('LECTURES', cx, cy + 18);

    const legEl = document.getElementById('ovSubjectPieLegend');
    if (legEl) {
      legEl.innerHTML = SUBS.map((s, i) => {
        const pct = Math.round((vals[i] / total) * 100);
        return `<span><i class="legend-dot" style="background:${palette[i]}"></i><b>${s}:</b> ${vals[i]} (${pct}%)</span>`;
      }).join('');
    }
  }

  const z2 = chartCanvas('ovActivityGraph');
  if (z2) {
    const { x, w, h } = z2;
    const end = dateObj(today());
    const labels = [], lecVals = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(d.getDate() - i * 7);
      const a = new Date(d);
      a.setDate(a.getDate() - 6);
      const lo = fmtDate(a), hi = fmtDate(d);
      labels.push((d.getMonth() + 1) + '/' + d.getDate());
      lecVals.push(db.classes.filter(c => c.status === 'completed' && c.date >= lo && c.date <= hi).length);
    }
    const max = Math.max(5, ...lecVals);
    const pad = { l: 32, r: 14, t: 16, b: 28 };
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    x.clearRect(0, 0, w, h);

    for (let k = 0; k <= 4; k++) {
      const y = pad.t + (ih * k) / 4;
      x.strokeStyle = cssv('--line');
      x.beginPath(); x.moveTo(pad.l, y); x.lineTo(w - pad.r, y); x.stroke();
      x.fillStyle = cssv('--muted');
      x.font = '10px system-ui';
      x.fillText(String(Math.round((max * (4 - k)) / 4)), 4, y + 3);
    }

    const pts = lecVals.map((v, i) => ({
      x: pad.l + (iw * i) / Math.max(1, labels.length - 1),
      y: pad.t + ih - (v / max) * ih
    }));
    if (pts.length) {
      const g = x.createLinearGradient(0, pad.t, 0, h);
      g.addColorStop(0, 'rgba(46,232,182,0.32)');
      g.addColorStop(1, 'rgba(46,232,182,0.0)');
      x.beginPath();
      pts.forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)));
      x.lineTo(pts[pts.length - 1].x, pad.t + ih);
      x.lineTo(pts[0].x, pad.t + ih);
      x.closePath();
      x.fillStyle = g;
      x.fill();

      x.beginPath();
      pts.forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)));
      x.strokeStyle = cssv('--primary');
      x.lineWidth = 2.6;
      x.stroke();
      pts.forEach(p => {
        x.beginPath(); x.arc(p.x, p.y, 3.8, 0, Math.PI * 2);
        x.fillStyle = cssv('--primary'); x.fill();
      });
    }
    labels.forEach((lab, i) => {
      const xx = pad.l + (iw * i) / Math.max(1, labels.length - 1);
      x.fillStyle = cssv('--muted');
      x.textAlign = 'center';
      x.fillText(lab, xx, h - 8);
    });

    const allRevs = getUnifiedRevisions();
    const doneRevs = allRevs.filter(r => r.done).length;
    const leg2 = document.getElementById('ovActivityLegend');
    if (leg2) {
      leg2.innerHTML = `Completed Lectures: <b>${db.classes.filter(c => c.status === 'completed').length}</b> · Revisions Completed: <b>${doneRevs}</b> · Pending Backlog Lectures: <b>${db.backlogs.reduce((s, b) => s + (+b.count || 0), 0)}</b>`;
    }
  }
}

function drawMockScoreChart() {
  const z = chartCanvas('mockScoreChart');
  if (!z) return;
  const { x, w, h } = z;
  const list = [...(db.mockTests || [])].sort((a, b) => a.date.localeCompare(b.date));
  x.clearRect(0, 0, w, h);

  if (!list.length) {
    x.fillStyle = cssv('--muted');
    x.font = '13px system-ui';
    x.textAlign = 'center';
    x.fillText('Log your first mock test above to plot your trajectory vs target score.', w / 2, h / 2);
    return;
  }

  const pad = { l: 44, r: 24, t: 24, b: 36 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const maxScore = 720;
  const minVal = Math.min(...list.map(m => +m.total || 0), ...list.map(m => +m.target || 660));
  const minScore = list.length ? Math.max(0, Math.floor((minVal - 50) / 50) * 50) : 0;
  const span = Math.max(100, maxScore - minScore);

  for (let k = 0; k <= 4; k++) {
    const val = Math.round(minScore + (span * (4 - k)) / 4);
    const y = pad.t + (ih * k) / 4;
    x.strokeStyle = cssv('--line');
    x.beginPath(); x.moveTo(pad.l, y); x.lineTo(w - pad.r, y); x.stroke();
    x.fillStyle = cssv('--muted');
    x.font = '10px system-ui';
    x.textAlign = 'right';
    x.fillText(String(val), pad.l - 6, y + 3);
  }

  const xPos = idx => list.length === 1 ? pad.l + iw / 2 : pad.l + (iw * idx) / (list.length - 1);
  const yPos = val => pad.t + ih - (Math.max(0, Math.min(span, val - minScore)) / span) * ih;

  x.save();
  x.setLineDash([6, 4]);
  x.strokeStyle = cssv('--orange');
  x.lineWidth = 2;
  x.beginPath();
  list.forEach((m, i) => {
    const px = xPos(i), py = yPos(m.target || 660);
    if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
  });
  if (list.length === 1) {
    const py = yPos(list[0].target || 660);
    x.moveTo(pad.l, py); x.lineTo(w - pad.r, py);
  }
  x.stroke();
  x.restore();
  x.fillStyle = cssv('--orange');
  x.font = 'bold 10.5px system-ui';
  x.textAlign = 'left';
  x.fillText(`Target ${list[list.length - 1].target || 660}`, pad.l + 6, yPos(list[list.length - 1].target || 660) - 6);

  const pts = list.map((m, i) => ({ x: xPos(i), y: yPos(m.total), m }));
  if (pts.length > 1) {
    const grad = x.createLinearGradient(0, pad.t, 0, h);
    grad.addColorStop(0, 'rgba(46,232,182,0.3)');
    grad.addColorStop(1, 'rgba(46,232,182,0.0)');
    x.beginPath();
    pts.forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)));
    x.lineTo(pts[pts.length - 1].x, pad.t + ih);
    x.lineTo(pts[0].x, pad.t + ih);
    x.closePath();
    x.fillStyle = grad;
    x.fill();
  }

  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)));
  x.strokeStyle = cssv('--primary');
  x.lineWidth = 2.8;
  x.stroke();

  pts.forEach(p => {
    x.beginPath();
    x.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    x.fillStyle = cssv('--primary');
    x.fill();
    x.fillStyle = cssv('--text');
    x.font = 'bold 11px system-ui';
    x.textAlign = 'center';
    x.fillText(`${p.m.total}`, p.x, p.y - 8);
    x.fillStyle = cssv('--muted');
    x.font = '10px system-ui';
    x.fillText(p.m.date.slice(5), p.x, h - 10);
  });
}

function renderAnalyticsCharts() {
  const z = chartCanvas('subjectChart');
  if (z) {
    const { x, w, h } = z;
    const vals = SUBS.map(s => db.classes.filter(c => c.subject === s).length);
    const total = vals.reduce((a, b) => a + b, 0) || 1;
    let a = -Math.PI / 2, cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.35, inner = r * 0.62;
    x.clearRect(0, 0, w, h);
    vals.forEach((v, i) => {
      const b = a + (v / total) * Math.PI * 2;
      x.beginPath(); x.arc(cx, cy, r, a, b); x.arc(cx, cy, inner, b, a, true); x.closePath();
      x.fillStyle = palette[i]; x.fill(); a = b;
    });
    x.textAlign = 'center'; x.fillStyle = cssv('--text'); x.font = '700 22px system-ui';
    x.fillText(String(total), cx, cy + 6);
    document.getElementById('subjectLegend').innerHTML = SUBS.map((s, i) => `<span><i class="legend-dot" style="background:${palette[i]}"></i>${s}: ${vals[i]}</span>`).join('');
  }

  const z2 = chartCanvas('revisionChart');
  if (z2) {
    const { x, w, h } = z2;
    const all = getUnifiedRevisions().filter(r => r.date <= plus(today() > getSlotStart() ? today() : getSlotStart(), 14));
    const done = all.filter(r => r.done).length;
    const tot = Math.max(1, all.length);
    x.clearRect(0, 0, w, h);
    [['Completed', done, cssv('--primary')], ['Pending Window', all.length - done, cssv('--surface3')]].forEach(([lab, val, col], i) => {
      const y = 45 + i * 75;
      x.fillStyle = cssv('--muted'); x.font = '12px system-ui'; x.fillText(`${lab}: ${val}`, 12, y - 8);
      x.fillStyle = cssv('--surface3'); x.beginPath(); x.roundRect(12, y, w - 24, 18, 9); x.fill();
      x.fillStyle = col; x.beginPath(); x.roundRect(12, y, Math.max(4, (w - 24) * (val / tot)), 18, 9); x.fill();
    });
  }

  const mBox = document.getElementById('analyticsMetrics');
  if (mBox) {
    const pAtt = db.practice.reduce((s, p) => s + (+p.attempted || 0), 0);
    const pCor = db.practice.reduce((s, p) => s + (+p.correct || 0), 0);
    const openMistakes = (db.mistakeVault || []).filter(m => m.status === 'open').length;
    mBox.innerHTML = `
      <div class="metricline"><span class="muted">Total MCQs Attempted</span><b>${pAtt} (${pCor} Correct)</b></div>
      <div class="metricline"><span class="muted">Mistake Vault Items Needing Review</span><b>${openMistakes}</b></div>
    `;
  }
}

// ── 14. STUDY TIMER, POMODORO, AMBIENT AUDIO & BACKUP ──
function studyStore() {
  const logs = (db && db.studyLogs) ? db.studyLogs : {};
  return Object.entries(logs).map(([date, hours]) => ({ date, hours: Number(hours) || 0 }));
}

function addStudyHours(dateStr, hrs) {
  if (!db.studyLogs || typeof db.studyLogs !== 'object') db.studyLogs = {};
  const prev = Number(db.studyLogs[dateStr]) || 0;
  db.studyLogs[dateStr] = +(prev + Number(hrs)).toFixed(2);
  saveDB();
}
function setStudyHoursForDate(dateStr, hrs) {
  if (!db.studyLogs || typeof db.studyLogs !== 'object') db.studyLogs = {};
  const val = Math.max(0, Math.min(24, Number(hrs) || 0));
  if (val <= 0) delete db.studyLogs[dateStr];
  else db.studyLogs[dateStr] = +val.toFixed(2);
  saveDB();
}

const SW_LS_KEY = 'neet_sw_start_v1';
const POMO_LS_KEY = 'neet_pomo_state_v1';
let studyRun = null, studyTick = null;

function syncTimerFabBadge() {
  const fab = document.getElementById('timerFabBtn');
  const badge = document.getElementById('timerFabLiveBadge');
  if (!fab || !badge) return;
  if (studyRun) {
    const sec = Math.max(0, Math.floor((Date.now() - studyRun) / 1000));
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    fab.classList.add('running');
    badge.textContent = `${m}:${s}`;
  } else if (pomoTick) {
    const m = String(Math.floor(pomoSec / 60)).padStart(2, '0');
    const s = String(pomoSec % 60).padStart(2, '0');
    fab.classList.add('running');
    badge.textContent = `${m}:${s}`;
  } else {
    fab.classList.remove('running');
  }
}

function updateStopwatchDisplay() {
  const el = document.getElementById('timerDisplay');
  if (!el) return;
  if (!studyRun) { el.textContent = '00:00:00'; return; }
  const sec = Math.max(0, Math.floor((Date.now() - studyRun) / 1000));
  el.textContent = new Date(sec * 1000).toISOString().slice(11, 19);
}

function ensureStopwatchInterval() {
  clearInterval(studyTick);
  updateStopwatchDisplay();
  syncTimerFabBadge();
  studyTick = setInterval(() => {
    updateStopwatchDisplay();
    syncTimerFabBadge();
  }, 1000);
}

function studyStart() {
  if (studyRun) return;
  studyRun = Date.now();
  try { localStorage.setItem(SW_LS_KEY, String(studyRun)); } catch (e) {}
  ensureStopwatchInterval();
  showToast('⏱ Stopwatch started');
}
function studyStop() {
  if (!studyRun) return;
  const hrs = Math.max(0.01, (Date.now() - studyRun) / 3600000);
  addStudyHours(today(), hrs);
  studyReset();
  renderStudyHours();
  renderStreakHeatmap();
  showToast(`✓ Saved ${hrs.toFixed(2)}h to today's study goal`);
}
function studyReset() {
  studyRun = null;
  try { localStorage.removeItem(SW_LS_KEY); } catch (e) {}
  clearInterval(studyTick);
  studyTick = null;
  updateStopwatchDisplay();
  syncTimerFabBadge();
}
function syncManualStudyCurrentBadge() {
  const d = document.getElementById('manualStudyDate')?.value || today();
  const cur = Number(db?.studyLogs?.[d]) || 0;
  const badge = document.getElementById('studyDateCurrentBadge');
  if (badge) badge.textContent = `${d}: ${cur.toFixed(2).replace(/\.?0+$/, '') || '0'}h`;
}
function parseStudyHoursInput(raw) {
  const cleaned = String(raw ?? '').trim().replace(',', '.');
  if (cleaned === '') return NaN;
  const num = Number(cleaned);
  return isFinite(num) ? num : NaN;
}
let manualStudyBaseHours = null;
let emStudyBaseHours = null;

function formatHoursClean(num) {
  if (!isFinite(num)) return '0';
  return String(+(Number(num).toFixed(2)));
}
function formatStudyHintText(baseHrs, mins, totalHrs) {
  const hrsText = formatHoursClean(totalHrs);
  if (mins > 0) {
    const minsText = formatHoursClean(mins);
    if (baseHrs > 0) return `✓ ${formatHoursClean(baseHrs)}h + ${minsText} min = ${hrsText}h`;
    const wholeH = Math.floor(mins / 60);
    const remM = +(mins - wholeH * 60).toFixed(2);
    const breakdown = wholeH > 0 && remM > 0 ? ` (${wholeH}h ${formatHoursClean(remM)}m)` : '';
    return `✓ ${minsText} min → ${hrsText}h${breakdown}`;
  }
  if (isFinite(totalHrs) && totalHrs > 0) return `= ${hrsText}h`;
  return 'Type minutes (e.g. 30) to auto-convert into hours (0.5h).';
}
function setStudyConvHint(elId, text, active) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = text;
  el.style.color = active ? 'var(--primary)' : 'var(--muted)';
  el.style.fontWeight = active ? '700' : '400';
}
function onManualStudyHoursInput() {
  const hEl = document.getElementById('manualStudyHours');
  const mEl = document.getElementById('manualStudyMinutes');
  const raw = hEl ? String(hEl.value ?? '').trim() : '';
  const h = parseStudyHoursInput(raw);
  manualStudyBaseHours = raw === '' ? null : (isFinite(h) && h >= 0 ? h : 0);
  if (mEl && mEl.value !== '') mEl.value = '';
  const active = isFinite(h) && h > 0;
  setStudyConvHint('manualStudyConvHint', formatStudyHintText(manualStudyBaseHours || 0, 0, active ? h : 0), active);
}
function onManualStudyMinutesInput() {
  const hEl = document.getElementById('manualStudyHours');
  const mEl = document.getElementById('manualStudyMinutes');
  if (!hEl || !mEl) return;
  const rawM = String(mEl.value ?? '').trim();
  if (rawM === '') {
    hEl.value = manualStudyBaseHours !== null ? formatHoursClean(manualStudyBaseHours) : '';
    const active = manualStudyBaseHours !== null && manualStudyBaseHours > 0;
    setStudyConvHint('manualStudyConvHint', formatStudyHintText(manualStudyBaseHours || 0, 0, active ? manualStudyBaseHours : 0), active);
    return;
  }
  const mins = parseStudyHoursInput(rawM);
  if (!isFinite(mins) || mins < 0) {
    setStudyConvHint('manualStudyConvHint', 'Enter valid minutes (e.g. 30 → 0.5h).', false);
    return;
  }
  if (manualStudyBaseHours === null) {
    const rawH = String(hEl.value ?? '').trim();
    const parsedH = parseStudyHoursInput(rawH);
    manualStudyBaseHours = rawH !== '' && isFinite(parsedH) && parsedH >= 0 ? parsedH : 0;
  }
  const base = isFinite(manualStudyBaseHours) && manualStudyBaseHours > 0 ? manualStudyBaseHours : 0;
  const total = +((base + mins / 60).toFixed(2));
  hEl.value = formatHoursClean(total);
  setStudyConvHint('manualStudyConvHint', formatStudyHintText(base, mins, total), mins > 0 || total > 0);
}
function resetManualStudyInputs() {
  const hEl = document.getElementById('manualStudyHours');
  const mEl = document.getElementById('manualStudyMinutes');
  if (hEl) hEl.value = '';
  if (mEl) mEl.value = '';
  manualStudyBaseHours = null;
  setStudyConvHint('manualStudyConvHint', 'Type minutes (e.g. 30) to auto-convert into hours (0.5h).', false);
}
function resolveManualStudyHours() {
  const hRaw = document.getElementById('manualStudyHours')?.value ?? '';
  const mRaw = String(document.getElementById('manualStudyMinutes')?.value ?? '').trim();
  const h = parseStudyHoursInput(hRaw);
  const mins = mRaw === '' ? 0 : parseStudyHoursInput(mRaw);
  if (mRaw !== '' && (!isFinite(mins) || mins < 0)) return { error: 'Enter valid minutes (0 or more).' };
  return { hours: h, mins: isFinite(mins) && mins > 0 ? mins : 0 };
}
function saveManualStudy() {
  const d = document.getElementById('manualStudyDate').value || today();
  const res = resolveManualStudyHours();
  if (res.error) return showToast(res.error, true);
  const h = res.hours;
  if (!isFinite(h) || h <= 0) return showToast('Enter valid study hours or minutes.', true);
  addStudyHours(d, h);
  resetManualStudyInputs();
  renderStudyHours(true);
  renderStreakHeatmap();
  const hText = formatHoursClean(h);
  const mNote = res.mins > 0 ? ` (${formatHoursClean(res.mins)} min)` : '';
  showToast(`✓ Added ${hText}h${mNote} study session for ${d}`);
}
function setExactStudyHours() {
  const d = document.getElementById('manualStudyDate').value || today();
  const res = resolveManualStudyHours();
  if (res.error) return showToast(res.error, true);
  const h = res.hours;
  if (!isFinite(h) || h < 0 || h > 24) return showToast('Enter exact hours between 0 and 24.', true);
  setStudyHoursForDate(d, h);
  resetManualStudyInputs();
  renderStudyHours(true);
  renderStreakHeatmap();
  showToast(h > 0 ? `✓ Set ${d} study hours to ${formatHoursClean(h)}h` : `✓ Cleared study hours for ${d}`);
}
function clearStudyDay() {
  const d = document.getElementById('manualStudyDate').value || today();
  setStudyHoursForDate(d, 0);
  resetManualStudyInputs();
  renderStudyHours(true);
  renderStreakHeatmap();
  showToast(`↺ Cleared study hours for ${d}`);
}
function drawStudyHoursChart() {
  const arr = studyStore();
  const z = chartCanvas('studyHoursChart');
  if (z) {
    const { x, w, h } = z;
    const labels = [], vals = [];
    for (let i = 6; i >= 0; i--) {
      const ds = plus(today(), -i);
      labels.push(ds.slice(5));
      vals.push(arr.filter(a => a.date === ds).reduce((s, a) => s + (+a.hours || 0), 0));
    }
    const max = Math.max(4, ...vals);
    x.clearRect(0, 0, w, h);
    const bw = (w - 60) / 7;
    vals.forEach((v, i) => {
      const bx = 35 + i * bw + 8, bh = ((h - 48) * v) / max, by = h - 26 - bh;
      x.fillStyle = cssv('--primary');
      x.beginPath(); x.roundRect(bx, by, Math.max(16, bw - 18), Math.max(3, bh), 6); x.fill();
      x.fillStyle = cssv('--muted'); x.font = '11px system-ui'; x.textAlign = 'center';
      x.fillText(labels[i], bx + (bw - 18) / 2, h - 8);
    });
    const sumEl = document.getElementById('studyHoursSummary');
    if (sumEl) sumEl.textContent = 'Last 7 days total: ' + vals.reduce((a, b) => a + b, 0).toFixed(1) + ' hours';
  }
}
function commitRecentStudyHour(dateStr, rawVal, forceRender = true) {
  const num = parseStudyHoursInput(rawVal);
  if (!isFinite(num) || num < 0 || num > 24) {
    showToast('Enter hours between 0 and 24.', true);
    return;
  }
  setStudyHoursForDate(dateStr, num);
  drawStudyHoursChart();
  syncManualStudyCurrentBadge();
  renderStreakHeatmap();
  if (forceRender) renderRecentStudyLogsList(true);
  showToast(num > 0 ? `✓ Updated ${dateStr} to ${num}h` : `↺ Cleared ${dateStr}`);
}
function onEmStudyHoursInput() {
  const hEl = document.getElementById('emStudyHours');
  const mEl = document.getElementById('emStudyMinutes');
  const raw = hEl ? String(hEl.value ?? '').trim() : '';
  const h = parseStudyHoursInput(raw);
  emStudyBaseHours = raw === '' ? null : (isFinite(h) && h >= 0 ? h : 0);
  if (mEl && mEl.value !== '') mEl.value = '';
  const active = isFinite(h) && h > 0;
  setStudyConvHint('emStudyConvHint', formatStudyHintText(emStudyBaseHours || 0, 0, active ? h : 0), active);
}
function onEmStudyMinutesInput() {
  const hEl = document.getElementById('emStudyHours');
  const mEl = document.getElementById('emStudyMinutes');
  if (!hEl || !mEl) return;
  const rawM = String(mEl.value ?? '').trim();
  if (rawM === '') {
    hEl.value = emStudyBaseHours !== null ? formatHoursClean(emStudyBaseHours) : '';
    const active = emStudyBaseHours !== null && emStudyBaseHours > 0;
    setStudyConvHint('emStudyConvHint', formatStudyHintText(emStudyBaseHours || 0, 0, active ? emStudyBaseHours : 0), active);
    return;
  }
  const mins = parseStudyHoursInput(rawM);
  if (!isFinite(mins) || mins < 0) {
    setStudyConvHint('emStudyConvHint', 'Enter valid minutes (e.g. 30 → 0.5h).', false);
    return;
  }
  if (emStudyBaseHours === null) {
    const rawH = String(hEl.value ?? '').trim();
    const parsedH = parseStudyHoursInput(rawH);
    emStudyBaseHours = rawH !== '' && isFinite(parsedH) && parsedH >= 0 ? parsedH : 0;
  }
  const base = isFinite(emStudyBaseHours) && emStudyBaseHours > 0 ? emStudyBaseHours : 0;
  const total = +((base + mins / 60).toFixed(2));
  hEl.value = formatHoursClean(total);
  setStudyConvHint('emStudyConvHint', formatStudyHintText(base, mins, total), mins > 0 || total > 0);
}
function stepStudyModalHours(delta) {
  const inp = document.getElementById('emStudyHours');
  const mEl = document.getElementById('emStudyMinutes');
  if (!inp) return;
  const cur = parseStudyHoursInput(inp.value);
  const next = Math.max(0, Math.min(24, +(((isFinite(cur) ? cur : 0) + delta).toFixed(2))));
  inp.value = formatHoursClean(next);
  if (mEl) mEl.value = '';
  emStudyBaseHours = next;
  setStudyConvHint('emStudyConvHint', formatStudyHintText(next, 0, next), next > 0);
}
function openEditStudyLogModal(dateStr) {
  const d = dateStr || today();
  const cur = Number(db?.studyLogs?.[d]) || 0;
  emStudyBaseHours = cur;
  openModal(`
    <h2>✎ Edit Study Time (${esc(d)})</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="field" style="min-width:0">
        <label for="emStudyHours">Hours (0–24)</label>
        <input id="emStudyHours" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" value="${formatHoursClean(cur)}"
          style="width:100%;height:44px;font-size:18px;font-weight:800"
          oninput="onEmStudyHoursInput()"
          onkeydown="if(event.key==='Enter'){event.preventDefault();saveEditStudyLogModal('${esc(d)}')}">
      </div>
      <div class="field" style="min-width:0">
        <label for="emStudyMinutes">Minutes <span style="opacity:.78;font-weight:600">(auto → h)</span></label>
        <input id="emStudyMinutes" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" placeholder="e.g. 30"
          style="width:100%;height:44px;font-size:18px;font-weight:800"
          oninput="onEmStudyMinutesInput()"
          onkeydown="if(event.key==='Enter'){event.preventDefault();saveEditStudyLogModal('${esc(d)}')}">
      </div>
    </div>
    <div id="emStudyConvHint" class="small" style="margin-top:6px;color:var(--muted)">Type minutes (e.g. 30) to auto-convert into hours (0.5h).</div>
    <div class="row" style="margin-top:10px;gap:6px">
      <button type="button" class="sm" onclick="stepStudyModalHours(-1)">−1h</button>
      <button type="button" class="sm" onclick="stepStudyModalHours(-0.5)">−0.5h</button>
      <button type="button" class="sm" onclick="stepStudyModalHours(0.5)">＋0.5h</button>
      <button type="button" class="sm" onclick="stepStudyModalHours(1)">＋1h</button>
    </div>
    <div class="row" style="margin-top:16px;justify-content:space-between">
      <button type="button" class="danger sm" onclick="setStudyHoursForDate('${esc(d)}',0);closeEditModal();renderStudyHours(true);renderStreakHeatmap();showToast('↺ Cleared ${esc(d)}')">Clear Day</button>
      <div class="row" style="gap:6px">
        <button type="button" onclick="closeEditModal()">Cancel</button>
        <button type="button" class="primary" onclick="saveEditStudyLogModal('${esc(d)}')">Save</button>
      </div>
    </div>
  `);
  setTimeout(() => {
    const inp = document.getElementById('emStudyHours');
    if (inp) { inp.focus(); inp.select(); }
  }, 80);
}
function saveEditStudyLogModal(dateStr) {
  const mRaw = String(document.getElementById('emStudyMinutes')?.value ?? '').trim();
  if (mRaw !== '') {
    const mins = parseStudyHoursInput(mRaw);
    if (!isFinite(mins) || mins < 0) return showToast('Enter valid minutes (0 or more).', true);
  }
  const raw = document.getElementById('emStudyHours')?.value;
  const num = parseStudyHoursInput(raw);
  if (!isFinite(num) || num < 0 || num > 24) return showToast('Enter hours between 0 and 24.', true);
  setStudyHoursForDate(dateStr, num);
  emStudyBaseHours = null;
  closeEditModal();
  renderStudyHours(true);
  renderStreakHeatmap();
  showToast(num > 0 ? `✓ Updated ${dateStr} to ${formatHoursClean(num)}h` : `↺ Cleared ${dateStr}`);
}
function renderRecentStudyLogsList(force = false) {
  const listEl = document.getElementById('recentStudyLogsList');
  if (!listEl) return;
  if (!force && document.activeElement && listEl.contains(document.activeElement)) return;
  const arr = studyStore();
  const recent = [...arr].filter(r => r.hours > 0).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  listEl.innerHTML = recent.length ? `<div style="border-top:1px solid var(--line);padding-top:8px">
    <div class="small" style="font-weight:800;margin-bottom:4px">✎ Recent Study Logs (Tap to Edit or Clear)</div>
    ${recent.map(r => `
      <div class="day-task between" style="padding:6px 0">
        <span><b>${esc(r.date)}</b> ${r.date === today() ? '<span class="tag blue" style="font-size:10px;padding:1px 6px">Today</span>' : ''}</span>
        <div class="row" style="gap:6px;flex-wrap:nowrap">
          <input type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" value="${r.hours}" data-study-date="${esc(r.date)}"
            aria-label="Edit hours for ${esc(r.date)}"
            style="width:74px;height:36px;padding:4px 8px;font-size:16px;text-align:center;touch-action:manipulation;-webkit-user-select:text;user-select:text"
            onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();commitRecentStudyHour('${esc(r.date)}',this.value,true)}"
            onchange="commitRecentStudyHour('${esc(r.date)}',this.value,false)">
          <span class="small">h</span>
          <button type="button" class="sm" onclick="openEditStudyLogModal('${esc(r.date)}')" title="Open edit dialog">✎</button>
          <button type="button" class="sm danger" onclick="setStudyHoursForDate('${esc(r.date)}',0);renderStudyHours(true);renderStreakHeatmap();showToast('↺ Cleared ${esc(r.date)}')" title="Clear day">✕</button>
        </div>
      </div>
    `).join('')}
  </div>` : '<div class="small" style="margin-top:6px">No study hours logged yet.</div>';
}
function renderStudyHours(forceList = false) {
  syncManualStudyCurrentBadge();
  drawStudyHoursChart();
  renderRecentStudyLogsList(forceList);
}

let pomoSec = 25 * 60, pomoMax = 25 * 60, pomoTick = null, pomoEndTs = null;
function savePomoState(running) {
  try {
    localStorage.setItem(POMO_LS_KEY, JSON.stringify({
      running: !!running,
      pomoSec,
      pomoMax,
      pomoEndTs: running ? pomoEndTs : null
    }));
  } catch (e) {}
}
function clearPomoState() {
  try { localStorage.removeItem(POMO_LS_KEY); } catch (e) {}
}
function finishPomoSession() {
  clearInterval(pomoTick);
  pomoTick = null;
  pomoEndTs = null;
  pomoSec = pomoMax;
  clearPomoState();
  addStudyHours(today(), +(pomoMax / 3600).toFixed(2));
  const btn = document.getElementById('pomoBtn');
  if (btn) btn.textContent = '▶ Start Session';
  updatePomoDisplay();
  syncTimerFabBadge();
  renderStudyHours();
  renderStreakHeatmap();
  renderHomeDashboard();
  showToast('🎉 Pomodoro session complete! Hours added to daily goal.');
}
function startPomoInterval() {
  clearInterval(pomoTick);
  pomoTick = setInterval(() => {
    if (pomoEndTs) {
      pomoSec = Math.max(0, Math.ceil((pomoEndTs - Date.now()) / 1000));
    } else if (pomoSec > 0) {
      pomoSec--;
    }
    if (pomoSec > 0) {
      updatePomoDisplay();
      syncTimerFabBadge();
    } else {
      finishPomoSession();
    }
  }, 1000);
}
function setPomodoroPreset(mins) {
  clearInterval(pomoTick); pomoTick = null; pomoEndTs = null;
  pomoMax = mins * 60; pomoSec = pomoMax;
  clearPomoState();
  document.querySelectorAll('[data-pomo-mins]').forEach(btn => {
    btn.classList.toggle('primary', Number(btn.dataset.pomoMins) === mins);
  });
  updatePomoDisplay();
  syncTimerFabBadge();
  const btn = document.getElementById('pomoBtn');
  if (btn) btn.textContent = '▶ Start Session';
}
function updatePomoDisplay() {
  const m = String(Math.floor(pomoSec / 60)).padStart(2, '0');
  const s = String(pomoSec % 60).padStart(2, '0');
  const el = document.getElementById('pomoClock');
  if (el) el.textContent = `${m}:${s}`;
}
function togglePomo() {
  const btn = document.getElementById('pomoBtn');
  if (pomoTick) {
    if (pomoEndTs) pomoSec = Math.max(0, Math.ceil((pomoEndTs - Date.now()) / 1000));
    clearInterval(pomoTick); pomoTick = null; pomoEndTs = null;
    savePomoState(false);
    if (btn) btn.textContent = '▶ Resume Session';
    updatePomoDisplay();
    syncTimerFabBadge();
  } else {
    pomoEndTs = Date.now() + pomoSec * 1000;
    savePomoState(true);
    if (btn) btn.textContent = '⏸ Pause';
    startPomoInterval();
    syncTimerFabBadge();
  }
}
function resetPomo() { setPomodoroPreset(Math.round(pomoMax / 60)); }

function restorePersistedTimers() {
  try {
    const swRaw = localStorage.getItem(SW_LS_KEY);
    const swTs = Number(swRaw);
    if (swRaw && isFinite(swTs) && swTs > 0 && swTs <= Date.now()) {
      studyRun = swTs;
      ensureStopwatchInterval();
    }
  } catch (e) {}
  try {
    const raw = localStorage.getItem(POMO_LS_KEY);
    if (!raw) return;
    const st = JSON.parse(raw);
    if (!st || typeof st !== 'object') return;
    pomoMax = Math.max(60, Number(st.pomoMax) || 1500);
    const mins = Math.round(pomoMax / 60);
    document.querySelectorAll('[data-pomo-mins]').forEach(btn => {
      btn.classList.toggle('primary', Number(btn.dataset.pomoMins) === mins);
    });
    const btn = document.getElementById('pomoBtn');
    if (st.running && st.pomoEndTs) {
      const rem = Math.ceil((Number(st.pomoEndTs) - Date.now()) / 1000);
      if (rem > 0) {
        pomoSec = rem;
        pomoEndTs = Number(st.pomoEndTs);
        if (btn) btn.textContent = '⏸ Pause';
        updatePomoDisplay();
        startPomoInterval();
        syncTimerFabBadge();
      } else {
        finishPomoSession();
      }
    } else if (Number(st.pomoSec) > 0 && Number(st.pomoSec) < pomoMax) {
      pomoSec = Number(st.pomoSec);
      if (btn) btn.textContent = '▶ Resume Session';
      updatePomoDisplay();
    }
  } catch (e) {}
}

let audioCtx = null, activeSoundNode = null, activeSoundExtra = null, activeGainNode = null, activeSoundType = null;
function stopAmbientSound() {
  if (activeSoundNode) {
    try { activeSoundNode.stop(); activeSoundNode.disconnect(); } catch (e) {}
    activeSoundNode = null;
  }
  if (activeSoundExtra) {
    try { activeSoundExtra.stop(); activeSoundExtra.disconnect(); } catch (e) {}
    activeSoundExtra = null;
  }
  activeSoundType = null;
  ['brown', 'rain', 'gamma', 'drone'].forEach(k => document.getElementById('snd-' + k)?.classList.remove('primary'));
}
function toggleAmbientSound(type) {
  if (activeSoundType === type) { stopAmbientSound(); return; }
  stopAmbientSound();
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  activeGainNode = audioCtx.createGain();
  activeGainNode.gain.value = +document.getElementById('ambientVol').value || 0.15;
  activeGainNode.connect(audioCtx.destination);

  if (type === 'drone') {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 432;
    osc.connect(activeGainNode);
    osc.start();
    activeSoundNode = osc;
  } else if (type === 'gamma') {
    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    o1.frequency.value = 200;
    o2.frequency.value = 240;
    o1.connect(activeGainNode);
    o2.connect(activeGainNode);
    o1.start();
    o2.start();
    activeSoundNode = o1;
    activeSoundExtra = o2;
  } else {
    const bufSize = audioCtx.sampleRate * 3;
    const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      } else {
        data[i] = (lastOut * 0.82) + (white * 0.18);
        lastOut = data[i];
      }
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    noise.connect(activeGainNode);
    noise.start();
    activeSoundNode = noise;
  }
  activeSoundType = type;
  document.getElementById('snd-' + type)?.classList.add('primary');
}
function updateAmbientVolume(v) {
  if (activeGainNode) activeGainNode.gain.value = +v;
}

function getStreakMinHours() {
  const v = Number(db?.streakMinHours);
  return (isFinite(v) && v >= 0) ? v : 1;
}
function setStreakMinHours(rawVal) {
  const v = Math.max(0.5, Math.min(16, Number(String(rawVal || '1').replace(',', '.')) || 1));
  db.streakMinHours = v;
  saveDB();
  renderStreakHeatmap();
  renderHomeDashboard();
  showToast(`🔥 Streak threshold set to ${v}h/day`);
}
function computeStudyStreak(minHours = getStreakMinHours()) {
  const logs = (db && db.studyLogs) ? db.studyLogs : {};
  const ds = today();
  const qualifies = d => (Number(logs[d]) || 0) >= minHours;

  let current = 0;
  let cursor = qualifies(ds) ? ds : plus(ds, -1);
  while (qualifies(cursor) && current < 730) {
    current++;
    cursor = plus(cursor, -1);
  }

  let best = 0, run = 0;
  for (let i = 180; i >= 0; i--) {
    const d = plus(ds, -i);
    if (qualifies(d)) { run++; if (run > best) best = run; }
    else run = 0;
  }
  return { current, best, minHours };
}

let heatmapDays = 28;
function toggleHeatmapRange() {
  heatmapDays = heatmapDays === 28 ? 84 : 28;
  const h = document.getElementById('heatmapHeading');
  const b = document.getElementById('heatmapRangeBtn');
  if (h) h.textContent = `${heatmapDays}-Day Study Consistency Streak Heatmap`;
  if (b) b.textContent = heatmapDays === 28 ? 'Show 84-Day Streak' : 'Show 28-Day Streak';
  renderStreakHeatmap();
}

function renderStreakHeatmap() {
  const hm = document.getElementById('streakHeatmap');
  if (!hm) return;
  const sessions = studyStore();
  const minHrs = getStreakMinHours();
  const sel = document.getElementById('streakMinHoursSel');
  if (sel && sel.value !== String(minHrs)) sel.value = String(minHrs);
  let activeDays = 0;
  let cells = '';
  for (let i = heatmapDays - 1; i >= 0; i--) {
    const ds = plus(today(), -i);
    const hrs = sessions.filter(s => s.date === ds).reduce((a, b) => a + (+b.hours || 0), 0);
    const prac = db.practice.filter(p => p.date === ds).length;
    const score = hrs + prac * 1.5;
    if (hrs >= minHrs) activeDays++;
    const lv = score === 0 ? 0 : score < 2 ? 1 : score < 4 ? 2 : score < 6 ? 3 : 4;
    cells += `<div class="hm-cell" data-lv="${lv}" title="${ds}: ${hrs.toFixed(1)}h study, ${prac} practice logs${hrs >= minHrs ? ' ✓ streak' : ''}"></div>`;
  }
  hm.innerHTML = cells;
  const streak = computeStudyStreak(minHrs);
  const box = document.getElementById('streakStatsBox');
  if (box) {
    box.innerHTML = `🔥 Streak: <b>${streak.current}d</b> (Best: <b>${streak.best}d</b>) · Days ≥ ${minHrs}h: <b>${activeDays} / ${heatmapDays}</b>`;
  }
}

