// ── WINTER BACKLOG CHECKLIST (Dec 24 – Jan 4) ──
// Tracks Rotation (Lec 4–16 · 13 left @ 1h45m), Chemical Bonding (Lec 1–22 @ 1h15m/1h30m),
// daily PW Arjuna live/revision slots, and parked Units (3) + Mech. Solids (2).
// Syncs automatically with db.winterChecklist (localStorage + Firebase RTDB).

const WC_DAYS = [
  {
    id: '2026-12-24',
    phase: 'warmup',
    label: 'Thu, 24 Dec',
    tag: 'Warm-Up · School Day',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 4/16 (Lec 1–3 done)',
    tasks: [
      { id: 'rot-4', cat: 'rotation', title: 'Rotation — Lec 4', detail: 'Include in-class numericals (Lec 1–3 done)', fixedMins: 105 },
      { id: 'live-24', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Both slots — zero new backlog', fixedMins: 0 },
      { id: 'rev-24', cat: 'live', title: 'Night Wrap: Same-day live notes', detail: 'Quick 30–60 min skim', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-25',
    phase: 'warmup',
    label: 'Fri, 25 Dec',
    tag: 'Christmas · Head Start',
    liveInfo: 'Check PW holiday notice',
    milestone: 'Rot Lec 5/16 · Bond 1/22',
    tasks: [
      { id: 'rot-5', cat: 'rotation', title: 'Rotation — Lec 5', detail: 'Include in-class numericals', fixedMins: 105 },
      { id: 'bond-1', cat: 'bonding', title: 'Chemical Bonding — Lec 1', detail: 'Use PW annotated slide PDF', varBond: true },
      { id: 'live-25', cat: 'live', title: 'PW Live / Revision (if class is on)', detail: 'Skip check if PW cancels Christmas slot', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-26',
    phase: 'warmup',
    label: 'Sat, 26 Dec',
    tag: 'Warm-Up · School Day',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 6/16 before holiday',
    tasks: [
      { id: 'rot-6', cat: 'rotation', title: 'Rotation — Lec 6', detail: 'Include in-class numericals', fixedMins: 105 },
      { id: 'live-26', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Both slots — stay caught up', fixedMins: 0 },
      { id: 'rev-26', cat: 'live', title: 'Night Wrap: Same-day live notes', detail: 'Prep desk for Sun 7 AM start', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-27',
    phase: 'holiday',
    label: 'Sun, 27 Dec',
    tag: 'Holiday Day 1 · No Live PW',
    liveInfo: 'No live class — full backlog day',
    milestone: 'Rot Lec 9/16 · Bond 3/22',
    tasks: [
      { id: 'rot-7', cat: 'rotation', title: 'Rotation — Lec 7', detail: 'Morning block', fixedMins: 105 },
      { id: 'rot-8', cat: 'rotation', title: 'Rotation — Lec 8', detail: 'Morning block', fixedMins: 105 },
      { id: 'rot-9', cat: 'rotation', title: 'Rotation — Lec 9', detail: 'Early afternoon', fixedMins: 105 },
      { id: 'bond-2', cat: 'bonding', title: 'Chemical Bonding — Lec 2', detail: 'Afternoon block', varBond: true },
      { id: 'bond-3', cat: 'bonding', title: 'Chemical Bonding — Lec 3', detail: 'Early evening', varBond: true }
    ]
  },
  {
    id: '2026-12-28',
    phase: 'holiday',
    label: 'Mon, 28 Dec',
    tag: 'Holiday Day 2',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 11/16 · Bond 5/22',
    tasks: [
      { id: 'rot-10', cat: 'rotation', title: 'Rotation — Lec 10', detail: '7:00–8:45 AM', fixedMins: 105 },
      { id: 'rot-11', cat: 'rotation', title: 'Rotation — Lec 11', detail: '9:05–10:50 AM', fixedMins: 105 },
      { id: 'bond-4', cat: 'bonding', title: 'Chemical Bonding — Lec 4', detail: '11:15 AM–12:45 PM', varBond: true },
      { id: 'bond-5', cat: 'bonding', title: 'Chemical Bonding — Lec 5', detail: '1:45–3:15 PM', varBond: true },
      { id: 'live-28', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-28', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-29',
    phase: 'holiday',
    label: 'Tue, 29 Dec',
    tag: 'Holiday Day 3',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 13/16 · Bond 7/22',
    tasks: [
      { id: 'rot-12', cat: 'rotation', title: 'Rotation — Lec 12', detail: '7:00–8:45 AM', fixedMins: 105 },
      { id: 'rot-13', cat: 'rotation', title: 'Rotation — Lec 13', detail: '9:05–10:50 AM', fixedMins: 105 },
      { id: 'bond-6', cat: 'bonding', title: 'Chemical Bonding — Lec 6', detail: '11:15 AM–12:45 PM', varBond: true },
      { id: 'bond-7', cat: 'bonding', title: 'Chemical Bonding — Lec 7', detail: '1:45–3:15 PM', varBond: true },
      { id: 'live-29', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-29', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-30',
    phase: 'holiday',
    label: 'Wed, 30 Dec',
    tag: 'Holiday Day 4',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 15/16 · Bond 9/22',
    tasks: [
      { id: 'rot-14', cat: 'rotation', title: 'Rotation — Lec 14', detail: '7:00–8:45 AM', fixedMins: 105 },
      { id: 'rot-15', cat: 'rotation', title: 'Rotation — Lec 15', detail: '9:05–10:50 AM', fixedMins: 105 },
      { id: 'bond-8', cat: 'bonding', title: 'Chemical Bonding — Lec 8', detail: '11:15 AM–12:45 PM', varBond: true },
      { id: 'bond-9', cat: 'bonding', title: 'Chemical Bonding — Lec 9', detail: '1:45–3:15 PM', varBond: true },
      { id: 'live-30', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-30', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-31',
    phase: 'holiday',
    label: 'Thu, 31 Dec',
    tag: 'Holiday Day 5 · Rotation Finish',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'ROTATION DONE (Lec 16/16) · Bond 12/22',
    tasks: [
      { id: 'rot-16', cat: 'rotation', title: 'Rotation — Lec 16 (Final!)', detail: '7:00–8:45 AM · Chapter complete!', fixedMins: 105 },
      { id: 'bond-10', cat: 'bonding', title: 'Chemical Bonding — Lec 10', detail: '9:05–10:35 AM', varBond: true },
      { id: 'bond-11', cat: 'bonding', title: 'Chemical Bonding — Lec 11', detail: '11:00 AM–12:30 PM', varBond: true },
      { id: 'bond-12', cat: 'bonding', title: 'Chemical Bonding — Lec 12', detail: '1:45–3:15 PM', varBond: true },
      { id: 'live-31', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-31', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2027-01-01',
    phase: 'holiday',
    label: 'Fri, 1 Jan',
    tag: 'Holiday Day 6 · New Year',
    liveInfo: 'Check PW New Year schedule',
    milestone: 'Bond 16/22 (bonus slot if PW off)',
    tasks: [
      { id: 'bond-13', cat: 'bonding', title: 'Chemical Bonding — Lec 13', detail: 'Morning slot 1', varBond: true },
      { id: 'bond-14', cat: 'bonding', title: 'Chemical Bonding — Lec 14', detail: 'Morning slot 2', varBond: true },
      { id: 'bond-15', cat: 'bonding', title: 'Chemical Bonding — Lec 15', detail: 'Midday slot 1', varBond: true },
      { id: 'bond-16', cat: 'bonding', title: 'Chemical Bonding — Lec 16', detail: 'Afternoon slot 2', varBond: true },
      { id: 'live-01', cat: 'live', title: 'PW Live Arjuna (or +1–2 Bond buffer)', detail: 'If PW is off, shift Jan 2 lectures up', fixedMins: 0 },
      { id: 'rev-01', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2027-01-02',
    phase: 'holiday',
    label: 'Sat, 2 Jan',
    tag: 'Holiday Day 7',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Bond 20/22',
    tasks: [
      { id: 'bond-17', cat: 'bonding', title: 'Chemical Bonding — Lec 17', detail: 'Morning slot 1', varBond: true },
      { id: 'bond-18', cat: 'bonding', title: 'Chemical Bonding — Lec 18', detail: 'Morning slot 2', varBond: true },
      { id: 'bond-19', cat: 'bonding', title: 'Chemical Bonding — Lec 19', detail: 'Midday slot 1', varBond: true },
      { id: 'bond-20', cat: 'bonding', title: 'Chemical Bonding — Lec 20', detail: 'Afternoon slot 2', varBond: true },
      { id: 'live-02', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-02', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2027-01-03',
    phase: 'holiday',
    label: 'Sun, 3 Jan',
    tag: 'Holiday Day 8 · Bonding Finish',
    liveInfo: 'No live class — morning finish!',
    milestone: 'BONDING DONE (22/22) · Open PM',
    tasks: [
      { id: 'bond-21', cat: 'bonding', title: 'Chemical Bonding — Lec 21', detail: '7:30–9:00 AM', varBond: true },
      { id: 'bond-22', cat: 'bonding', title: 'Chemical Bonding — Lec 22 (Final!)', detail: '9:15–10:45 AM · Chapter complete!', varBond: true }
    ]
  },
  {
    id: '2027-01-03-pm',
    phase: 'after',
    label: 'Sun, 3 Jan (Afternoon)',
    tag: 'Parked Follow-Up · Bonus',
    liveInfo: 'Use as catch-up buffer if needed',
    milestone: 'Units & Measurement DONE (3/3)',
    tasks: [
      { id: 'unit-1', cat: 'parked', title: 'Units & Measurement — Lec 1 (Pending)', detail: 'Errors / significant figures / instruments', fixedMins: 75 },
      { id: 'unit-2', cat: 'parked', title: 'Units & Measurement — Lec 2 (Pending)', detail: 'Vernier calipers / screw gauge', fixedMins: 75 },
      { id: 'unit-3', cat: 'parked', title: 'Units & Measurement — Lec 3 (Final!)', detail: 'Finish chapter + quick PYQs', fixedMins: 75 }
    ]
  },
  {
    id: '2027-01-04',
    phase: 'after',
    label: 'Mon, 4 Jan',
    tag: 'Parked Follow-Up · 40/84 Done!',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Mech. Properties of Solids DONE (2/2)',
    tasks: [
      { id: 'mech-1', cat: 'parked', title: 'Mech. Properties of Solids — Lec 1', detail: 'Quick elasticity & stress-strain win', fixedMins: 75 },
      { id: 'mech-2', cat: 'parked', title: 'Mech. Properties of Solids — Lec 2 (Final!)', detail: '4 complete backlog chapters wiped!', fixedMins: 75 }
    ]
  }
];

const WC_CAT_LABELS = {
  rotation: 'Rotation',
  bonding: 'Bonding',
  live: 'Live/Rev',
  parked: 'Parked'
};

let wcPhaseFilter = 'all';
let wcCatFilter = 'all';
let wcHideDone = false;
let wcActiveSubtab = 'winter';
let wcResetArmed = false;
let wcResetTimer = null;

function ensureWinterState() {
  if (!db.winterChecklist || typeof db.winterChecklist !== 'object') {
    db.winterChecklist = { checked: {}, notes: {}, bondMins: 90 };
  }
  if (!db.winterChecklist.checked || typeof db.winterChecklist.checked !== 'object') {
    db.winterChecklist.checked = {};
  }
  if (!db.winterChecklist.notes || typeof db.winterChecklist.notes !== 'object') {
    db.winterChecklist.notes = {};
  }
  if (db.winterChecklist.bondMins !== 75 && db.winterChecklist.bondMins !== 90) {
    db.winterChecklist.bondMins = 90;
  }
  return db.winterChecklist;
}

function wcFmtMins(m) {
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem}m`;
  if (rem === 0) return `${h}h`;
  return `${h}h ${String(rem).padStart(2, '0')}m`;
}

function wcTaskMins(task, bondMins) {
  return task.varBond ? bondMins : (task.fixedMins || 0);
}

function wcComputeStats() {
  const wc = ensureWinterState();
  let rotDone = 0, rotTotal = 0, rotRemMins = 0;
  let bondDone = 0, bondTotal = 0, bondRemMins = 0;
  let liveDone = 0, liveTotal = 0;
  let parkDone = 0, parkTotal = 0;
  let unitDone = 0, mechDone = 0;

  WC_DAYS.forEach(d => d.tasks.forEach(t => {
    const done = !!wc.checked[t.id];
    const m = wcTaskMins(t, wc.bondMins);
    if (t.cat === 'rotation') {
      rotTotal++; if (done) rotDone++; else rotRemMins += m;
    } else if (t.cat === 'bonding') {
      bondTotal++; if (done) bondDone++; else bondRemMins += m;
    } else if (t.cat === 'live') {
      liveTotal++; if (done) liveDone++;
    } else if (t.cat === 'parked') {
      parkTotal++;
      if (done) {
        parkDone++;
        if (t.id.startsWith('unit-')) unitDone++;
        if (t.id.startsWith('mech-')) mechDone++;
      }
    }
  }));

  const coreDone = rotDone + bondDone;
  const coreTotal = rotTotal + bondTotal;
  const coreRemMins = rotRemMins + bondRemMins;
  const corePct = coreTotal ? Math.round((coreDone / coreTotal) * 100) : 0;

  const ds = today();
  const todayDay = WC_DAYS.find(d => d.id === ds) || WC_DAYS[0];
  const todayPending = todayDay ? todayDay.tasks.filter(t => !wc.checked[t.id] && (t.cat === 'rotation' || t.cat === 'bonding')).slice(0, 2) : [];

  return {
    rotDone, rotTotal, rotRemMins,
    bondDone, bondTotal, bondRemMins,
    liveDone, liveTotal,
    parkDone, parkTotal,
    unitDone, mechDone,
    coreDone, coreTotal, coreRemMins, corePct,
    todayDay, todayPending
  };
}

function openWinterChecklist() {
  wcActiveSubtab = 'winter';
  showTab('backlog');
  showBacklogSubtab('winter');
}

function showBacklogSubtab(which) {
  wcActiveSubtab = which === 'manager' ? 'manager' : 'winter';
  const winterPane = document.getElementById('backlogWinterPane');
  const managerPane = document.getElementById('backlogManagerPane');
  const winterBtn = document.getElementById('bklSubWinter');
  const managerBtn = document.getElementById('bklSubManager');
  if (winterPane) winterPane.style.display = wcActiveSubtab === 'winter' ? '' : 'none';
  if (managerPane) managerPane.style.display = wcActiveSubtab === 'manager' ? '' : 'none';
  if (winterBtn) winterBtn.classList.toggle('active', wcActiveSubtab === 'winter');
  if (managerBtn) managerBtn.classList.toggle('active', wcActiveSubtab === 'manager');
  if (wcActiveSubtab === 'winter') renderWinterChecklist();
  else renderBacklogs();
}

function renderWinterHomeBanner() {
  const el = document.getElementById('homeWinterBanner');
  if (!el) return;
  const st = wcComputeStats();
  const nextLabel = st.coreDone >= st.coreTotal
    ? 'All 35 core lectures cleared!'
    : st.todayPending.length
      ? `Next: ${st.todayPending.map(t => t.title.replace('Chemical Bonding', 'Bond').replace('Rotation — ', 'Rot ')).join(' + ')}`
      : `Rot ${st.rotDone}/${st.rotTotal} · Bond ${st.bondDone}/${st.bondTotal}`;

  el.innerHTML = `
    <span class="wc-home-icon" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <line x1="12" y1="2" x2="12" y2="22"/>
        <line x1="2" y1="12" x2="22" y2="12"/>
        <path d="M5 5l14 14M19 5L5 19"/>
        <path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>
        <path d="M4.5 9.5L7 12l-2.5 2.5M19.5 9.5L17 12l2.5 2.5"/>
      </svg>
    </span>
    <span class="wc-home-copy">
      <span class="wc-home-title-row">
        <b>Winter Checklist</b>
        <span class="wc-home-pill">Dec 24 – Jan 3</span>
      </span>
      <span class="wc-home-sub">${esc(nextLabel)}</span>
      <span class="wc-home-track"><i style="width:${st.corePct}%"></i></span>
    </span>
    <span class="wc-home-right">
      <strong class="mono">${st.coreDone}/${st.coreTotal}</strong>
      <small>${st.coreRemMins === 0 ? 'Done ✓' : wcFmtMins(st.coreRemMins)} · Backlog ↗</small>
    </span>
  `;
}

function wcToggleTask(id, checked) {
  const wc = ensureWinterState();
  if (checked) wc.checked[id] = true;
  else delete wc.checked[id];
  saveDB();
}

function wcToggleDay(dayId) {
  const day = WC_DAYS.find(d => d.id === dayId);
  if (!day) return;
  const wc = ensureWinterState();
  const allDone = day.tasks.every(t => wc.checked[t.id]);
  day.tasks.forEach(t => {
    if (allDone) delete wc.checked[t.id];
    else wc.checked[t.id] = true;
  });
  saveDB();
}

function wcSetBondPace(mins) {
  const wc = ensureWinterState();
  wc.bondMins = mins === 75 ? 75 : 90;
  saveDB();
  showToast(`Bonding pace set to ${wc.bondMins === 75 ? '1h15m' : '1h30m'}/lec`);
}

function wcSetPhase(phase) {
  wcPhaseFilter = phase;
  renderWinterChecklist();
}

function wcSetCat(cat) {
  wcCatFilter = cat;
  renderWinterChecklist();
}

function wcSetHideDone(hide) {
  wcHideDone = !!hide;
  renderWinterChecklist();
}

function wcUpdateNote(dayId, val) {
  const wc = ensureWinterState();
  if (val.trim()) wc.notes[dayId] = val;
  else delete wc.notes[dayId];
  saveDB(true);
}

function wcSyncToBacklogManager() {
  const st = wcComputeStats();
  if (!Array.isArray(db.backlogs)) db.backlogs = [];

  const targets = [
    { match: x => x.subject === 'Physics' && /rotat/i.test(x.chapter), label: 'Rotation', sub: 'Physics', prio: 'High', targetDate: '2026-12-31', want: Math.max(0, 13 - st.rotDone) },
    { match: x => x.subject === 'Chemistry' && /chemical\s*bond/i.test(x.chapter), label: 'Chemical Bonding', sub: 'Chemistry', prio: 'High', targetDate: '2027-01-03', want: Math.max(0, 22 - st.bondDone) },
    { match: x => x.subject === 'Physics' && /unit/i.test(x.chapter), label: 'Unit and Measurement', sub: 'Physics', prio: 'Low', targetDate: '2027-01-15', want: Math.max(0, 3 - st.unitDone) },
    { match: x => x.subject === 'Physics' && /mechanical.*solid/i.test(x.chapter), label: 'Mechanical Properties of Solids', sub: 'Physics', prio: 'Medium', targetDate: '2027-01-04', want: Math.max(0, 2 - st.mechDone) }
  ];

  let updated = 0;
  targets.forEach(t => {
    const existing = db.backlogs.find(t.match);
    if (existing) {
      if (Number(existing.count) !== t.want || (t.label === 'Rotation' && existing.target !== t.targetDate)) {
        existing.count = t.want;
        if (t.label === 'Rotation') existing.target = t.targetDate;
        updated++;
      }
    }
  });
  db.backlogs = db.backlogs.filter(x => Number(x.count) > 0);
  saveDB();
  showToast(updated ? `✓ Synced ${updated} chapter count(s) to Backlog Manager` : 'Backlog Manager counts are already in sync');
}

async function wcCopySummary() {
  const wc = ensureWinterState();
  const lines = ['# NEET 2028 Winter Backlog Checklist', ''];
  WC_DAYS.forEach(d => {
    const done = d.tasks.filter(t => wc.checked[t.id]).length;
    lines.push(`## ${d.label} (${done}/${d.tasks.length})`);
    d.tasks.forEach(t => lines.push(`- [${wc.checked[t.id] ? 'x' : ' '}] ${t.title}`));
    if (wc.notes[d.id]) lines.push(`  > Note: ${wc.notes[d.id]}`);
    lines.push('');
  });
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('✓ Copied checklist summary!');
  } catch (e) {
    showToast('Clipboard unavailable here', true);
  }
}

function wcResetChecklist() {
  const btn = document.getElementById('wcResetBtn');
  if (!wcResetArmed) {
    wcResetArmed = true;
    if (btn) btn.textContent = 'Confirm?';
    clearTimeout(wcResetTimer);
    wcResetTimer = setTimeout(() => {
      wcResetArmed = false;
      const b = document.getElementById('wcResetBtn');
      if (b) b.textContent = 'Reset';
    }, 3500);
    return;
  }
  clearTimeout(wcResetTimer);
  wcResetArmed = false;
  const wc = ensureWinterState();
  wc.checked = {};
  wc.notes = {};
  saveDB();
  showToast('Winter Checklist reset');
}

function wcPrint() {
  document.body.classList.add('wc-printing');
  const cleanup = () => {
    document.body.classList.remove('wc-printing');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 1200);
}

function renderWinterChecklist() {
  const host = document.getElementById('winterChecklistContent');
  if (!host) return;
  const wc = ensureWinterState();
  const st = wcComputeStats();
  const ds = today();
  const bLabel = wc.bondMins === 75 ? '1h15m' : '1h30m';

  const daysHtml = WC_DAYS
    .filter(d => wcPhaseFilter === 'all' || d.phase === wcPhaseFilter)
    .map(d => {
      const visibleTasks = d.tasks.filter(t => {
        if (wcCatFilter !== 'all' && t.cat !== wcCatFilter) return false;
        if (wcHideDone && wc.checked[t.id]) return false;
        return true;
      });
      if (!visibleTasks.length) return '';

      const doneInDay = d.tasks.filter(t => wc.checked[t.id]).length;
      const allDone = doneInDay === d.tasks.length;
      const dayMins = d.tasks.reduce((s, t) => s + wcTaskMins(t, wc.bondMins), 0);
      const remMins = d.tasks.reduce((s, t) => s + (wc.checked[t.id] ? 0 : wcTaskMins(t, wc.bondMins)), 0);
      const isToday = d.id === ds;
      const note = wc.notes[d.id] || '';

      return `
        <div class="wc-day-card ${isToday ? 'is-today' : ''}">
          <div class="wc-day-head">
            <div style="min-width:0">
              <div class="wc-day-title-row">
                <b>${esc(d.label)}</b>
                ${isToday ? '<span class="wc-badge today">Today</span>' : ''}
                <span class="wc-badge">${esc(d.tag)}</span>
                ${allDone ? '<span class="wc-badge done">DONE ✓</span>' : ''}
              </div>
              <div class="small" style="margin-top:3px">
                ${esc(d.liveInfo)} · Target: <b>${esc(d.milestone)}</b>
              </div>
            </div>
            <div class="wc-day-actions">
              <div class="mono small" style="text-align:right">
                <b>${doneInDay}/${d.tasks.length}</b>
                <div>${dayMins > 0 ? (remMins === 0 ? '0m left' : `${wcFmtMins(remMins)} left`) : 'Routine'}</div>
              </div>
              <button type="button" class="sm" onclick="wcToggleDay('${d.id}')">${allDone ? 'Uncheck' : 'Check all'}</button>
            </div>
          </div>

          <div class="wc-task-list">
            ${visibleTasks.map(t => {
              const checked = !!wc.checked[t.id];
              const m = wcTaskMins(t, wc.bondMins);
              return `
                <label class="wc-task-row ${checked ? 'checked' : ''}">
                  <input class="check" type="checkbox" ${checked ? 'checked' : ''} onchange="wcToggleTask('${t.id}', this.checked)">
                  <span class="wc-task-body">
                    <span class="wc-task-title">${esc(t.title)}</span>
                    <span class="small">${esc(t.detail)}</span>
                  </span>
                  <span class="wc-task-right">
                    ${m > 0 ? `<span class="mono small">${wcFmtMins(m)}</span>` : ''}
                    <span class="wc-cat ${t.cat}">${WC_CAT_LABELS[t.cat]}</span>
                  </span>
                </label>
              `;
            }).join('')}
          </div>

          <div class="wc-note-bar">
            <input type="text" value="${esc(note)}" placeholder="Optional note (e.g. shifted 1 lec to Jan 3 PM...)" oninput="wcUpdateNote('${d.id}', this.value)">
          </div>
        </div>
      `;
    }).join('');

  host.innerHTML = `
    <div class="wc-toolbar">
      <div>
        <h2 style="margin:0">❄️ Winter Backlog Checklist</h2>
        <div class="small" style="margin-top:2px">Dec 24 – Jan 3 · Rotation (Lec 4–16 · 13 left) + Chemical Bonding (22) · Zero live-class backlog</div>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <div class="wc-pace-switch" role="group" aria-label="Bonding lecture duration">
          <span class="small">Bonding:</span>
          <button type="button" class="${wc.bondMins === 75 ? 'active' : ''}" onclick="wcSetBondPace(75)">1h15m</button>
          <button type="button" class="${wc.bondMins === 90 ? 'active' : ''}" onclick="wcSetBondPace(90)">1h30m</button>
        </div>
        <button type="button" class="sm primary" onclick="wcSyncToBacklogManager()" title="Update Rotation, Bonding, Units & Mech Solids counts inside Backlog Manager">⇄ Sync to Backlog</button>
        <button type="button" class="sm" onclick="wcCopySummary()">Copy</button>
        <button type="button" class="sm" onclick="wcPrint()">Print</button>
        <button type="button" class="sm danger" id="wcResetBtn" onclick="wcResetChecklist()">${wcResetArmed ? 'Confirm?' : 'Reset'}</button>
      </div>
    </div>

    <div class="wc-stats-grid">
      <div class="wc-stat-card">
        <div class="between small"><span>Core Backlog</span><b class="mono">${st.coreDone}/${st.coreTotal}</b></div>
        <div class="wc-bar"><i style="width:${st.corePct}%"></i></div>
        <div class="small mono">${st.coreRemMins === 0 ? 'All 35 cleared!' : `${wcFmtMins(st.coreRemMins)} left`}</div>
      </div>
      <div class="wc-stat-card">
        <div class="between small"><span>Rotation (Lec 4–16)</span><b class="mono">${st.rotDone}/${st.rotTotal}</b></div>
        <div class="wc-bar rot"><i style="width:${Math.round((st.rotDone / st.rotTotal) * 100)}%"></i></div>
        <div class="small mono">${st.rotRemMins === 0 ? 'Done! (Lec 1–16)' : `${wcFmtMins(st.rotRemMins)} left (1–3 done)`}</div>
      </div>
      <div class="wc-stat-card">
        <div class="between small"><span>Chem. Bonding</span><b class="mono">${st.bondDone}/${st.bondTotal}</b></div>
        <div class="wc-bar bond"><i style="width:${Math.round((st.bondDone / st.bondTotal) * 100)}%"></i></div>
        <div class="small mono">${st.bondRemMins === 0 ? 'Done! (22/22)' : `${wcFmtMins(st.bondRemMins)} left (${bLabel}/lec)`}</div>
      </div>
      <div class="wc-stat-card">
        <div class="between small"><span>Live + Parked</span><b class="mono">${st.liveDone + st.parkDone}/${st.liveTotal + st.parkTotal}</b></div>
        <div class="wc-bar ok"><i style="width:${Math.round(((st.liveDone + st.parkDone) / Math.max(1, st.liveTotal + st.parkTotal)) * 100)}%"></i></div>
        <div class="small mono">Parked ${st.parkDone}/${st.parkTotal} · Live ${st.liveDone}/${st.liveTotal}</div>
      </div>
    </div>

    <details class="queue-collapse" style="margin-top:12px">
      <summary>Daily Holiday Time Blocks (Mon–Fri · fits 4:00–8:30 PM PW Live)</summary>
      <div class="wc-rhythm-grid">
        <div><span class="mono">7:00 – 8:45 AM</span><b>Rotation Lec A</b></div>
        <div><span class="mono">9:05 – 10:50 AM</span><b>Rotation Lec B</b></div>
        <div><span class="mono">11:15 – 12:45 PM</span><b>Bonding Lec A</b></div>
        <div><span class="mono">1:45 – 3:15 PM</span><b>Bonding Lec B</b></div>
        <div><span class="mono">4:00 – 8:30 PM</span><b>Live PW Arjuna</b></div>
        <div><span class="mono">9:15 – 10:15 PM</span><b>Live Notes Rev</b></div>
      </div>
    </details>

    <div class="wc-filters">
      <div class="wc-phase-pills">
        <button type="button" class="${wcPhaseFilter === 'all' ? 'active' : ''}" onclick="wcSetPhase('all')">All Days</button>
        <button type="button" class="${wcPhaseFilter === 'warmup' ? 'active' : ''}" onclick="wcSetPhase('warmup')">Warm-Up (Dec 24–26)</button>
        <button type="button" class="${wcPhaseFilter === 'holiday' ? 'active' : ''}" onclick="wcSetPhase('holiday')">Holiday (Dec 27–Jan 3)</button>
        <button type="button" class="${wcPhaseFilter === 'after' ? 'active' : ''}" onclick="wcSetPhase('after')">After (Jan 3–4)</button>
      </div>
      <div class="row" style="gap:8px;flex-wrap:nowrap">
        <select onchange="wcSetCat(this.value)" style="height:32px;font-size:12px">
          <option value="all" ${wcCatFilter === 'all' ? 'selected' : ''}>All tasks</option>
          <option value="rotation" ${wcCatFilter === 'rotation' ? 'selected' : ''}>Rotation only</option>
          <option value="bonding" ${wcCatFilter === 'bonding' ? 'selected' : ''}>Bonding only</option>
          <option value="live" ${wcCatFilter === 'live' ? 'selected' : ''}>Live &amp; Rev</option>
          <option value="parked" ${wcCatFilter === 'parked' ? 'selected' : ''}>Parked only</option>
        </select>
        <label class="small" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;cursor:pointer">
          <input type="checkbox" ${wcHideDone ? 'checked' : ''} onchange="wcSetHideDone(this.checked)"> Hide done
        </label>
      </div>
    </div>

    <div class="wc-days-list">
      ${daysHtml || '<div class="empty">🎉 All matching tasks are completed!</div>'}
    </div>

    <div class="small" style="margin-top:10px;opacity:.85">
      Synced with Firebase RTDB &amp; localStorage. Use <b>⇄ Sync to Backlog</b> anytime to update your main Backlog Manager counts.
    </div>
  `;
}
