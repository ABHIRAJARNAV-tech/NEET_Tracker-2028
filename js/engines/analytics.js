// Mastery, NEET Readiness Index & Intelligence Warnings Engine
import { NEET_SYLLABUS, SUBJECTS } from '../data/syllabus.js';
import { getBacklogPlan, getSpacedRepetitions } from './planner.js';
import { today } from '../core/utils.js';

export function computeChapterMastery(chapter, prog = {}) {
  const targetLec = Math.max(1, chapter.targetLectures || 1);
  const lecRatio = Math.min(1, (Number(prog.lecturesDone) || 0) / targetLec);
  const ncertScore = Math.min(1, (Number(prog.ncertReads) || 0) / 2); // 2x NCERT reads = full 100%
  const dppScore = prog.dppDone ? 1 : 0;
  const pyqA = Number(prog.pyqAttempted) || 0;
  const pyqC = Number(prog.pyqCorrect) || 0;
  const pyqAcc = pyqA > 0 ? pyqC / pyqA : 0;
  const pyqVol = Math.min(1, pyqA / 40);
  const pyqScore = pyqA > 0 ? pyqAcc * 0.65 + pyqVol * 0.35 : 0;

  return Math.round(lecRatio * 25 + ncertScore * 25 + dppScore * 20 + pyqScore * 30);
}

export function getSubjectStats(state) {
  return SUBJECTS.map(sub => {
    const chapters = NEET_SYLLABUS.filter(c => c.subject === sub.id);
    let masterySum = 0;
    let startedCount = 0;
    let masteredCount = 0;
    let pyqA = 0;
    let pyqC = 0;

    chapters.forEach(ch => {
      const p = state.chapterProgress?.[ch.id] || {};
      const m = computeChapterMastery(ch, p);
      masterySum += m;
      if ((p.lecturesDone || 0) > 0 || (p.ncertReads || 0) > 0 || (p.pyqAttempted || 0) > 0) startedCount++;
      if (m >= 75) masteredCount++;
      pyqA += Number(p.pyqAttempted) || 0;
      pyqC += Number(p.pyqCorrect) || 0;
    });

    // Also include practice logs accuracy
    const pracLogs = (state.practice || []).filter(p => p.subject === sub.id);
    const pracA = pracLogs.reduce((s, p) => s + (Number(p.attempted) || 0), 0);
    const pracC = pracLogs.reduce((s, p) => s + (Number(p.correct) || 0), 0);

    const totalA = pyqA + pracA;
    const totalC = pyqC + pracC;

    return {
      ...sub,
      chapterCount: chapters.length,
      startedCount,
      masteredCount,
      avgMastery: chapters.length ? Math.round(masterySum / chapters.length) : 0,
      accuracy: totalA > 0 ? Math.round((totalC / totalA) * 100) : 0,
      totalQuestions: totalA
    };
  });
}

export function getMockSummary(state) {
  const mocks = (state.mocks || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const totals = mocks.map(m => (Number(m.phy) || 0) + (Number(m.chem) || 0) + (Number(m.bot) || 0) + (Number(m.zoo) || 0));
  const latest = mocks.length ? { ...mocks[mocks.length - 1], total: totals[totals.length - 1] } : null;
  const best = totals.length ? Math.max(...totals) : 0;
  const avg = totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0;
  const target = Number(state.targetScore) || 660;
  const delta = latest ? latest.total - target : 0;
  return { mocks, totals, latest, best, avg, target, delta };
}

export function computeReadiness(state) {
  const subStats = getSubjectStats(state);
  const syllabusMastery = subStats.reduce((s, x) => s + x.avgMastery, 0) / subStats.length;

  const mockSum = getMockSummary(state);
  const mockRatio = mockSum.latest ? Math.min(100, Math.round((mockSum.latest.total / 720) * 100)) : syllabusMastery;

  const t = today();
  const reps = getSpacedRepetitions(state).filter(r => r.date <= t);
  const revAdherence = reps.length ? Math.round((reps.filter(r => r.done).length / reps.length) * 100) : 100;

  const backlog = getBacklogPlan(state);
  const backlogPenalty = Math.min(25, Math.round(backlog.totalPending * 0.9));

  const raw = Math.round(syllabusMastery * 0.38 + mockRatio * 0.37 + revAdherence * 0.25 - backlogPenalty * 0.5);
  const score = Math.max(0, Math.min(100, raw));

  const alerts = [];
  if (backlog.totalPending > 0) {
    alerts.push({
      level: backlog.totalPending >= 10 ? 'warn' : 'info',
      title: `${backlog.totalPending} pending backlog lectures`,
      detail: `At ${backlog.perDay}/day, backlog clears by ${backlog.projectedClearDate}.`
    });
  }
  const overdueRev = reps.filter(r => !r.done && r.date < t).length;
  if (overdueRev > 0) {
    alerts.push({
      level: 'warn',
      title: `${overdueRev} overdue spaced-repetition checks`,
      detail: 'Clear D+1 / D+3 checkpoints before starting new syllabus chapters.'
    });
  }
  const weakest = subStats.slice().sort((a, b) => a.avgMastery - b.avgMastery)[0];
  if (weakest) {
    alerts.push({
      level: 'info',
      title: `Lowest syllabus mastery: ${weakest.label} (${weakest.avgMastery}%)`,
      detail: `${weakest.masteredCount}/${weakest.chapterCount} chapters at >=75% mastery.`
    });
  }
  if (mockSum.latest && mockSum.delta < 0) {
    alerts.push({
      level: 'info',
      title: `${Math.abs(mockSum.delta)} marks below ${mockSum.target}/720 target`,
      detail: `Latest mock (${mockSum.latest.title}): ${mockSum.latest.total}/720.`
    });
  }

  return {
    score,
    syllabusMastery: Math.round(syllabusMastery),
    revAdherence,
    subStats,
    mockSum,
    backlog,
    alerts
  };
}
