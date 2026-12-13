// Migrates all data from the original NEET Tracker (local seed or live Firebase `neet_os_state`)
import { LEGACY_281, LEGACY_EXTRA_SEED } from './legacySeed.js';
import { NEET_SYLLABUS, createBlankState } from './syllabus.js';
import { today } from '../core/utils.js';

const CHAPTER_ALIASES = {
  'basic maths': 'phy-math',
  'vectors': 'phy-math',
  'units and dimension': 'phy-units',
  'unit and measurement': 'phy-units',
  'units and measurements': 'phy-units',
  'motion in a straight line': 'phy-1d',
  'motion in a plane': 'phy-2d',
  'laws of motion': 'phy-nlm',
  'work, energy and power': 'phy-wep',
  'centre of mass and system of particles': 'phy-rot',
  'rotational motion': 'phy-rot',
  'system of particles and rotational motion': 'phy-rot',
  'mechanical properties of solids': 'phy-solids',
  'thermal properties of solids': 'phy-thermal',
  'thermal properties of matter': 'phy-thermal',
  'some basic concepts of chemistry': 'chem-mole',
  'structure of atom': 'chem-atom',
  'periodic table': 'chem-per',
  'chemical bonding': 'chem-bond',
  'chemical bonding and molecular structure': 'chem-bond',
  'thermodynamics': 'chem-thermo',
  'redox reaction': 'chem-redox',
  'chemical equilibrium': 'chem-eq',
  'ionic equilibrium': 'chem-eq',
  'some basic principles and techniques (iupac naming)': 'chem-goc',
  'some basic principle & technique (isomerism)': 'chem-goc',
  'organic chemistry: basic principles & iupac': 'chem-goc',
  'the living world': 'bot-living',
  'biological classification': 'bot-bio',
  'morphology of flowering plants': 'bot-morph',
  'anatomy of flowering plants': 'bot-anat',
  'cell - the unit of life': 'bot-cell',
  'cell: the unit of life': 'bot-cell',
  'cell cycle and cell division': 'bot-cycle',
  'photosynthesis in higher plants': 'bot-photo',
  'respiration in plants': 'bot-resp',
  'animal kingdom': 'zoo-anim',
  'structural organisation in animal': 'zoo-struct',
  'structural organisation in animals': 'zoo-struct',
  'biomolecules': 'zoo-biomol',
  'breathing and exchange of gases': 'zoo-breath',
  'body fluids and circulation': 'zoo-body',
  'excretory products and their elimination': 'zoo-excr',
  'excretion and elimination': 'zoo-excr',
  'locomotion and movement': 'zoo-loco'
};

export function mapLegacyChapterId(subject, chapterName) {
  const key = String(chapterName || '').trim().toLowerCase();
  if (CHAPTER_ALIASES[key]) return CHAPTER_ALIASES[key];
  const direct = NEET_SYLLABUS.find(
    c => c.subject === subject && c.name.toLowerCase() === key
  );
  return direct ? direct.id : null;
}

export function parseDurationMin(dur) {
  if (typeof dur === 'number' && isFinite(dur)) return Math.max(10, Math.round(dur));
  const s = String(dur || '').toLowerCase();
  const hMatch = s.match(/(\d+)\s*h/);
  const mMatch = s.match(/(\d+)\s*m/);
  const mins = (hMatch ? Number(hMatch[1]) * 60 : 0) + (mMatch ? Number(mMatch[1]) : 0);
  return mins > 0 ? mins : 60;
}

function normalizeLegacyChapterName(name) {
  const s = String(name || '').trim();
  const low = s.toLowerCase();
  if (low === 'excretion and elimination') return 'Excretory Products and their Elimination';
  if (low.includes('basic principles') && low.includes('iupac')) {
    return 'Some Basic Principles and Techniques (IUPAC Naming)';
  }
  return s;
}

export function buildStateFromLegacy(rawCloudLegacy = null, preserve = {}) {
  const base = createBlankState(today());
  const src = rawCloudLegacy && typeof rawCloudLegacy === 'object' ? rawCloudLegacy : null;

  // Combine canonical 281 + extra seed, or prefer live RTDB classes merged with 281
  const classMap = new Map();
  const seedClasses = [...LEGACY_281, ...LEGACY_EXTRA_SEED.classes];
  const inputClasses = src && Array.isArray(src.classes) && src.classes.length ? src.classes : seedClasses;

  inputClasses.forEach((c, idx) => {
    const id = c.id || `leg-${idx}`;
    const chapter = normalizeLegacyChapterName(c.chapter);
    classMap.set(id, {
      id,
      subject: c.subject || 'Physics',
      chapter,
      lectureNo: String(c.lecture || c.lectureNo || ''),
      date: c.date || today(),
      durationMin: parseDurationMin(c.duration || c.durationMin),
      topic: String(c.topic || '').replace(/\|\|/g, '·'),
      status: c.status === 'pending' ? 'pending' : 'completed',
      sourceType: c.sourceType || (String(id).startsWith('pdf-') ? 'imported' : 'manual'),
      linkedDpp: null
    });
  });

  const classes = [...classMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  // Chapter progress aggregation
  const chapterProgress = {};
  classes.forEach(c => {
    if (c.status !== 'completed') return;
    const chId = mapLegacyChapterId(c.subject, c.chapter);
    if (!chId) return;
    chapterProgress[chId] = chapterProgress[chId] || { lecturesDone: 0, ncertReads: 0, dppDone: false, pyqAttempted: 0, pyqCorrect: 0 };
    chapterProgress[chId].lecturesDone += 1;
  });

  // Legacy chapterTracker (PYQs + NCERT checkbox)
  const rawTracker = (src && src.chapterTracker) || {};
  Object.entries(rawTracker).forEach(([k, val]) => {
    const [subj, chap] = k.split('||');
    const chId = mapLegacyChapterId(subj, normalizeLegacyChapterName(chap));
    if (!chId || !val) return;
    const cur = chapterProgress[chId] = chapterProgress[chId] || { lecturesDone: 0, ncertReads: 0, dppDone: false, pyqAttempted: 0, pyqCorrect: 0 };
    cur.pyqAttempted = Math.max(cur.pyqAttempted, Number(val.pyqAttempted) || 0);
    cur.pyqCorrect = Math.max(cur.pyqCorrect, Number(val.pyqCorrect) || 0);
    if (val.ncert) cur.ncertReads = Math.max(cur.ncertReads, 1);
  });

  // Practice logs
  const rawPractice = (src && Array.isArray(src.practice) && src.practice.length) ? src.practice : LEGACY_EXTRA_SEED.practice;
  const practice = rawPractice.map((p, i) => {
    const chapter = normalizeLegacyChapterName(p.chapter);
    const chId = mapLegacyChapterId(p.subject, chapter);
    if (chId && String(p.source || '').toUpperCase() === 'DPP') {
      chapterProgress[chId] = chapterProgress[chId] || { lecturesDone: 0, ncertReads: 0, dppDone: false, pyqAttempted: 0, pyqCorrect: 0 };
      chapterProgress[chId].dppDone = true;
    }
    return {
      id: p.id || `p-${i}`,
      date: p.date || today(),
      subject: p.subject || 'Chemistry',
      chapter,
      source: p.source || 'DPP',
      attempted: Number(p.attempted) || 0,
      correct: Number(p.correct) || 0,
      notes: p.notes || ''
    };
  });

  // Backlogs
  const rawBacklogs = (src && Array.isArray(src.backlogs)) ? src.backlogs : LEGACY_EXTRA_SEED.backlogs;
  const backlogs = rawBacklogs.map((b, i) => ({
    id: b.id || `b-${i}`,
    subject: b.subject || 'Physics',
    chapter: normalizeLegacyChapterName(b.chapter),
    pendingLectures: Math.max(0, Number(b.count ?? b.pendingLectures) || 0),
    priority: b.priority || 'High',
    targetDate: b.target || b.targetDate || today()
  })).filter(b => b.pendingLectures > 0);

  // Weekly Schedule merge
  const slotPlan = (src && src.oneSlotWeeklyPlan) || LEGACY_EXTRA_SEED.oneSlotWeeklyPlan;
  const pwPlan = (src && src.pwClassWeeklyPlan) || LEGACY_EXTRA_SEED.pwClassWeeklyPlan;
  const weeklySchedule = {};
  for (let d = 0; d < 7; d++) {
    const sp = slotPlan[d] || { subject: 'None', mode: 'off' };
    const cls = (pwPlan[d] || []).filter(x => x && x !== 'None');
    weeklySchedule[d] = {
      slot1: sp.subject || 'None',
      slotMode: sp.mode === 'prac_same' ? 'prac_new' : (sp.mode === 'off' ? 'mock' : (sp.mode || 'rev_prac')),
      classes: cls
    };
  }

  // 1-Slot queues & checks
  const oneSlotQueues = (src && src.twoSlotQueues) || LEGACY_EXTRA_SEED.twoSlotQueues;
  const oneSlotDone = {};
  if (src && src.twoSlotChecks) {
    Object.entries(src.twoSlotChecks).forEach(([k, v]) => {
      if (v) oneSlotDone[k] = true;
    });
  }

  // Current chapters & spaced repetition checks
  const rawCurrent = (src && src.currentChapters) || LEGACY_EXTRA_SEED.currentChapters;
  const currentChapters = {
    Physics: normalizeLegacyChapterName(rawCurrent.Physics || ''),
    Chemistry: normalizeLegacyChapterName(rawCurrent.Chemistry || ''),
    Botany: normalizeLegacyChapterName(rawCurrent.Botany || ''),
    Zoology: normalizeLegacyChapterName(rawCurrent.Zoology || '')
  };

  const revisionChecks = {};
  const curItems = (src && Array.isArray(src.currentChapterItems)) ? src.currentChapterItems : LEGACY_EXTRA_SEED.currentChapterItems;
  curItems.forEach(it => {
    const cid = it.classId || it.id;
    if (it.checks && typeof it.checks === 'object') {
      Object.entries(it.checks).forEach(([ivKey, val]) => {
        if (val) revisionChecks[`${cid}|${ivKey}`] = true;
      });
    }
  });

  // Mock Tests & Mistake Vault
  const mocks = ((src && Array.isArray(src.mockTests)) ? src.mockTests : []).map((m, i) => ({
    id: m.id || `m-${i}`,
    date: m.date || today(),
    title: m.title || m.name || `Mock Test ${i + 1}`,
    phy: Number(m.phy ?? m.physics) || 0,
    chem: Number(m.chem ?? m.chemistry) || 0,
    bot: Number(m.bot ?? m.botany) || 0,
    zoo: Number(m.zoo ?? m.zoology) || 0,
    notes: m.notes || ''
  }));

  const mistakes = ((src && Array.isArray(src.mistakeVault)) ? src.mistakeVault : []).map((mv, i) => ({
    id: mv.id || `mv-${i}`,
    date: mv.date || today(),
    subject: mv.subject || 'Physics',
    chapter: normalizeLegacyChapterName(mv.chapter || 'General'),
    category: mv.category || 'Conceptual Gap',
    question: mv.question || '',
    fix: mv.fix || '',
    status: mv.status === 'resolved' ? 'resolved' : 'open'
  }));

  // Study Logs (convert scalar hours -> { General: hours } cleanly)
  const studyLogs = {};
  if (src && src.studyLogs && typeof src.studyLogs === 'object') {
    Object.entries(src.studyLogs).forEach(([ds, val]) => {
      if (typeof val === 'number') studyLogs[ds] = { General: val };
      else if (val && typeof val === 'object') studyLogs[ds] = val;
    });
  }

  return {
    ...base,
    mode: 'legacy',
    theme: preserve.theme || 'obsidian',
    examDate: (src && src.neet2028Date) || LEGACY_EXTRA_SEED.neet2028Date,
    targetScore: preserve.targetScore || 660,
    dailyGoalHours: (src && Number(src.dailyGoalHours)) || LEGACY_EXTRA_SEED.dailyGoalHours,
    currentChapters,
    chapterProgress,
    classes,
    backlogs,
    backlogMode: (src && src.backlogSettings && src.backlogSettings.mode) || 'daily',
    backlogDailyTarget: (src && src.backlogSettings && Number(src.backlogSettings.perDay)) || 3,
    backlogDeadline: (src && src.backlogSettings && src.backlogSettings.deadline) || '2026-12-31',
    backlogDoneLog: (src && Array.isArray(src.backlogCompletionLog)) ? src.backlogCompletionLog : [],
    pwClassesUntil: (src && src.classCalEnd) || '2027-02-03',
    practice,
    mocks,
    mistakes,
    oneSlotQueues,
    oneSlotStartDate: (src && src.oneSlotStartDate) || LEGACY_EXTRA_SEED.oneSlotStartDate,
    oneSlotDone,
    weeklySchedule,
    revisionChecks,
    studyLogs,
    _ts: Date.now()
  };
}
