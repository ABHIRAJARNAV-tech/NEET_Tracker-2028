// Pure server-side analytics engine for NEET Tracker 2028

const SUBJECTS = ['Botany', 'Zoology', 'Chemistry', 'Physics'];

function toDateKey(dateObj) {
  const y = dateObj.getUTCFullYear();
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sumStudyEntryHours(entry) {
  if (typeof entry === 'number') return Number.isFinite(entry) && entry > 0 ? entry : 0;
  if (entry && typeof entry === 'object') {
    let sum = 0;
    for (const v of Object.values(entry)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) sum += n;
    }
    return sum;
  }
  return 0;
}

export function computeAnalytics(state, nowInput = new Date()) {
  const s = state && typeof state === 'object' ? state : {};
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const todayKey = toDateKey(now);

  // Countdown
  const examDateStr = typeof s.neet2028Date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.neet2028Date)
    ? s.neet2028Date
    : '2028-05-07';
  const examMs = Date.parse(`${examDateStr}T00:00:00Z`);
  const todayMs = Date.parse(`${todayKey}T00:00:00Z`);
  const daysLeft = Math.max(0, Math.round((examMs - todayMs) / 86400000));
  const weeksLeft = +(daysLeft / 7).toFixed(1);

  // Study hours & streak
  const dailyGoalHours = Math.max(1, Number(s.dailyGoalHours) || 8);
  const streakMinHours = Math.max(0.25, Number(s.streakMinHours) || 1);
  const logs = s.studyLogs && typeof s.studyLogs === 'object' ? s.studyLogs : {};

  let totalHours = 0;
  const qualifiedDates = [];
  for (const [dateKey, entry] of Object.entries(logs)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
    const hrs = sumStudyEntryHours(entry);
    totalHours += hrs;
    if (hrs >= streakMinHours) qualifiedDates.push(dateKey);
  }
  const qualifiedSet = new Set(qualifiedDates);
  const todayHours = +sumStudyEntryHours(logs[todayKey]).toFixed(2);
  const goalProgressPct = Math.min(100, Math.round((todayHours / dailyGoalHours) * 100));

  // Current streak (allows today to be in progress if yesterday qualified)
  let currentStreak = 0;
  const cursor = new Date(`${todayKey}T12:00:00Z`);
  if (!qualifiedSet.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (qualifiedSet.has(toDateKey(cursor))) {
    currentStreak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  // Best streak
  let bestStreak = 0;
  const sortedDates = [...qualifiedSet].sort();
  let run = 0;
  let prevMs = null;
  for (const dk of sortedDates) {
    const ms = Date.parse(`${dk}T00:00:00Z`);
    if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevMs = ms;
  }

  // Last 7 days trend
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(`${todayKey}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - i);
    const dk = toDateKey(d);
    last7Days.push({ date: dk, hours: +sumStudyEntryHours(logs[dk]).toFixed(2) });
  }

  // Subject breakdown (classes + chapterTracker)
  const classes = Array.isArray(s.classes) ? s.classes : [];
  const tracker = s.chapterTracker && typeof s.chapterTracker === 'object' ? s.chapterTracker : {};
  const subjectBreakdown = SUBJECTS.map(subject => {
    const subClasses = classes.filter(c => c && c.subject === subject);
    const completed = subClasses.filter(c => c.status === 'completed').length;
    const trackedEntries = Object.entries(tracker).filter(([k]) => k.startsWith(`${subject}||`));
    let ncertReadsTotal = 0;
    let shortNotesCount = 0;
    for (const [, val] of trackedEntries) {
      if (!val || typeof val !== 'object') continue;
      const reads = val.ncertReads !== undefined ? Number(val.ncertReads) : (val.ncert ? 1 : 0);
      ncertReadsTotal += Number.isFinite(reads) && reads > 0 ? reads : 0;
      if (val.shortNotes) shortNotesCount += 1;
    }
    return {
      subject,
      totalLectures: subClasses.length,
      completedLectures: completed,
      completionPct: subClasses.length ? Math.round((completed / subClasses.length) * 100) : 0,
      trackedChapters: trackedEntries.length,
      ncertReadsTotal,
      shortNotesCount
    };
  });

  // Mock test summary
  const mocks = (Array.isArray(s.mockTests) ? s.mockTests : [])
    .filter(m => m && typeof m === 'object')
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const mockCount = mocks.length;
  const mockTotals = mocks.map(m => Number(m.total) || 0);
  const latestMock = mockCount ? mocks[mockCount - 1] : null;
  const prevMock = mockCount >= 2 ? mocks[mockCount - 2] : null;
  const mockAvg = mockCount ? Math.round(mockTotals.reduce((a, b) => a + b, 0) / mockCount) : 0;
  const mockBest = mockCount ? Math.max(...mockTotals) : 0;
  const mockDelta = latestMock && prevMock ? Math.round((Number(latestMock.total) || 0) - (Number(prevMock.total) || 0)) : 0;

  const avgField = field => mockCount
    ? Math.round(mocks.reduce((acc, m) => acc + (Number(m[field]) || 0), 0) / mockCount)
    : 0;

  // Backlogs
  const backlogs = Array.isArray(s.backlogs) ? s.backlogs : [];
  const pendingBacklogs = backlogs.filter(b => b && !b.done && b.status !== 'completed').length;

  // Practice
  const practice = Array.isArray(s.practice) ? s.practice : [];
  let questionsAttempted = 0;
  let questionsCorrect = 0;
  for (const p of practice) {
    if (!p || typeof p !== 'object') continue;
    questionsAttempted += Math.max(0, Number(p.attempted ?? p.questions ?? p.total) || 0);
    questionsCorrect += Math.max(0, Number(p.correct) || 0);
  }
  const accuracyPct = questionsAttempted > 0 ? Math.min(100, Math.round((questionsCorrect / questionsAttempted) * 100)) : 0;

  // Actionable study recommendations
  const recommendations = [];
  if (todayHours < dailyGoalHours) {
    recommendations.push(`Log ${(dailyGoalHours - todayHours).toFixed(1)}h more today to hit your ${dailyGoalHours}h daily goal.`);
  }
  if (pendingBacklogs > 0) {
    recommendations.push(`Clear ${Math.min(3, pendingBacklogs)} pending backlog item${pendingBacklogs === 1 ? '' : 's'} to stay on schedule.`);
  }
  const lowestSub = [...subjectBreakdown]
    .filter(x => x.totalLectures > 0)
    .sort((a, b) => a.completionPct - b.completionPct)[0];
  if (lowestSub && lowestSub.completionPct < 80) {
    recommendations.push(`${lowestSub.subject} is at ${lowestSub.completionPct}% lecture completion — prioritize it next.`);
  }
  if (mockCount === 0) {
    recommendations.push('Log your first mock test score (/720) to unlock score trend analytics.');
  } else if (latestMock && mockDelta < 0) {
    recommendations.push(`Latest mock dipped by ${Math.abs(mockDelta)} marks — review mistakes in your Mistake Vault.`);
  }
  if (!recommendations.length) {
    recommendations.push('Strong momentum! Keep your streak alive with a timed NCERT revision block.');
  }

  return {
    generatedAt: now.toISOString(),
    examDate: examDateStr,
    daysLeft,
    weeksLeft,
    study: {
      totalHours: +totalHours.toFixed(2),
      todayHours,
      dailyGoalHours,
      goalProgressPct,
      streakMinHours,
      currentStreak,
      bestStreak,
      last7Days
    },
    subjects: subjectBreakdown,
    mocks: {
      count: mockCount,
      latestScore: latestMock ? Number(latestMock.total) || 0 : null,
      latestName: latestMock ? latestMock.name || '' : null,
      averageScore: mockAvg,
      bestScore: mockBest,
      trendDelta: mockDelta,
      subjectAverages: {
        Botany: avgField('bot'),
        Zoology: avgField('zoo'),
        Chemistry: avgField('chem'),
        Physics: avgField('phy')
      }
    },
    backlogs: {
      total: backlogs.length,
      pending: pendingBacklogs,
      completed: Math.max(0, backlogs.length - pendingBacklogs)
    },
    practice: {
      entries: practice.length,
      questionsAttempted,
      questionsCorrect,
      accuracyPct
    },
    recommendations
  };
}
