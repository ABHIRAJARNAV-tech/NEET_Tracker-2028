// ── WINTER BACKLOG CHECKLIST (Dec 24 – Jan 3) ──
// Premium Nebula Study OS UI + Two-Way Reversible Auto-Sync with Backlog Manager & Firebase RTDB.
// Tracks Rotation (Lec 4–16 · 13 left @ 1h45m), Chemical Bonding (Lec 1–22 @ 1h15m/1h30m),
// daily PW Arjuna live/revision slots, and parked Units (3) + Mech. Solids (2).
// Dec 25 (Christmas) is a full holiday with 4 lectures (Rot 5–6 + Bond 1–2),
// finishing Rotation on Dec 30, Bonding on Jan 2, and Units + Mech. Solids on Sun Jan 3!

const WC_BACKLOG_MAP = {
  rotation: {
    subject: 'Physics',
    chapter: 'Rotation',
    priority: 'High',
    target: '2026-12-30',
    match: x => x.subject === 'Physics' && /rotat/i.test(x.chapter || '')
  },
  bonding: {
    subject: 'Chemistry',
    chapter: 'Chemical Bonding',
    priority: 'High',
    target: '2027-01-02',
    match: x => x.subject === 'Chemistry' && /chemical\s*bond/i.test(x.chapter || '')
  },
  units: {
    subject: 'Physics',
    chapter: 'Unit and Measurement',
    priority: 'Low',
    target: '2027-01-03',
    match: x => x.subject === 'Physics' && /unit/i.test(x.chapter || '')
  },
  mech: {
    subject: 'Physics',
    chapter: 'Mechanical Properties of Solids',
    priority: 'Medium',
    target: '2027-01-03',
    match: x => x.subject === 'Physics' && /mechanical.*solid/i.test(x.chapter || '')
  }
};

const WC_DAYS = [
  {
    id: '2026-12-24',
    shortDay: '24',
    shortDow: 'Thu',
    phase: 'warmup',
    label: 'Thu, 24 Dec',
    tag: 'Warm-Up · School Day',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 4/16 (Lec 1–3 done)',
    tasks: [
      { id: 'rot-4', code: 'L4', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 4', detail: 'Include in-class numericals (Lec 1–3 already done)', fixedMins: 105 },
      { id: 'live-24', code: 'PW', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Both live slots — zero new backlog', fixedMins: 0 },
      { id: 'rev-24', code: 'RV', cat: 'live', title: 'Night Wrap: Same-day live notes', detail: 'Quick 30–60 min active recall', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-25',
    shortDay: '25',
    shortDow: 'Fri',
    phase: 'warmup',
    label: 'Fri, 25 Dec',
    tag: 'Christmas Holiday · 4 Lec',
    liveInfo: 'Holiday — check if PW live is off',
    milestone: 'Rot Lec 6/16 · Bond 2/22',
    tasks: [
      { id: 'rot-5', code: 'L5', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 5', detail: '7:30–9:15 AM · Include in-class numericals', fixedMins: 105 },
      { id: 'rot-6', code: 'L6', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 6', detail: '9:35–11:20 AM · Include in-class numericals', fixedMins: 105 },
      { id: 'bond-1', code: 'B1', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 1', detail: '11:45 AM–1:15 PM · PW annotated slide PDF', varBond: true },
      { id: 'bond-2', code: 'B2', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 2', detail: '2:15–3:45 PM · PW annotated slide PDF', varBond: true },
      { id: 'live-25', code: 'PW', cat: 'live', title: 'PW Live / Revision (if class is on)', detail: 'Skip check if PW cancels Christmas slot', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-26',
    shortDay: '26',
    shortDow: 'Sat',
    phase: 'warmup',
    label: 'Sat, 26 Dec',
    tag: 'Warm-Up · School Day',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 7/16 before holiday',
    tasks: [
      { id: 'rot-7', code: 'L7', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 7', detail: 'Include in-class numericals', fixedMins: 105 },
      { id: 'live-26', code: 'PW', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Both live slots — stay caught up', fixedMins: 0 },
      { id: 'rev-26', code: 'RV', cat: 'live', title: 'Night Wrap: Same-day live notes', detail: 'Prep desk for Sun 7 AM start', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-27',
    shortDay: '27',
    shortDow: 'Sun',
    phase: 'holiday',
    label: 'Sun, 27 Dec',
    tag: 'Holiday Day 1 · No Live PW',
    liveInfo: 'No live class — full backlog day',
    milestone: 'Rot Lec 10/16 · Bond 4/22',
    tasks: [
      { id: 'rot-8', code: 'L8', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 8', detail: 'Morning power block', fixedMins: 105 },
      { id: 'rot-9', code: 'L9', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 9', detail: 'Morning power block', fixedMins: 105 },
      { id: 'rot-10', code: 'L10', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 10', detail: 'Early afternoon block', fixedMins: 105 },
      { id: 'bond-3', code: 'B3', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 3', detail: 'Afternoon block', varBond: true },
      { id: 'bond-4', code: 'B4', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 4', detail: 'Early evening block', varBond: true }
    ]
  },
  {
    id: '2026-12-28',
    shortDay: '28',
    shortDow: 'Mon',
    phase: 'holiday',
    label: 'Mon, 28 Dec',
    tag: 'Holiday Day 2',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 12/16 · Bond 6/22',
    tasks: [
      { id: 'rot-11', code: 'L11', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 11', detail: '7:00–8:45 AM', fixedMins: 105 },
      { id: 'rot-12', code: 'L12', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 12', detail: '9:05–10:50 AM', fixedMins: 105 },
      { id: 'bond-5', code: 'B5', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 5', detail: '11:15 AM–12:45 PM', varBond: true },
      { id: 'bond-6', code: 'B6', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 6', detail: '1:45–3:15 PM', varBond: true },
      { id: 'live-28', code: 'PW', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-28', code: 'RV', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-29',
    shortDay: '29',
    shortDow: 'Tue',
    phase: 'holiday',
    label: 'Tue, 29 Dec',
    tag: 'Holiday Day 3',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Rot Lec 14/16 · Bond 8/22',
    tasks: [
      { id: 'rot-13', code: 'L13', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 13', detail: '7:00–8:45 AM', fixedMins: 105 },
      { id: 'rot-14', code: 'L14', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 14', detail: '9:05–10:50 AM', fixedMins: 105 },
      { id: 'bond-7', code: 'B7', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 7', detail: '11:15 AM–12:45 PM', varBond: true },
      { id: 'bond-8', code: 'B8', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 8', detail: '1:45–3:15 PM', varBond: true },
      { id: 'live-29', code: 'PW', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-29', code: 'RV', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-30',
    shortDay: '30',
    shortDow: 'Wed',
    phase: 'holiday',
    label: 'Wed, 30 Dec',
    tag: 'Holiday Day 4 · Rotation Finish',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'ROTATION DONE (Lec 16/16) · Bond 10/22',
    celebrate: { key: 'rot-16', text: 'Rotation Mastered! All 16 lectures cleared a day early!' },
    tasks: [
      { id: 'rot-15', code: 'L15', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 15', detail: '7:00–8:45 AM', fixedMins: 105 },
      { id: 'rot-16', code: 'L16', cat: 'rotation', backlogKey: 'rotation', title: 'Rotation — Lec 16 (Final!)', detail: '9:05–10:50 AM · Auto-clears chapter in Backlog', fixedMins: 105 },
      { id: 'bond-9', code: 'B9', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 9', detail: '11:15 AM–12:45 PM', varBond: true },
      { id: 'bond-10', code: 'B10', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 10', detail: '1:45–3:15 PM', varBond: true },
      { id: 'live-30', code: 'PW', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-30', code: 'RV', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2026-12-31',
    shortDay: '31',
    shortDow: 'Thu',
    phase: 'holiday',
    label: 'Thu, 31 Dec',
    tag: 'Holiday Day 5',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'Bond 14/22',
    tasks: [
      { id: 'bond-11', code: 'B11', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 11', detail: 'Morning slot 1', varBond: true },
      { id: 'bond-12', code: 'B12', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 12', detail: 'Morning slot 2', varBond: true },
      { id: 'bond-13', code: 'B13', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 13', detail: 'Midday slot 1', varBond: true },
      { id: 'bond-14', code: 'B14', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 14', detail: 'Afternoon slot 2', varBond: true },
      { id: 'live-31', code: 'PW', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-31', code: 'RV', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2027-01-01',
    shortDay: '01',
    shortDow: 'Fri',
    phase: 'holiday',
    label: 'Fri, 1 Jan',
    tag: 'Holiday Day 6 · New Year',
    liveInfo: 'Check PW New Year schedule',
    milestone: 'Bond 18/22 (bonus slot if PW off)',
    tasks: [
      { id: 'bond-15', code: 'B15', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 15', detail: 'Morning slot 1', varBond: true },
      { id: 'bond-16', code: 'B16', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 16', detail: 'Morning slot 2', varBond: true },
      { id: 'bond-17', code: 'B17', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 17', detail: 'Midday slot 1', varBond: true },
      { id: 'bond-18', code: 'B18', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 18', detail: 'Afternoon slot 2', varBond: true },
      { id: 'live-01', code: 'PW', cat: 'live', title: 'PW Live Arjuna (or +1–2 Bond buffer)', detail: 'If PW is off, pull Jan 2 lectures up', fixedMins: 0 },
      { id: 'rev-01', code: 'RV', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2027-01-02',
    shortDay: '02',
    shortDow: 'Sat',
    phase: 'holiday',
    label: 'Sat, 2 Jan',
    tag: 'Holiday Day 7 · Bonding Finish',
    liveInfo: 'PW Live 4:00–8:30 PM',
    milestone: 'BONDING DONE (22/22) — Both core chapters cleared!',
    celebrate: { key: 'bond-22', text: 'Chemical Bonding Complete! All 35 core lectures wiped by Jan 2!' },
    tasks: [
      { id: 'bond-19', code: 'B19', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 19', detail: 'Morning slot 1', varBond: true },
      { id: 'bond-20', code: 'B20', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 20', detail: 'Morning slot 2', varBond: true },
      { id: 'bond-21', code: 'B21', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 21', detail: 'Midday slot 1', varBond: true },
      { id: 'bond-22', code: 'B22', cat: 'bonding', backlogKey: 'bonding', title: 'Chemical Bonding — Lec 22 (Final!)', detail: 'Afternoon slot 2 · Auto-clears chapter in Backlog', varBond: true },
      { id: 'live-02', code: 'PW', cat: 'live', title: 'PW Live Arjuna (4:00–8:30 PM)', detail: 'Zero new backlog', fixedMins: 0 },
      { id: 'rev-02', code: 'RV', cat: 'live', title: 'Night Wrap: Live notes revision', detail: '9:15–10:15 PM', fixedMins: 0 }
    ]
  },
  {
    id: '2027-01-03',
    shortDay: '03',
    shortDow: 'Sun',
    phase: 'after',
    label: 'Sun, 3 Jan (Morning)',
    tag: 'Parked Follow-Up · No Live PW',
    liveInfo: 'Catch-up buffer or finish Units & Measurement',
    milestone: 'Units & Measurement DONE (3/3)',
    tasks: [
      { id: 'unit-1', code: 'U1', cat: 'parked', backlogKey: 'units', title: 'Units & Measurement — Lec 1 (Pending)', detail: 'Errors / significant figures / instruments', fixedMins: 75 },
      { id: 'unit-2', code: 'U2', cat: 'parked', backlogKey: 'units', title: 'Units & Measurement — Lec 2 (Pending)', detail: 'Vernier calipers / screw gauge', fixedMins: 75 },
      { id: 'unit-3', code: 'U3', cat: 'parked', backlogKey: 'units', title: 'Units & Measurement — Lec 3 (Final!)', detail: 'Finish chapter + quick PYQs', fixedMins: 75 }
    ]
  },
  {
    id: '2027-01-03-pm',
    shortDay: '03p',
    shortDow: 'PM',
    phase: 'after',
    label: 'Sun, 3 Jan (Afternoon)',
    tag: 'Parked Follow-Up · 40/84 Done!',
    liveInfo: 'End of holiday — 4 complete chapters wiped!',
    milestone: 'Mech. Properties of Solids DONE (2/2)',
    tasks: [
      { id: 'mech-1', code: 'M1', cat: 'parked', backlogKey: 'mech', title: 'Mech. Properties of Solids — Lec 1', detail: 'Quick elasticity & stress-strain win', fixedMins: 75 },
      { id: 'mech-2', code: 'M2', cat: 'parked', backlogKey: 'mech', title: 'Mech. Properties of Solids — Lec 2 (Final!)', detail: '4 complete backlog chapters wiped inside holiday!', fixedMins: 75 }
    ]
  }
];

const WC_ALL_TASKS = WC_DAYS.flatMap(d => d.tasks);
const WC_TASK_BY_ID = Object.fromEntries(WC_ALL_TASKS.map(t => [t.id, t]));

const WC_CAT_LABELS = {
  rotation: 'Rotation',
  bonding: 'Bonding',
  live: 'Live/Rev',
  parked: 'Parked'
};

let wcPhaseFilter = 'today';
let wcCatFilter = 'all';
let wcHideDone = false;
let wcActiveSubtab = 'winter';
let wcResetArmed = false;
let wcResetTimer = null;

function ensureWinterState() {
  if (!db.winterChecklist || typeof db.winterChecklist !== 'object') {
    db.winterChecklist = { checked: {}, doneDate: {}, notes: {}, bondMins: 90, autoAdjust: true, syncedBacklogIds: {}, syncedBacklogMeta: {} };
  }
  const wc = db.winterChecklist;
  if (!wc.checked || typeof wc.checked !== 'object') wc.checked = {};
  if (!wc.doneDate || typeof wc.doneDate !== 'object') wc.doneDate = {};
  if (!wc.notes || typeof wc.notes !== 'object') wc.notes = {};
  if (!wc.syncedBacklogIds || typeof wc.syncedBacklogIds !== 'object') wc.syncedBacklogIds = {};
  if (!wc.syncedBacklogMeta || typeof wc.syncedBacklogMeta !== 'object') wc.syncedBacklogMeta = {};
  if (wc.bondMins !== 75 && wc.bondMins !== 90) wc.bondMins = 90;
  if (typeof wc.autoAdjust !== 'boolean') wc.autoAdjust = true;
  return wc;
}

function wcDayDate(day) {
  return String(day?.id || '').slice(0, 10);
}

// Dynamically redistributes missed unchecked lectures from past days into upcoming days
// while keeping checked history on the day actually completed (doneDate) and daily live/rev slots fixed.
function wcBuildDisplayDays(wc = ensureWinterState()) {
  const ds = today();
  if (!wc.autoAdjust) {
    return {
      days: WC_DAYS.map(d => ({ ...d, displayTasks: d.tasks.map(t => ({ ...t })), movedOutCount: 0, movedInCount: 0 })),
      shiftedTotal: 0,
      missedDatesCount: 0,
      extraPerDay: 0,
      pastCutoff: false
    };
  }

  const pastDays = [];
  const activeDays = [];
  const dayByDate = new Map();
  WC_DAYS.forEach(d => {
    const dd = wcDayDate(d);
    if (!dayByDate.has(dd)) dayByDate.set(dd, d.id);
    if (dd < ds) pastDays.push(d);
    else activeDays.push(d);
  });

  // Collect lectures completed on a DIFFERENT day than scheduled so they remain under the day finished
  const completedElsewhereByDay = {};
  const relocatedIds = new Set();
  WC_DAYS.forEach(d => {
    const origDate = wcDayDate(d);
    d.tasks.forEach(t => {
      if (t.cat === 'live' || !wc.checked[t.id]) return;
      const fin = wc.doneDate?.[t.id];
      if (fin && fin !== origDate && dayByDate.has(fin)) {
        const targetId = dayByDate.get(fin);
        if (!completedElsewhereByDay[targetId]) completedElsewhereByDay[targetId] = [];
        completedElsewhereByDay[targetId].push({
          ...t,
          shiftedFrom: d.shortDay + ' ' + d.label.split(' ')[2],
          shiftedFromId: d.id,
          isCarried: true
        });
        relocatedIds.add(t.id);
      }
    });
  });

  const missedLectures = [];
  const missedDateSet = new Set();
  const movedOutByDay = {};
  pastDays.forEach(d => {
    let moved = 0;
    d.tasks.forEach(t => {
      if (t.cat !== 'live' && !wc.checked[t.id]) {
        missedLectures.push({ ...t, shiftedFrom: d.shortDay + ' ' + d.label.split(' ')[2], shiftedFromId: d.id, isCarried: true });
        missedDateSet.add(d.id);
        moved++;
      }
    });
    movedOutByDay[d.id] = moved;
  });

  if (!missedLectures.length && !relocatedIds.size) {
    return {
      days: WC_DAYS.map(d => ({ ...d, displayTasks: d.tasks.map(t => ({ ...t })), movedOutCount: 0, movedInCount: 0 })),
      shiftedTotal: 0,
      missedDatesCount: 0,
      extraPerDay: 0,
      pastCutoff: false
    };
  }

  const targetDays = activeDays.length ? activeDays : [WC_DAYS[WC_DAYS.length - 1]];
  const futurePending = [];
  activeDays.forEach(d => {
    d.tasks.forEach(t => {
      if (t.cat !== 'live' && !wc.checked[t.id]) {
        futurePending.push({ ...t, isCarried: false });
      }
    });
  });

  const catOrder = { rotation: 0, bonding: 1, parked: 2 };
  const combinedQueue = [...missedLectures, ...futurePending]
    .sort((a, b) => (catOrder[a.cat] ?? 9) - (catOrder[b.cat] ?? 9));

  const caps = targetDays.map(d => {
    const baseLec = d.tasks.filter(t => t.cat !== 'live').length;
    const checkedHere = d.tasks.filter(t => t.cat !== 'live' && wc.checked[t.id] && !relocatedIds.has(t.id)).length;
    const doneRelocatedHere = (completedElsewhereByDay[d.id] || []).length;
    return Math.max(0, baseLec - checkedHere - doneRelocatedHere);
  });
  let totalCap = caps.reduce((a, b) => a + b, 0);
  let overflow = Math.max(0, combinedQueue.length - totalCap);
  const extraPerDay = overflow > 0 ? Math.ceil(overflow / Math.max(1, targetDays.length)) : 0;

  if (overflow > 0) {
    const prioIdx = targetDays
      .map((d, idx) => ({ idx, rank: d.phase === 'holiday' ? 0 : d.phase === 'after' ? 1 : 2 }))
      .sort((a, b) => a.rank - b.rank || a.idx - b.idx);
    let safety = 0;
    while (overflow > 0 && safety < 200) {
      for (const p of prioIdx) {
        if (overflow <= 0) break;
        caps[p.idx]++;
        overflow--;
      }
      safety++;
    }
  }

  let cursor = 0;
  const assignedByDay = {};
  targetDays.forEach((d, idx) => {
    const isLast = idx === targetDays.length - 1;
    const take = isLast ? (combinedQueue.length - cursor) : caps[idx];
    assignedByDay[d.id] = combinedQueue.slice(cursor, cursor + Math.max(0, take));
    cursor += Math.max(0, take);
  });

  const displayDays = WC_DAYS.map(d => {
    const relocHere = completedElsewhereByDay[d.id] || [];
    if (wcDayDate(d) < ds) {
      const kept = d.tasks.filter(t => (t.cat === 'live' || (wc.checked[t.id] && !relocatedIds.has(t.id)))).map(t => ({ ...t }));
      return {
        ...d,
        displayTasks: [...kept, ...relocHere],
        movedOutCount: movedOutByDay[d.id] || 0,
        movedInCount: relocHere.length
      };
    }
    const checkedLec = d.tasks.filter(t => t.cat !== 'live' && wc.checked[t.id] && !relocatedIds.has(t.id)).map(t => ({ ...t }));
    const liveTasks = d.tasks.filter(t => t.cat === 'live').map(t => ({ ...t }));
    const shiftedHere = assignedByDay[d.id] || [];
    const movedInCount = shiftedHere.filter(t => t.isCarried).length + relocHere.length;
    return {
      ...d,
      displayTasks: [...checkedLec, ...relocHere, ...shiftedHere, ...liveTasks],
      movedOutCount: 0,
      movedInCount
    };
  });

  return {
    days: displayDays,
    shiftedTotal: missedLectures.length,
    missedDatesCount: missedDateSet.size,
    extraPerDay,
    pastCutoff: activeDays.length === 0
  };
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

// ── TWO-WAY REVERSIBLE AUTO-SYNC ENGINE ──
function wcApplySyncOnCheck(task) {
  if (!task || !task.backlogKey) return false;
  const wc = ensureWinterState();
  if (wc.syncedBacklogIds[task.id]) return false;

  const cfg = WC_BACKLOG_MAP[task.backlogKey];
  if (!cfg) return false;
  if (!Array.isArray(db.backlogs)) db.backlogs = [];
  if (!Array.isArray(db.backlogCompletionLog)) db.backlogCompletionLog = [];

  const logId = 'wc-' + task.id;
  const existingItem = db.backlogs.find(cfg.match);
  const meta = {
    backlogId: existingItem ? existingItem.id : ('wc-bkl-' + task.backlogKey),
    subject: existingItem ? existingItem.subject : cfg.subject,
    chapter: existingItem ? existingItem.chapter : cfg.chapter,
    priority: existingItem ? (existingItem.priority || cfg.priority) : cfg.priority,
    target: existingItem ? (existingItem.target || cfg.target) : cfg.target,
    decremented: false
  };

  if (existingItem && Number(existingItem.count) > 0) {
    existingItem.count = Number(existingItem.count) - 1;
    meta.decremented = true;
    if (existingItem.count <= 0) {
      db.backlogs = db.backlogs.filter(x => x.id !== existingItem.id);
    }
  }

  if (!db.backlogCompletionLog.some(l => l.logId === logId)) {
    db.backlogCompletionLog.push({
      logId,
      date: today(),
      backlogId: meta.backlogId,
      subject: meta.subject,
      chapter: meta.chapter,
      priority: meta.priority,
      target: meta.target,
      source: 'winter-checklist',
      wcTaskId: task.id
    });
  }

  wc.syncedBacklogIds[task.id] = logId;
  wc.syncedBacklogMeta[task.id] = meta;
  return meta.decremented;
}

function wcApplySyncOnUncheck(task) {
  if (!task || !task.backlogKey) return false;
  const wc = ensureWinterState();
  const logId = wc.syncedBacklogIds[task.id];
  if (!logId) return false;

  const cfg = WC_BACKLOG_MAP[task.backlogKey];
  if (!Array.isArray(db.backlogs)) db.backlogs = [];
  if (!Array.isArray(db.backlogCompletionLog)) db.backlogCompletionLog = [];

  const idx = db.backlogCompletionLog.findIndex(l => l.logId === logId);
  const logEntry = idx >= 0 ? db.backlogCompletionLog[idx] : null;
  if (idx >= 0) db.backlogCompletionLog.splice(idx, 1);

  const meta = wc.syncedBacklogMeta[task.id] || logEntry;
  let restored = false;
  if (meta && meta.decremented !== false) {
    const existing = db.backlogs.find(x =>
      (meta.backlogId && x.id === meta.backlogId) || (cfg && cfg.match(x))
    );
    if (existing) {
      existing.count = (Number(existing.count) || 0) + 1;
    } else if (cfg) {
      db.backlogs.push({
        id: meta.backlogId || ('b-' + Date.now()),
        subject: meta.subject || cfg.subject,
        chapter: meta.chapter || cfg.chapter,
        count: 1,
        priority: meta.priority || cfg.priority,
        target: meta.target || cfg.target
      });
    }
    restored = true;
  }

  delete wc.syncedBacklogIds[task.id];
  delete wc.syncedBacklogMeta[task.id];
  return restored;
}

function wcOnExternalBacklogDone(entry) {
  if (!entry || entry.source === 'winter-checklist') return null;
  const wc = ensureWinterState();
  const matchedKey = Object.keys(WC_BACKLOG_MAP).find(k => WC_BACKLOG_MAP[k].match(entry));
  if (!matchedKey) return null;

  const nextTask = WC_ALL_TASKS.find(t => t.backlogKey === matchedKey && !wc.checked[t.id]);
  if (!nextTask) return null;

  wc.checked[nextTask.id] = true;
  wc.syncedBacklogIds[nextTask.id] = entry.logId;
  wc.syncedBacklogMeta[nextTask.id] = {
    backlogId: entry.backlogId,
    subject: entry.subject,
    chapter: entry.chapter,
    priority: entry.priority,
    target: entry.target,
    decremented: true
  };
  return nextTask.id;
}

function wcOnExternalBacklogUndo(entry) {
  if (!entry || !entry.wcTaskId) return;
  const wc = ensureWinterState();
  delete wc.checked[entry.wcTaskId];
  delete wc.syncedBacklogIds[entry.wcTaskId];
  delete wc.syncedBacklogMeta[entry.wcTaskId];
}

function wcReconcileUnlinkedChecks() {
  const wc = ensureWinterState();
  let fixed = 0;
  WC_ALL_TASKS.forEach(t => {
    if (t.backlogKey && wc.checked[t.id] && !wc.syncedBacklogIds[t.id]) {
      wcApplySyncOnCheck(t);
      fixed++;
    }
  });
  if (fixed > 0) {
    saveDB();
    showToast(`⇄ Synced ${fixed} earlier check(s) to Backlog Manager`);
  } else {
    showToast('● Auto-sync is live — Backlog Manager is up to date');
  }
}

function wcComputeStats() {
  const wc = ensureWinterState();
  let rotDone = 0, rotTotal = 0, rotRemMins = 0;
  let bondDone = 0, bondTotal = 0, bondRemMins = 0;
  let liveDone = 0, liveTotal = 0;
  let parkDone = 0, parkTotal = 0;
  let syncedCount = 0;
  let unsyncedChecked = 0;

  WC_ALL_TASKS.forEach(t => {
    const done = !!wc.checked[t.id];
    const m = wcTaskMins(t, wc.bondMins);
    if (t.backlogKey && done) {
      if (wc.syncedBacklogIds[t.id]) syncedCount++;
      else unsyncedChecked++;
    }
    if (t.cat === 'rotation') {
      rotTotal++; if (done) rotDone++; else rotRemMins += m;
    } else if (t.cat === 'bonding') {
      bondTotal++; if (done) bondDone++; else bondRemMins += m;
    } else if (t.cat === 'live') {
      liveTotal++; if (done) liveDone++;
    } else if (t.cat === 'parked') {
      parkTotal++; if (done) parkDone++;
    }
  });

  const coreDone = rotDone + bondDone;
  const coreTotal = rotTotal + bondTotal;
  const coreRemMins = rotRemMins + bondRemMins;
  const corePct = coreTotal ? Math.round((coreDone / coreTotal) * 100) : 0;

  const ds = today();
  const todayDay = WC_DAYS.find(d => d.id === ds) || WC_DAYS[0];
  const nextPending = WC_ALL_TASKS.filter(t => !wc.checked[t.id] && (t.cat === 'rotation' || t.cat === 'bonding')).slice(0, 2);

  return {
    rotDone, rotTotal, rotRemMins,
    bondDone, bondTotal, bondRemMins,
    liveDone, liveTotal,
    parkDone, parkTotal,
    coreDone, coreTotal, coreRemMins, corePct,
    syncedCount, unsyncedChecked,
    todayDay, nextPending
  };
}

function wcSvgRing(pct, size, stroke, gradId) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return `
    <svg class="wc-ring-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="55%" stop-color="#818cf8"/>
          <stop offset="100%" stop-color="#2ee8b6"/>
        </linearGradient>
      </defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${gradId})" stroke-width="${stroke}" stroke-linecap="round"
        stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
        transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>
  `;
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

function wcScrollToDay(dayId) {
  if (wcPhaseFilter !== 'all') {
    const target = WC_DAYS.find(d => d.id === dayId);
    const matchesToday = target && wcDayDate(target) === today();
    if (
      (wcPhaseFilter === 'today' && !matchesToday) ||
      (wcPhaseFilter !== 'today' && target && target.phase !== wcPhaseFilter)
    ) {
      wcPhaseFilter = 'all';
      renderWinterChecklist();
    }
  }
  requestAnimationFrame(() => {
    const el = document.getElementById('wc-day-' + dayId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList.add('wc-flash');
      setTimeout(() => el.classList.remove('wc-flash'), 900);
    }
  });
}

function renderWinterHomeBanner() {
  const el = document.getElementById('homeWinterBanner');
  if (!el) return;
  const wc = ensureWinterState();
  const st = wcComputeStats();
  const adj = wcBuildDisplayDays(wc);
  const ds = today();
  const todayObj = adj.days.find(d => wcDayDate(d) === ds) || adj.days.find(d => wcDayDate(d) >= ds) || adj.days[adj.days.length - 1];
  const tDone = todayObj ? todayObj.displayTasks.filter(t => wc.checked[t.id]).length : 0;
  const tTotal = todayObj ? todayObj.displayTasks.length : 0;
  const subParts = [`Today: ${tDone}/${tTotal} done`];
  if (adj.shiftedTotal > 0) subParts.push(`${adj.shiftedTotal} carried over`);
  else if (st.coreDone >= st.coreTotal) subParts[0] = 'All 35 core lectures cleared!';
  const nextLabel = subParts.join(' · ');

  el.innerHTML = `
    <span class="wc-home-ring-wrap">
      ${wcSvgRing(st.corePct, 48, 4.5, 'wcHomeRingGrad')}
      <span class="wc-home-ring-center">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="12" y1="2" x2="12" y2="22"/>
          <line x1="2" y1="12" x2="22" y2="12"/>
          <path d="M5 5l14 14M19 5L5 19"/>
        </svg>
      </span>
    </span>
    <span class="wc-home-copy">
      <span class="wc-home-title-row">
        <b>Winter Checklist</b>
        <span class="wc-home-pill">Dec 24 – Jan 3</span>
        <span class="wc-sync-dot-pill"><i class="wc-pulse-dot"></i>Auto-Sync</span>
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
  const task = WC_TASK_BY_ID[id];
  if (!task) return;
  const wc = ensureWinterState();
  let syncMsg = '';
  if (checked) {
    wc.checked[id] = true;
    wc.doneDate[id] = today();
    if (task.backlogKey) {
      const updated = wcApplySyncOnCheck(task);
      syncMsg = updated ? ` · Backlog auto-synced (-1)` : ` · Logged in Backlog`;
    }
  } else {
    delete wc.checked[id];
    delete wc.doneDate[id];
    if (task.backlogKey) {
      const restored = wcApplySyncOnUncheck(task);
      syncMsg = restored ? ` · Restored +1 to Backlog` : '';
    }
  }
  saveDB();
  if (syncMsg) showToast(`${checked ? '✓' : '↺'} ${task.title}${syncMsg}`);
}

function wcToggleDay(dayId) {
  const wc = ensureWinterState();
  const plan = wcBuildDisplayDays(wc);
  const day = plan.days.find(d => d.id === dayId);
  if (!day || !day.displayTasks.length) return;
  const allDone = day.displayTasks.every(t => wc.checked[t.id]);
  let touched = 0;
  day.displayTasks.forEach(t => {
    if (allDone) {
      if (wc.checked[t.id]) {
        delete wc.checked[t.id];
        delete wc.doneDate[t.id];
        if (wcApplySyncOnUncheck(t)) touched++;
      }
    } else if (!wc.checked[t.id]) {
      wc.checked[t.id] = true;
      wc.doneDate[t.id] = today();
      if (wcApplySyncOnCheck(t)) touched++;
    }
  });
  saveDB();
  if (touched > 0) {
    showToast(allDone ? `↺ Restored ${touched} lecture(s) to Backlog` : `✓ Auto-synced ${touched} lecture(s) to Backlog`);
  }
}

function wcToggleAutoAdjust() {
  const wc = ensureWinterState();
  wc.autoAdjust = !wc.autoAdjust;
  saveDB();
  showToast(wc.autoAdjust
    ? '⇄ Auto-Adjust ON — missed lectures redistributed into upcoming days'
    : 'Fixed original schedule restored');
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
  let restored = 0;
  WC_ALL_TASKS.forEach(t => {
    if (wc.syncedBacklogIds[t.id] && wcApplySyncOnUncheck(t)) restored++;
  });
  wc.checked = {};
  wc.notes = {};
  wc.syncedBacklogIds = {};
  wc.syncedBacklogMeta = {};
  saveDB();
  showToast(restored ? `Checklist reset & restored ${restored} lecture(s) to Backlog` : 'Winter Checklist reset');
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
  const adj = wcBuildDisplayDays(wc);
  const ds = today();
  const bLabel = wc.bondMins === 75 ? '1h15m' : '1h30m';

  const dayStripHtml = adj.days.map(d => {
    const done = d.displayTasks.filter(t => wc.checked[t.id]).length;
    const total = d.displayTasks.length;
    const pct = total ? Math.round((done / total) * 100) : (d.movedOutCount ? 100 : 0);
    const isToday = d.id === ds;
    const isComplete = total > 0 && done === total;
    return `
      <button type="button" class="wc-day-chip ${isToday ? 'is-today' : ''} ${isComplete ? 'is-done' : ''}" onclick="wcScrollToDay('${d.id}')" title="${esc(d.label)} — ${done}/${total}${d.movedOutCount ? ` (${d.movedOutCount} shifted forward)` : ''}">
        <span class="wc-chip-dow">${esc(d.shortDow)}</span>
        <strong class="mono">${esc(d.shortDay)}</strong>
        <span class="wc-chip-bar"><i style="width:${pct}%"></i></span>
      </button>
    `;
  }).join('');

  const todayCardId = WC_DAYS.some(d => d.id === ds) ? ds : (adj.days.find(d => wcDayDate(d) >= ds)?.id || WC_DAYS[WC_DAYS.length - 1].id);
  const todayCardDate = wcDayDate(adj.days.find(d => d.id === todayCardId) || WC_DAYS[WC_DAYS.length - 1]);

  const daysHtml = adj.days
    .filter(d => {
      if (wcPhaseFilter === 'all') return true;
      if (wcPhaseFilter === 'today') return wcDayDate(d) === todayCardDate;
      return d.phase === wcPhaseFilter;
    })
    .map(d => {
      const visibleTasks = d.displayTasks.filter(t => {
        if (wcCatFilter !== 'all' && t.cat !== wcCatFilter) return false;
        if (wcHideDone && wc.checked[t.id]) return false;
        return true;
      });
      if (!visibleTasks.length && !d.movedOutCount) return '';

      const doneInDay = d.displayTasks.filter(t => wc.checked[t.id]).length;
      const totalInDay = d.displayTasks.length;
      const dayPct = totalInDay ? Math.round((doneInDay / totalInDay) * 100) : 0;
      const allDone = totalInDay > 0 && doneInDay === totalInDay;
      const dayMins = d.displayTasks.reduce((s, t) => s + wcTaskMins(t, wc.bondMins), 0);
      const remMins = d.displayTasks.reduce((s, t) => s + (wc.checked[t.id] ? 0 : wcTaskMins(t, wc.bondMins)), 0);
      const isToday = d.id === ds;
      const note = wc.notes[d.id] || '';
      const showCelebrate = d.celebrate && wc.checked[d.celebrate.key];

      return `
        <article id="wc-day-${d.id}" class="wc-day-card ${isToday ? 'is-today' : ''} ${allDone ? 'is-complete' : ''}">
          <div class="wc-day-head">
            <div class="wc-day-head-left">
              <div class="wc-day-title-row">
                <b>${esc(d.label)}</b>
                ${isToday ? '<span class="wc-badge today">● Today</span>' : ''}
                <span class="wc-badge phase-${d.phase}">${esc(d.tag)}</span>
                ${d.movedOutCount ? `<span class="wc-badge shifted">${d.movedOutCount} moved →</span>` : ''}
                ${d.movedInCount ? `<span class="wc-badge carried">↪ +${d.movedInCount} adjusted</span>` : ''}
                ${allDone ? '<span class="wc-badge done">DONE ✓</span>' : ''}
              </div>
              <div class="wc-day-meta">
                <span>${esc(d.liveInfo)}</span>
                <span class="wc-sep">·</span>
                <span>Target: <b>${esc(d.milestone)}</b></span>
              </div>
            </div>
            <div class="wc-day-actions">
              <div class="wc-day-meter">
                <div class="mono wc-day-meter-top">
                  <b>${doneInDay}/${totalInDay}</b>
                  <span>${dayMins > 0 ? (remMins === 0 ? '0m left' : wcFmtMins(remMins)) : 'Routine'}</span>
                </div>
                <div class="wc-mini-bar"><i style="width:${dayPct}%"></i></div>
              </div>
              ${totalInDay > 0 ? `<button type="button" class="wc-checkall-btn ${allDone ? 'done' : ''}" onclick="wcToggleDay('${d.id}')">${allDone ? 'Uncheck' : 'Check all'}</button>` : ''}
            </div>
          </div>

          ${showCelebrate ? `<div class="wc-celebrate">🎉 ${esc(d.celebrate.text)}</div>` : ''}
          ${d.movedOutCount ? `<div class="wc-shifted-strip">↪ ${d.movedOutCount} missed lecture(s) automatically shifted forward to upcoming days.</div>` : ''}

          <div class="wc-task-list">
            ${visibleTasks.map(t => {
              const checked = !!wc.checked[t.id];
              const isSynced = checked && !!wc.syncedBacklogIds[t.id];
              const m = wcTaskMins(t, wc.bondMins);
              return `
                <label class="wc-task-row cat-${t.cat} ${checked ? 'checked' : ''} ${t.isCarried ? 'is-carried' : ''}">
                  <span class="wc-checkbox-wrap">
                    <input type="checkbox" ${checked ? 'checked' : ''} onchange="wcToggleTask('${t.id}', this.checked)">
                    <span class="wc-checkbox-ui" aria-hidden="true">
                      <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2.2 6.3L4.8 8.9L9.8 3.2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </span>
                  </span>
                  <span class="wc-code-pill ${t.cat}">${esc(t.code)}</span>
                  <span class="wc-task-body">
                    <span class="wc-task-title">${esc(t.title)}</span>
                    <span class="wc-task-detail">${esc(t.detail)}</span>
                  </span>
                  <span class="wc-task-right">
                    ${t.isCarried && t.shiftedFrom ? `<span class="wc-carried-chip" title="Auto-adjusted from missed day">↪ ${esc(t.shiftedFrom)}</span>` : ''}
                    ${isSynced ? '<span class="wc-synced-chip" title="Synced with Backlog Manager">⇄ Synced</span>' : ''}
                    ${m > 0 ? `<span class="wc-dur-chip mono">${wcFmtMins(m)}</span>` : ''}
                    <span class="wc-cat ${t.cat}">${WC_CAT_LABELS[t.cat]}</span>
                  </span>
                </label>
              `;
            }).join('')}
          </div>

          <div class="wc-note-bar">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            <input type="text" value="${esc(note)}" placeholder="Add daily note (e.g. shifted 1 lec, finished DPP...)" oninput="wcUpdateNote('${d.id}', this.value)">
          </div>
        </article>
      `;
    }).join('');

  const autoAdjustBanner = wc.autoAdjust && adj.shiftedTotal > 0 ? `
    <div class="wc-adjust-banner">
      <div>
        <b>⇄ Auto-Adjusted:</b> ${adj.shiftedTotal} missed lecture(s) from ${adj.missedDatesCount} past day(s) ${adj.pastCutoff ? 'gathered into catch-up queue.' : 'automatically redistributed across remaining days.'}
      </div>
      <div class="row" style="gap:6px;flex-shrink:0">
        ${wcPhaseFilter !== 'today' ? `<button type="button" class="sm" onclick="wcScrollToDay('${todayCardId}')">Jump to Today</button>` : ''}
        <button type="button" class="sm" onclick="wcToggleAutoAdjust()">View Original</button>
      </div>
    </div>
  ` : '';

  host.innerHTML = `
    <!-- HERO COMMAND HEADER -->
    <div class="wc-hero">
      <div class="wc-hero-left">
        <div class="wc-hero-ring">
          ${wcSvgRing(st.corePct, 78, 7, 'wcHeroRingGrad')}
          <div class="wc-hero-ring-center">
            <strong class="mono">${st.corePct}%</strong>
            <small>CORE</small>
          </div>
        </div>
        <div class="wc-hero-copy">
          <div class="wc-hero-kicker">
            <span class="wc-eyebrow">WINTER MISSION · DEC 24 – JAN 3</span>
            <button type="button" class="wc-autosync-pill ${st.unsyncedChecked ? 'needs-sync' : ''}" onclick="wcReconcileUnlinkedChecks()" title="Every tick auto-updates Backlog Manager & Home donut. Click to reconcile any earlier checks.">
              <i class="wc-pulse-dot"></i>
              ${st.unsyncedChecked ? `Sync ${st.unsyncedChecked} pending` : 'Auto-Sync ON'}
            </button>
            <button type="button" class="wc-autosync-pill ${wc.autoAdjust ? '' : 'needs-sync'}" onclick="wcToggleAutoAdjust()" title="Auto-shift missed unchecked lectures into upcoming days">
              ${wc.autoAdjust ? '⇄ Auto-Adjust ON' : 'Fixed Plan'}
            </button>
          </div>
          <h2>❄️ Winter Backlog Checklist</h2>
          <p class="small">
            <b>Dec 25 Holiday = 4 lec!</b> Miss a day? Unchecked lectures automatically roll forward into upcoming days when Auto-Adjust is ON.
          </p>
        </div>
      </div>

      <div class="wc-hero-controls">
        <div class="wc-pace-switch" role="group" aria-label="Chemical Bonding pace">
          <span class="small">Bonding:</span>
          <button type="button" class="${wc.bondMins === 75 ? 'active' : ''}" onclick="wcSetBondPace(75)">1h15m</button>
          <button type="button" class="${wc.bondMins === 90 ? 'active' : ''}" onclick="wcSetBondPace(90)">1h30m</button>
        </div>
        <div class="wc-action-row">
          <button type="button" class="sm" onclick="wcCopySummary()">Copy</button>
          <button type="button" class="sm" onclick="wcPrint()">Print</button>
          <button type="button" class="sm danger" id="wcResetBtn" onclick="wcResetChecklist()">${wcResetArmed ? 'Confirm?' : 'Reset'}</button>
        </div>
      </div>
    </div>

    <!-- 4-TILE DUAL-TONE PROGRESS CARDS -->
    <div class="wc-stats-grid">
      <div class="wc-stat-card rot">
        <div class="wc-stat-top">
          <span class="wc-stat-ico rot" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          </span>
          <b class="mono">${st.rotDone}/${st.rotTotal}</b>
        </div>
        <div class="wc-stat-label">Rotation (Lec 4–16)</div>
        <div class="wc-bar rot"><i style="width:${Math.round((st.rotDone / st.rotTotal) * 100)}%"></i></div>
        <div class="wc-stat-foot mono">${st.rotRemMins === 0 ? 'All 1–16 done ✓' : `${wcFmtMins(st.rotRemMins)} · by Dec 30`}</div>
      </div>

      <div class="wc-stat-card bond">
        <div class="wc-stat-top">
          <span class="wc-stat-ico bond" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>
          </span>
          <b class="mono">${st.bondDone}/${st.bondTotal}</b>
        </div>
        <div class="wc-stat-label">Chem. Bonding</div>
        <div class="wc-bar bond"><i style="width:${Math.round((st.bondDone / st.bondTotal) * 100)}%"></i></div>
        <div class="wc-stat-foot mono">${st.bondRemMins === 0 ? 'All 22 done ✓' : `${wcFmtMins(st.bondRemMins)} · by Jan 2`}</div>
      </div>

      <div class="wc-stat-card live">
        <div class="wc-stat-top">
          <span class="wc-stat-ico live" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
          </span>
          <b class="mono">${st.liveDone}/${st.liveTotal}</b>
        </div>
        <div class="wc-stat-label">Live PW &amp; Rev</div>
        <div class="wc-bar ok"><i style="width:${Math.round((st.liveDone / Math.max(1, st.liveTotal)) * 100)}%"></i></div>
        <div class="wc-stat-foot">Zero new backlog goal</div>
      </div>

      <div class="wc-stat-card park">
        <div class="wc-stat-top">
          <span class="wc-stat-ico park" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
          </span>
          <b class="mono">${st.parkDone}/${st.parkTotal}</b>
        </div>
        <div class="wc-stat-label">Parked (Sun Jan 3)</div>
        <div class="wc-bar park"><i style="width:${Math.round((st.parkDone / Math.max(1, st.parkTotal)) * 100)}%"></i></div>
        <div class="wc-stat-foot">Units (3) + Solids (2)</div>
      </div>
    </div>

    <!-- QUICK DAY-JUMP STRIP -->
    <div class="wc-day-strip-wrap">
      <div class="wc-day-strip" role="navigation" aria-label="Jump to date">
        ${dayStripHtml}
      </div>
    </div>

    <!-- COLLAPSIBLE VISUAL TIMELINE RHYTHM -->
    <details class="wc-rhythm-panel">
      <summary>
        <span>⏱ Holiday Daily Timeline (Mon–Fri · fits 4:00–8:30 PM PW Live)</span>
        <span class="wc-chev">▾</span>
      </summary>
      <div class="wc-timeline">
        <div class="wc-tl-item rot"><span class="mono">7:00 – 8:45 AM</span><b>Rotation Lec A</b><small>1h45m</small></div>
        <div class="wc-tl-item rot"><span class="mono">9:05 – 10:50 AM</span><b>Rotation Lec B</b><small>1h45m</small></div>
        <div class="wc-tl-item bond"><span class="mono">11:15 – 12:45 PM</span><b>Bonding Lec A</b><small>${bLabel}</small></div>
        <div class="wc-tl-item bond"><span class="mono">1:45 – 3:15 PM</span><b>Bonding Lec B</b><small>${bLabel}</small></div>
        <div class="wc-tl-item live"><span class="mono">4:00 – 8:30 PM</span><b>Live PW Arjuna</b><small>Both slots</small></div>
        <div class="wc-tl-item rev"><span class="mono">9:15 – 10:15 PM</span><b>Live Notes Rev</b><small>1h recall</small></div>
      </div>
    </details>

    <!-- FILTER BAR -->
    <div class="wc-filters">
      <div class="wc-phase-pills">
        <button type="button" class="${wcPhaseFilter === 'today' ? 'active' : ''}" onclick="wcSetPhase('today')">Today</button>
        <button type="button" class="${wcPhaseFilter === 'all' ? 'active' : ''}" onclick="wcSetPhase('all')">All Days</button>
        <button type="button" class="${wcPhaseFilter === 'warmup' ? 'active' : ''}" onclick="wcSetPhase('warmup')">Warm-Up</button>
        <button type="button" class="${wcPhaseFilter === 'holiday' ? 'active' : ''}" onclick="wcSetPhase('holiday')">Holiday (27–2)</button>
        <button type="button" class="${wcPhaseFilter === 'after' ? 'active' : ''}" onclick="wcSetPhase('after')">Sun Jan 3</button>
      </div>
      <div class="row" style="gap:8px;flex-wrap:nowrap">
        <select class="wc-cat-select" onchange="wcSetCat(this.value)" aria-label="Filter tasks">
          <option value="all" ${wcCatFilter === 'all' ? 'selected' : ''}>All tasks</option>
          <option value="rotation" ${wcCatFilter === 'rotation' ? 'selected' : ''}>Rotation only</option>
          <option value="bonding" ${wcCatFilter === 'bonding' ? 'selected' : ''}>Bonding only</option>
          <option value="live" ${wcCatFilter === 'live' ? 'selected' : ''}>Live &amp; Rev</option>
          <option value="parked" ${wcCatFilter === 'parked' ? 'selected' : ''}>Parked only</option>
        </select>
        <label class="wc-hide-toggle">
          <input type="checkbox" ${wcHideDone ? 'checked' : ''} onchange="wcSetHideDone(this.checked)">
          <span>Hide done</span>
        </label>
      </div>
    </div>

    ${autoAdjustBanner}

    <!-- DAY CARDS -->
    <div class="wc-days-list">
      ${daysHtml || '<div class="empty">🎉 All matching tasks are completed!</div>'}
    </div>

    <div class="wc-foot-note">
      <span>⇄ Two-way auto-sync active: ticking here updates <b>Backlog Manager</b>, <b>Home Progress</b> &amp; <b>Firebase RTDB</b> (and unchecking restores cleanly).</span>
      <span class="mono">${st.syncedCount} synced</span>
    </div>
  `;
}
