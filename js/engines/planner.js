// Spaced Repetition (D+1/D+3/D+7/D+14), 1-Slot Queue, Backlog Pacing & Daily Action Engine
import { addDays, today } from '../core/utils.js';

const INTERVALS = [
  { key: 'D1', offset: 1, label: 'D+1 Active Recall' },
  { key: 'D3', offset: 3, label: 'D+3 Rapid Review' },
  { key: 'D7', offset: 7, label: 'D+7 PYQ Check' },
  { key: 'D14', offset: 14, label: 'D+14 Consolidation' }
];

const MODE_LABELS = {
  rev_prac: 'Revision + Question Practice',
  rev_only: 'NCERT & Notes Revision',
  prac_new: 'MCQ Sprint (Next Queue Chapter)',
  mock: 'Full-Length Mock & Error Analysis'
};

export function formatSlotMode(mode) {
  return MODE_LABELS[mode] || 'Study Slot';
}

export function getSpacedRepetitions(state) {
  const items = [];
  (state.classes || []).forEach(c => {
    if (!c.date || c.status !== 'completed') return;
    if (c.sourceType === 'imported' || String(c.id || '').startsWith('pdf-')) return;
    INTERVALS.forEach(iv => {
      const dueDate = addDays(c.date, iv.offset);
      const checkKey = `${c.id}|${iv.key}`;
      items.push({
        id: checkKey,
        classId: c.id,
        date: dueDate,
        subject: c.subject,
        chapter: c.chapter,
        topic: c.topic || `Lec ${c.lectureNo || ''}`,
        intervalKey: iv.key,
        label: iv.label,
        done: Boolean(state.revisionChecks?.[checkKey])
      });
    });
  });
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

export function getOneSlotSchedule(state, endDateStr) {
  const start = state.oneSlotStartDate || today();
  const end = endDateStr || addDays(today(), 45);
  const counters = { Physics: 0, Chemistry: 0, Botany: 0, Zoology: 0 };
  const rows = [];

  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 240) {
    guard++;
    const dow = new Date(cursor + 'T00:00:00').getDay();
    const dayCfg = state.weeklySchedule?.[dow];
    if (dayCfg && dayCfg.slot1 && dayCfg.slot1 !== 'None') {
      const subj = dayCfg.slot1;
      const queue = state.oneSlotQueues?.[subj] || [];
      if (queue.length) {
        const idx = counters[subj] % queue.length;
        const cycle = Math.floor(counters[subj] / queue.length) + 1;
        counters[subj]++;
        const chapter = queue[idx];
        const key = `${cursor}|${subj}`;
        rows.push({
          key,
          date: cursor,
          subject: subj,
          chapter,
          modeLabel: formatSlotMode(dayCfg.slotMode),
          cycle,
          orderIndex: idx + 1,
          totalInQueue: queue.length,
          done: Boolean(state.oneSlotDone?.[key])
        });
      }
    }
    cursor = addDays(cursor, 1);
  }
  return rows;
}

export function getBacklogPlan(state) {
  const pending = (state.backlogs || [])
    .filter(b => (Number(b.pendingLectures) || 0) > 0)
    .slice()
    .sort((a, b) => {
      const prio = { High: 0, Medium: 1, Low: 2 };
      return (prio[a.priority] ?? 1) - (prio[b.priority] ?? 1);
    });

  const totalPending = pending.reduce((sum, b) => sum + (Number(b.pendingLectures) || 0), 0);
  const mode = state.backlogMode || 'daily';
  const deadline = state.backlogDeadline || '2026-12-31';

  let perDay = Math.max(1, Number(state.backlogDailyTarget) || 2);
  let daysNeeded = totalPending ? Math.ceil(totalPending / perDay) : 0;
  let projectedClearDate = daysNeeded ? addDays(today(), daysNeeded - 1) : today();

  if (mode === 'deadline' && totalPending > 0) {
    const tDate = new Date(today() + 'T00:00:00');
    const dDate = new Date(deadline + 'T00:00:00');
    const availDays = Math.max(1, Math.ceil((dDate - tDate) / 86400000) + 1);
    perDay = Math.max(1, Math.ceil(totalPending / availDays));
    daysNeeded = Math.ceil(totalPending / perDay);
    projectedClearDate = deadline;
  }

  const dailyAllocations = [];
  let remainingToday = perDay;
  for (const item of pending) {
    if (remainingToday <= 0) break;
    const take = Math.min(remainingToday, Number(item.pendingLectures) || 0);
    if (take > 0) {
      dailyAllocations.push({ ...item, todayTarget: take });
      remainingToday -= take;
    }
  }

  return {
    mode,
    deadline,
    totalPending,
    perDay,
    daysNeeded,
    projectedClearDate,
    dailyAllocations
  };
}

export function getExecutionBreakdown(state) {
  const t = today();
  const pendingCls = (state.classes || []).filter(c => c.status !== 'completed' && c.date <= t).length;
  const completedToday = (state.classes || []).filter(c => c.status === 'completed' && c.date === t && c.sourceType !== 'imported').length;
  const lecDone = completedToday;
  const lecTotal = pendingCls + completedToday;

  const dueReps = getSpacedRepetitions(state).filter(r => r.date <= t);
  const slotToday = getOneSlotSchedule(state, t).filter(s => s.date === t);
  const revDone = dueReps.filter(r => r.done).length + slotToday.filter(s => s.done).length;
  const revTotal = dueReps.length + slotToday.length;

  const bklDone = (state.backlogDoneLog || []).filter(x => x.date === t).length;
  const bklPending = getBacklogPlan(state).dailyAllocations.length;
  const bklTotal = bklDone + bklPending;

  const totalDone = lecDone + revDone + bklDone;
  const totalCount = lecTotal + revTotal + bklTotal;
  const pct = (d, tot) => (tot ? Math.min(100, Math.round((d / tot) * 100)) : 0);

  return {
    lecDone, lecTotal, lecPct: pct(lecDone, lecTotal),
    revDone, revTotal, revPct: pct(revDone, revTotal),
    bklDone, bklTotal, bklPct: pct(bklDone, bklTotal),
    totalDone, totalCount, overallPct: pct(totalDone, totalCount)
  };
}

export function getDailyActionQueue(state) {
  const t = today();
  const actions = [];

  // 1. Pending Classes Due Today or Earlier
  (state.classes || [])
    .filter(c => c.status !== 'completed' && c.date <= t)
    .forEach(c => {
      actions.push({
        type: 'class',
        id: c.id,
        date: c.date,
        subject: c.subject,
        title: `${c.chapter} (Lec ${c.lectureNo || '—'})`,
        subtitle: c.topic || 'Scheduled lecture',
        overdue: c.date < t,
        done: false
      });
    });

  // 2. Spaced Repetition Due Today or Overdue
  getSpacedRepetitions(state)
    .filter(r => !r.done && r.date <= t)
    .slice(0, 8)
    .forEach(r => {
      actions.push({
        type: 'revision',
        id: r.id,
        date: r.date,
        subject: r.subject,
        title: `${r.chapter} · ${r.label}`,
        subtitle: r.topic,
        overdue: r.date < t,
        done: r.done
      });
    });

  // 3. Today's 1-Slot Revision
  getOneSlotSchedule(state, t)
    .filter(s => s.date === t && !s.done)
    .forEach(s => {
      actions.push({
        type: 'oneslot',
        id: s.key,
        date: s.date,
        subject: s.subject,
        title: `1-Slot: ${s.chapter}`,
        subtitle: `${s.modeLabel} · Cycle ${s.cycle}`,
        overdue: false,
        done: s.done
      });
    });

  // 4. Smart Backlog Allocation
  getBacklogPlan(state).dailyAllocations.forEach(b => {
    actions.push({
      type: 'backlog',
      id: b.id,
      date: t,
      subject: b.subject,
      title: `Backlog: ${b.chapter}`,
      subtitle: `Clear ${b.todayTarget} lecture(s) today (${b.pendingLectures} left · ${b.priority})`,
      overdue: false,
      done: false
    });
  });

  return actions;
}
