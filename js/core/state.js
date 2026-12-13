// Reactive Local-First State Store + Legacy Migrator + Firebase Cloud Sync
import { createBlankState, createSampleState, defaultWeeklySchedule } from '../data/syllabus.js';
import { buildStateFromLegacy } from '../data/legacyMigrator.js';
import { addDays, today } from './utils.js';
import { pushStateToCloud } from './firebaseSync.js';

const STORAGE_KEY = 'neet_os_antigravity_v1';
let state = loadInitialState();
const listeners = new Set();

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return normalizeState(JSON.parse(raw));
    }
  } catch {}
  // First load: migrate all data from the original NEET Tracker automatically
  return normalizeState(buildStateFromLegacy(null));
}

export function normalizeState(raw) {
  const base = createBlankState(today());
  const merged = { ...base, ...(raw || {}) };
  merged.currentChapters = { ...base.currentChapters, ...(raw?.currentChapters || {}) };
  merged.chapterProgress = raw?.chapterProgress || {};
  merged.classes = Array.isArray(raw?.classes) ? raw.classes : [];
  merged.backlogs = Array.isArray(raw?.backlogs) ? raw.backlogs : [];
  merged.backlogDoneLog = Array.isArray(raw?.backlogDoneLog) ? raw.backlogDoneLog : [];
  merged.practice = Array.isArray(raw?.practice) ? raw.practice : [];
  merged.mocks = Array.isArray(raw?.mocks) ? raw.mocks : [];
  merged.mistakes = Array.isArray(raw?.mistakes) ? raw.mistakes : [];
  merged.oneSlotQueues = { ...base.oneSlotQueues, ...(raw?.oneSlotQueues || {}) };
  merged.oneSlotDone = raw?.oneSlotDone || {};
  merged.weeklySchedule = raw?.weeklySchedule || defaultWeeklySchedule();
  merged.revisionChecks = raw?.revisionChecks || {};
  merged.studyLogs = raw?.studyLogs || {};
  merged._ts = Number(raw?._ts) || Date.now();
  return merged;
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function persistState(skipRender = false, { skipCloud = false } = {}) {
  state._ts = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
  document.documentElement.dataset.theme = state.theme || 'obsidian';
  if (!skipCloud) {
    pushStateToCloud(state);
  }
  if (!skipRender) {
    listeners.forEach(fn => fn(state));
  }
}

export function mutateState(mutator, { skipRender = false } = {}) {
  mutator(state);
  persistState(skipRender);
}

export function applyCloudSnapshot(cloudObj) {
  state = normalizeState(cloudObj);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
  document.documentElement.dataset.theme = state.theme || 'obsidian';
  listeners.forEach(fn => fn(state));
}

export function importLegacyTrackerData(legacyCloudObj = null, { skipCloud = false } = {}) {
  const preserve = {
    theme: state.theme,
    targetScore: state.targetScore
  };
  state = normalizeState(buildStateFromLegacy(legacyCloudObj, preserve));
  persistState(false, { skipCloud });
}

export function applyTheme(themeId) {
  mutateState(s => {
    s.theme = themeId;
  });
}

export function switchWorkspaceMode(mode) {
  const t = today();
  const prevTheme = state.theme || 'obsidian';
  const prevExam = state.examDate;
  const prevTarget = state.targetScore;
  const prevGoal = state.dailyGoalHours;

  if (mode === 'blank') state = createBlankState(t);
  else if (mode === 'legacy') state = buildStateFromLegacy(null, { theme: prevTheme, targetScore: prevTarget });
  else state = createSampleState(t, addDays);

  state.theme = prevTheme;
  if (mode !== 'legacy') {
    if (prevExam) state.examDate = prevExam;
    if (prevTarget) state.targetScore = prevTarget;
    if (prevGoal) state.dailyGoalHours = prevGoal;
  }
  persistState(false);
}

export function logStudySession(dateStr, subject, hours) {
  const h = Number(hours);
  if (!isFinite(h) || h <= 0) return;
  mutateState(s => {
    if (!s.studyLogs[dateStr] || typeof s.studyLogs[dateStr] !== 'object') {
      s.studyLogs[dateStr] = typeof s.studyLogs[dateStr] === 'number' ? { General: s.studyLogs[dateStr] } : {};
    }
    const prev = Number(s.studyLogs[dateStr][subject]) || 0;
    s.studyLogs[dateStr][subject] = +(prev + h).toFixed(2);
  });
}

export function totalHoursForDate(dateStr) {
  const dayLog = state.studyLogs?.[dateStr];
  if (!dayLog) return 0;
  if (typeof dayLog === 'number') return dayLog;
  return Object.values(dayLog).reduce((sum, v) => sum + (Number(v) || 0), 0);
}

export function exportBackupJSON() {
  const payload = JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `neet_os_antigravity_${today()}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 300);
}

export function restoreBackupJSON(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON backup file');
  }
  if (parsed.oneSlotWeeklyPlan || parsed.twoSlotQueues || parsed.neet2028Date) {
    // Also supports restoring backups exported from the old tracker!
    importLegacyTrackerData(parsed);
    return;
  }
  if (!parsed.weeklySchedule) {
    throw new Error('Invalid NEET OS backup file');
  }
  state = normalizeState(parsed);
  persistState(false);
}

export function exportClassesCSV() {
  const rows = ['subject,chapter,lectureNo,date,durationMin,topic,status'];
  state.classes.forEach(c => {
    rows.push(
      [c.subject, c.chapter, c.lectureNo, c.date, c.durationMin, c.topic, c.status]
        .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
  });
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `neet_os_classes_${today()}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 300);
}
