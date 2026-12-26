// ── 5. 1-SLOT SCHEDULE, CURRENT CHAPTER & DAILY TASK ENGINES ──
function classesForDate(ds) {
  const ov = db && db.pwClassOverrides && Array.isArray(db.pwClassOverrides[ds]) ? db.pwClassOverrides[ds] : null;
  if (ov) {
    return ov
      .filter(s => s && s !== 'None')
      .map(s => [s, SUB_SLOT_CLASS[s] || 'chem']);
  }
  const endStr = getClassCalEnd();
  if (ds < CLASS_CAL_START || ds > endStr) return [];
  const dow = dateObj(ds).getDay();
  const plan = (db && db.pwClassWeeklyPlan) ? db.pwClassWeeklyPlan : buildDefaultPwClassWeeklyPlan();
  const rawSlots = plan[dow] || [];
  return rawSlots
    .filter(s => s && s !== 'None')
    .map(s => [s, SUB_SLOT_CLASS[s] || 'chem']);
}

function formatOneSlotModeLabel(subject, mode) {
  if (mode === 'rev_prac') return 'Revision + Question Practice';
  if (mode === 'rev_only') return 'Chapter Revision';
  if (mode === 'prac_same') return 'Question Practice (Same Chapter Studied)';
  if (mode === 'prac_new') return 'Question Practice (Next Queue Chapter)';
  return 'Full-Length Mock Test & Catch-up';
}

function planForOneSlotDay(dow) {
  const wp = (db && db.oneSlotWeeklyPlan) ? db.oneSlotWeeklyPlan : buildDefaultOneSlotWeeklyPlan();
  const cfg = wp[dow];
  if (!cfg || !cfg.subject || cfg.subject === 'None' || cfg.mode === 'off') return null;
  const isPracticeOnly = cfg.mode === 'prac_same';
  return {
    subject: cfg.subject,
    mode: cfg.mode,
    taskMode: formatOneSlotModeLabel(cfg.subject, cfg.mode),
    isPracticeOnly
  };
}

function generateOneSlotSchedule(toDate) {
  const out = [];
  const counters = { Botany: 0, Zoology: 0, Chemistry: 0, Physics: 0 };
  const lastStudied = {};
  SUBS.forEach(s => {
    const q = (db && db.twoSlotQueues && db.twoSlotQueues[s]) ? db.twoSlotQueues[s] : [];
    lastStudied[s] = {
      chapter: q[0] || `${s} Chapter 1`,
      cycle: 1,
      orderIndex: 1,
      totalInQueue: q.length || 1
    };
  });

  let cur = getSlotStart();
  const limit = toDate || plus(today() > getSlotStart() ? today() : getSlotStart(), 60);
  while (cur <= limit) {
    const dow = dateObj(cur).getDay();
    const plan = planForOneSlotDay(dow);
    if (plan) {
      const sub = plan.subject;
      const q = db.twoSlotQueues[sub] || [];
      if (q.length) {
        const overrideKey = `${cur}||${sub}`;
        const checkKey = `${cur}||${sub}`;
        const doneDate = db.twoSlotChecks?.[checkKey] || null;

        if (!plan.isPracticeOnly) {
          const count = counters[sub];
          const qIdx = count % q.length;
          const cycle = Math.floor(count / q.length) + 1;
          const chapter = db.twoSlotOverrides?.[overrideKey] || q[qIdx];
          lastStudied[sub] = { chapter, cycle, orderIndex: qIdx + 1, totalInQueue: q.length };
          out.push({
            type: 'oneslot',
            date: cur,
            subject: sub,
            taskMode: plan.taskMode,
            isPracticeOnly: false,
            chapter,
            cycle,
            orderIndex: qIdx + 1,
            totalInQueue: q.length,
            checkKey,
            done: !!doneDate,
            doneDate
          });
          counters[sub]++;
        } else {
          const prev = lastStudied[sub];
          const chapter = db.twoSlotOverrides?.[overrideKey] || prev.chapter;
          out.push({
            type: 'oneslot',
            date: cur,
            subject: sub,
            taskMode: plan.taskMode,
            isPracticeOnly: true,
            chapter,
            cycle: prev.cycle,
            orderIndex: prev.orderIndex,
            totalInQueue: q.length,
            checkKey,
            done: !!doneDate,
            doneDate
          });
        }
      }
    }
    cur = plus(cur, 1);
  }
  return out;
}

function toggleTwoSlotCheck(checkKey, checked) {
  if (!db.twoSlotChecks) db.twoSlotChecks = {};
  if (checked) {
    db.twoSlotChecks[checkKey] = today();
    showToast('✓ 1-Slot revision marked complete');
  } else {
    delete db.twoSlotChecks[checkKey];
  }
  saveDB();
}

function syncCurrentChaptersFromClassTracker(showNotice = false) {
  let changes = 0;
  SUBS.forEach(sub => {
    const manualClasses = (db.classes || [])
      .filter(c => c.sourceType === 'manual' && c.subject === sub && (c.chapter || '').trim())
      .sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(a.id).localeCompare(String(b.id)));

    if (!manualClasses.length) return;

    const distinctChaps = [];
    manualClasses.forEach(c => {
      const ch = c.chapter.trim();
      if (!distinctChaps.some(x => x.toLowerCase() === ch.toLowerCase())) {
        distinctChaps.push(ch);
      }
    });

    const latestChap = distinctChaps[distinctChaps.length - 1];
    const olderChaps = distinctChaps.slice(0, -1);

    const prevCur = (db.currentChapters[sub] || '').trim();
    if (prevCur && prevCur.toLowerCase() !== latestChap.toLowerCase() && !olderChaps.some(x => x.toLowerCase() === prevCur.toLowerCase())) {
      olderChaps.push(prevCur);
    }

    const activeClassIds = new Set(
      manualClasses
        .filter(c => c.chapter.trim().toLowerCase() === latestChap.toLowerCase())
        .map(c => c.id)
    );
    olderChaps.forEach(oldCh => {
      if (!db.twoSlotQueues[sub].some(q => q.toLowerCase() === oldCh.toLowerCase())) {
        db.twoSlotQueues[sub].push(oldCh);
        changes++;
      }
      (db.currentChapterItems || []).forEach(it => {
        if (
          it.subject === sub &&
          it.chapter.toLowerCase() === oldCh.toLowerCase() &&
          !activeClassIds.has(it.classId) &&
          !it.graduated
        ) {
          it.graduated = true;
        }
      });
    });

    if (prevCur.toLowerCase() !== latestChap.toLowerCase()) {
      db.currentChapters[sub] = latestChap;
      changes++;
    }

    manualClasses
      .filter(c => c.chapter.trim().toLowerCase() === latestChap.toLowerCase())
      .forEach(c => {
        const topicLabel = (c.lecture ? `Lec ${c.lecture}: ` : '') + (c.topic || c.chapter);
        const existing = (db.currentChapterItems || []).find(it =>
          it.subject === sub &&
          (
            it.classId === c.id ||
            it.id === 'cur-cls-' + c.id ||
            (it.chapter.toLowerCase() === latestChap.toLowerCase() && it.topic === topicLabel && it.date === c.date)
          )
        );
        if (!existing) {
          db.currentChapterItems.push({
            id: 'cur-cls-' + c.id,
            classId: c.id,
            subject: sub,
            chapter: latestChap,
            topic: topicLabel,
            date: c.date || today(),
            checks: {},
            graduated: false
          });
          changes++;
        } else {
          if (existing.chapter !== latestChap) { existing.chapter = latestChap; changes++; }
          if (existing.topic !== topicLabel) { existing.topic = topicLabel; changes++; }
          if (existing.graduated) { existing.graduated = false; changes++; }
        }
      });
  });

  if (showNotice) {
    saveDB();
    showToast(changes
      ? '✓ Synced active Current Chapters from Manual Classes!'
      : 'Current Chapters are already in sync.');
  }
}

function setOrChangeCurrentChapter(subject, newChapterName, silent = false) {
  const clean = (newChapterName || '').trim();
  if (!clean) return;
  const old = (db.currentChapters[subject] || '').trim();
  if (old && old.toLowerCase() !== clean.toLowerCase()) {
    if (!db.twoSlotQueues[subject].some(c => c.toLowerCase() === old.toLowerCase())) {
      db.twoSlotQueues[subject].push(old);
    }
    db.currentChapterItems.forEach(item => {
      if (item.subject === subject && item.chapter.toLowerCase() === old.toLowerCase()) {
        item.graduated = true;
      }
    });
    if (!silent) {
      showToast(`Graduated "${old}" into 1-Slot rotation!`);
    }
  }
  db.currentChapters[subject] = clean;
}

function renameCurrentChapterInPlace(subject, renamedChapter) {
  const clean = (renamedChapter || '').trim();
  if (!clean) return;
  const old = (db.currentChapters[subject] || '').trim();
  db.currentChapters[subject] = clean;
  db.currentChapterItems.forEach(item => {
    if (item.subject === subject && (!old || item.chapter.toLowerCase() === old.toLowerCase()) && !item.graduated) {
      item.chapter = clean;
    }
  });
  db.classes.forEach(c => {
    if (c.sourceType === 'manual' && c.subject === subject && old && c.chapter.toLowerCase() === old.toLowerCase()) {
      c.chapter = clean;
    }
  });
  saveDB();
  showToast(`✓ Renamed active chapter to "${clean}"`);
}

function currentChapterOccurrences() {
  const out = [];
  (db.currentChapterItems || []).filter(it => !it.graduated).forEach(it => {
    CUR_STEPS.forEach(([key, days, label]) => {
      const d = plus(it.date, days);
      out.push({
        type: 'current',
        item: it,
        key,
        label,
        date: d,
        subject: it.subject,
        chapter: it.chapter,
        topic: it.topic,
        done: !!(it.checks && it.checks[key]),
        doneDate: (it.checks && it.checks[key]) || ''
      });
    });
    for (let m = 2; m <= 12; m++) {
      const d = addMonths(it.date, m);
      const key = 'M' + m;
      out.push({
        type: 'current',
        item: it,
        key,
        label: 'Month ' + m,
        date: d,
        subject: it.subject,
        chapter: it.chapter,
        topic: it.topic,
        done: !!(it.checks && it.checks[key]),
        doneDate: (it.checks && it.checks[key]) || ''
      });
    }
  });
  return out;
}

function toggleCurrentChapterCheck(itemId, key, checked) {
  const matches = (db.currentChapterItems || []).filter(x => x.id === itemId);
  if (!matches.length) return;
  matches.forEach(it => {
    it.checks = it.checks || {};
    if (checked) {
      it.checks[key] = today();
      CUR_STEPS.forEach(([k, n]) => {
        if (plus(it.date, n) <= today() && !it.checks[k]) it.checks[k] = today();
      });
    } else {
      delete it.checks[key];
    }
  });
  if (checked) showToast('✓ Current chapter checkpoint completed');
  saveDB();
}

function syncCurChapterInput() {
  const sub = document.getElementById('curSubSel')?.value || 'Botany';
  const inp = document.getElementById('curChapInput');
  if (inp) inp.value = db.currentChapters[sub] || '';
}

function addCurrentChapterEntry() {
  const sub = document.getElementById('curSubSel').value;
  const chap = document.getElementById('curChapInput').value.trim();
  const topic = document.getElementById('curTopicInput').value.trim();
  const date = document.getElementById('curDateInput').value || today();
  if (!chap) return showToast('Please enter the Current Chapter name.', true);
  setOrChangeCurrentChapter(sub, chap);
  db.currentChapterItems.push({
    id: 'cur-' + Date.now(),
    subject: sub,
    chapter: chap,
    topic: topic || 'Full Chapter Revision / Lecture Notes',
    date,
    checks: {},
    graduated: false
  });
  document.getElementById('curTopicInput').value = '';
  saveDB();
  showToast('✓ Topic added to Current Chapter');
}

function updateNeet2028Date(val) {
  if (!val) return;
  db.neet2028Date = val;
  saveDB();
  renderNeet2028Countdown();
  showToast(`Target NEET date set to ${val}`);
}

function renderNeet2028Countdown() {
  const targetStr = db.neet2028Date || '2028-05-07';
  const inp = document.getElementById('neet2028DateInput');
  if (inp && inp.value !== targetStr) inp.value = targetStr;

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(targetStr + 'T00:00:00');
  const diffMs = Math.max(0, target - now);
  const totalDays = Math.ceil(diffMs / 86400000);

  const dEl = document.getElementById('hdrDaysLeft');
  const wEl = document.getElementById('hdrWeeksLeft');
  if (dEl) dEl.textContent = `${totalDays}`;
  if (wEl) wEl.textContent = `${(totalDays / 7).toFixed(1)}`;
}

function getUnifiedRevisions() {
  const horizon = plus(today() > getSlotStart() ? today() : getSlotStart(), 45);
  const oneSlot = generateOneSlotSchedule(horizon).map(t => ({
    uid: '1s-' + t.checkKey,
    sourceLabel: `1-Slot · Cycle ${t.cycle}`,
    type: 'oneslot',
    date: t.date,
    subject: t.subject,
    chapter: t.chapter,
    detail: `${t.taskMode} · Queue #${t.orderIndex}/${t.totalInQueue}`,
    done: t.done,
    checkKey: t.checkKey
  }));
  const cur = currentChapterOccurrences().filter(t => t.date <= horizon).map(t => ({
    uid: 'cur-' + t.item.id + '-' + t.key,
    sourceLabel: `Current · ${t.label}`,
    type: 'current',
    date: t.date,
    subject: t.subject,
    chapter: t.chapter,
    detail: t.topic,
    done: t.done,
    itemId: t.item.id,
    key: t.key
  }));
  return [...oneSlot, ...cur].sort((a, b) => a.date.localeCompare(b.date));
}

function openLogClassForSubject(subject, dateStr) {
  showTab('classes');
  const subEl = document.getElementById('cSub');
  const srcEl = document.getElementById('cSourceType');
  const dateEl = document.getElementById('cDate');
  if (subEl && SUBS.includes(subject)) subEl.value = subject;
  if (srcEl) srcEl.value = 'manual';
  if (dateEl && dateStr) dateEl.value = dateStr;
  populateClassChapterDropdown(true);
  const cur = (db?.currentChapters?.[subject] || '').trim();
  const sel = document.getElementById('cChapSelect');
  const inp = document.getElementById('cChap');
  if (cur && sel) {
    sel.value = cur;
    if (inp) { inp.value = cur; inp.style.display = 'none'; }
  }
  setTimeout(() => {
    const formPanel = document.getElementById('classes')?.querySelector('.panel');
    formPanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const noEl = document.getElementById('cNo');
    if (noEl) noEl.focus({ preventScroll: true });
  }, 120);
}

function toggleDailyClassCheck(key, checked, skipRedirect = false) {
  if (!db.dailyClassChecks) db.dailyClassChecks = {};
  const m = String(key || '').match(/^pwcls-(\d{4}-\d{2}-\d{2})-(\d+)-(.+)$/);
  const clsDate = m ? m[1] : today();
  const clsSub = m ? m[3] : '';
  if (checked) {
    db.dailyClassChecks[key] = today();
    showToast(clsSub ? `✓ ${clsSub} PW Class marked — opening Log Class` : '✓ PW Class marked complete');
    saveDB();
    if (!skipRedirect && clsSub && SUBS.includes(clsSub)) {
      setTimeout(() => openLogClassForSubject(clsSub, clsDate), 190);
    }
  } else {
    delete db.dailyClassChecks[key];
    saveDB();
  }
}

let ovTaskFilterMode = 'today';
function setOvTaskFilter(mode, btn) {
  ovTaskFilterMode = mode;
  document.querySelectorAll('#ovTaskTabs .task-tab').forEach(b => b.classList.toggle('active', b === btn));
  renderDashboard();
}

function isPwClassSlotAttended(cur, idx, subject) {
  const cKey = `pwcls-${cur}-${idx}-${subject}`;
  const doneDate = (db.dailyClassChecks && db.dailyClassChecks[cKey]) || '';
  if (doneDate) return { done: true, doneDate };
  const logged = (db.classes || []).find(c =>
    c.status === 'completed' && c.date === cur && c.subject === subject
  );
  if (logged) return { done: true, doneDate: logged.completedDate || logged.date || cur, autoFromLog: true };
  return { done: false, doneDate: '' };
}

function getDailyTasksCombined() {
  const ds = today();
  const refDate = ds < getSlotStart() ? getSlotStart() : ds;
  const horizon = plus(refDate, 14);
  const tasks = [];

  // 1. Scheduled PW Classes (include missed past 7 days so unattended PW classes become Overdue)
  const pastLookback = plus(ds, -7);
  let cur = pastLookback > CLASS_CAL_START ? pastLookback : CLASS_CAL_START;
  const clsLimit = plus(ds, 7);
  while (cur <= clsLimit && cur <= getClassCalEnd()) {
    const slots = classesForDate(cur);
    slots.forEach((s, idx) => {
      const cKey = `pwcls-${cur}-${idx}-${s[0]}`;
      const status = isPwClassSlotAttended(cur, idx, s[0]);
      const isOverdue = !status.done && cur < ds;
      tasks.push({
        uid: cKey,
        category: 'classes',
        isPwClass: true,
        orderGroup: status.done ? 99 : (isOverdue ? 0 : 1),
        badge: isOverdue ? 'PW Class · Missed' : 'PW Class',
        badgeColor: isOverdue ? 'late' : 'blue',
        date: cur,
        doneDate: status.doneDate,
        subject: s[0],
        title: `${s[0]} Live / Recorded Lecture`,
        detail: idx === 0 ? 'Slot 1 (4:00–5:45 PM)' : 'Slot 2 (6:15 / 6:30 PM)',
        done: status.done,
        onToggle: `toggleDailyClassCheck('${cKey}', this.checked)`
      });
    });
    cur = plus(cur, 1);
  }

  // Pending & Today-Completed Manual/Imported Classes
  (db.classes || []).filter(c => c.status === 'pending' || (c.status === 'completed' && c.completedDate === ds)).forEach(c => {
    const isDone = c.status === 'completed';
    tasks.push({
      uid: 'pcls-' + c.id,
      category: 'classes',
      orderGroup: isDone ? 99 : 1,
      badge: isDone ? 'Class Done' : 'Pending Class',
      badgeColor: 'blue',
      date: c.date || ds,
      doneDate: c.completedDate || '',
      subject: c.subject,
      title: `${c.chapter} ${c.lecture ? '(Lec ' + c.lecture + ')' : ''}`,
      detail: c.topic || 'Lecture in Class Tracker',
      done: isDone,
      onToggle: `toggleClassStatus('${c.id}')`
    });
  });

  // 2 & 3. Current Chapter Revision Checkpoints
  currentChapterOccurrences().filter(t => t.date <= horizon || t.doneDate === ds).forEach(t => {
    const isOverdue = t.date < ds;
    tasks.push({
      uid: `cur-${t.item.id}-${t.key}`,
      category: 'current',
      orderGroup: t.done ? 99 : (isOverdue ? 2 : 3),
      badge: `Current · ${t.label}`,
      badgeColor: 'purple',
      date: t.date,
      doneDate: t.doneDate || '',
      subject: t.subject,
      title: t.chapter,
      detail: t.topic,
      done: t.done,
      onToggle: `toggleCurrentChapterCheck('${t.item.id}', '${t.key}', this.checked)`
    });
  });

  // 4 & 5. 1-Slot Daily Revision & Question Practice
  generateOneSlotSchedule(horizon).forEach(t => {
    const isOverdue = t.date < ds;
    tasks.push({
      uid: '1s-' + t.checkKey,
      category: 'oneslot',
      orderGroup: t.done ? 99 : (isOverdue ? 4 : 5),
      badge: `1-Slot · Cycle ${t.cycle}`,
      badgeColor: t.isPracticeOnly ? 'purple' : 'blue',
      date: t.date,
      doneDate: t.doneDate || '',
      subject: t.subject,
      title: t.chapter,
      detail: `${t.taskMode} · Queue #${t.orderIndex}/${t.totalInQueue}`,
      done: t.done,
      onToggle: `toggleTwoSlotCheck('${t.checkKey}', this.checked)`
    });
  });

  // 6. Smart Backlog Daily Tasks
  smartBacklogPlan().filter(b => b.date <= horizon).forEach(b => {
    tasks.push({
      uid: `bkl-${b.b.id}-${b.index}-${b.date}`,
      category: 'backlog',
      orderGroup: 6,
      badge: `Backlog · ${b.b.priority}`,
      badgeColor: 'due',
      date: b.date,
      subject: b.b.subject,
      title: `${b.b.chapter} (Pending Lec ${b.index + 1}/${b.b.count})`,
      detail: `Smart Backlog Target · Priority: ${b.b.priority}`,
      done: false,
      onToggle: `backlogDoneOne('${b.b.id}')`
    });
  });

  // 7. Completed Backlog Lectures Today (shown at bottom of Overview)
  (db.backlogCompletionLog || []).forEach((log, idx) => {
    if (log.date !== ds) return;
    const refId = log.logId || String(idx);
    tasks.push({
      uid: `bkl-done-${refId}`,
      category: 'backlog',
      orderGroup: 99,
      badge: 'Backlog · Done',
      badgeColor: 'due',
      date: ds,
      doneDate: ds,
      subject: log.subject,
      title: `${log.chapter} (Completed Lec)`,
      detail: 'Completed today from Backlog',
      done: true,
      onToggle: `undoBacklogDoneLog('${refId}')`
    });
  });

  // 8. Due Mistake Vault Reviews
  (db.mistakeVault || []).forEach(m => {
    const isOpen = m && (m.status ? m.status === 'open' : !m.resolved);
    if (!isOpen || !m.nextReview || m.nextReview > ds) return;
    tasks.push({
      uid: `mv-rev-${m.id}`,
      category: 'current',
      orderGroup: m.nextReview < ds ? 4 : 5,
      badge: 'Mistake Review',
      badgeColor: 'late',
      date: m.nextReview,
      subject: m.subject || 'General',
      title: `${m.chapter || 'General'} · ${m.category || 'Error'}`,
      detail: `${m.question || ''} — Fix: ${m.fix || ''}`,
      done: false,
      onToggle: `scheduleMistakeReview('${m.id}', 7)`
    });
  });

  return tasks.sort((a, b) => Number(a.done) - Number(b.done) || a.orderGroup - b.orderGroup || a.date.localeCompare(b.date));
}

function handleHomeTaskTick(el) {
  const row = el ? el.closest('.home-task-row') : null;
  const fnCallStr = el?.dataset?.fn || '';
  if (el && el.type === 'checkbox') el.checked = true;
  if (row) row.classList.add('task-completing');
  if (fnCallStr) {
    const _origRenderAll = window.renderAll;
    window.renderAll = () => {};
    try { (new Function(fnCallStr))(); } catch (e) {}
    window.renderAll = _origRenderAll;
  }
  setTimeout(() => {
    if (typeof renderAll === 'function') renderAll();
  }, 160);
}

// ── 6. SWIPEABLE HERO CAROUSEL, HOME DASHBOARD & OVERVIEW ──
let heroSlideIndex = 0;
function setHeroSlide(idx) {
  heroSlideIndex = idx === 1 ? 1 : 0;
  document.getElementById('heroSlide0')?.classList.toggle('active', heroSlideIndex === 0);
  document.getElementById('heroSlide1')?.classList.toggle('active', heroSlideIndex === 1);
  document.getElementById('heroDot0')?.classList.toggle('active', heroSlideIndex === 0);
  document.getElementById('heroDot1')?.classList.toggle('active', heroSlideIndex === 1);
  document.getElementById('heroPill0')?.classList.toggle('active-pill', heroSlideIndex === 0);
  document.getElementById('heroPill1')?.classList.toggle('active-pill', heroSlideIndex === 1);
  const lbl = document.getElementById('heroSlideLabel');
  if (lbl) {
    lbl.textContent = heroSlideIndex === 0
      ? "Swipe for Progress →"
      : "← Swipe for Hours";
  }
}

function toggleExecBreakdown() {
  const drawer = document.getElementById('execBreakdownDrawer');
  const txt = document.getElementById('execToggleText');
  if (!drawer) return;
  const isOpen = drawer.classList.toggle('open');
  if (txt) {
    txt.textContent = isOpen
      ? 'Hide individual breakdown ▴'
      : 'Click circle for individual Lecture, Revision & Backlog progress ▾';
  }
}

(function initHeroSwipe() {
  let startX = 0, deltaX = 0, dragging = false;
  window.addEventListener('DOMContentLoaded', () => {
    const vp = document.getElementById('heroCarouselViewport');
    if (!vp) return;
    const onStart = x => { startX = x; deltaX = 0; dragging = true; };
    const onMove = x => { if (dragging) deltaX = x - startX; };
    const onEnd = () => {
      if (!dragging) return;
      dragging = false;
      if (deltaX < -42) setHeroSlide(1);
      else if (deltaX > 42) setHeroSlide(0);
    };
    vp.addEventListener('touchstart', e => onStart(e.touches[0].clientX), { passive: true });
    vp.addEventListener('touchmove', e => onMove(e.touches[0].clientX), { passive: true });
    vp.addEventListener('touchend', onEnd);
    vp.addEventListener('mousedown', e => {
      if (e.target.closest('button,input,select')) return;
      onStart(e.clientX);
    });
    window.addEventListener('mousemove', e => onMove(e.clientX));
    window.addEventListener('mouseup', onEnd);
  });
})();

function renderHomeDashboard() {
  renderNeet2028Countdown();
  const ds = today();
  const sessions = studyStore();
  const hrs = sessions.filter(x => x.date === ds).reduce((a, x) => a + (Number(x.hours) || 0), 0);
  const goal = Math.max(1, Number(db.dailyGoalHours) || 8);
  const hourPct = Math.min(100, Math.round((hrs / goal) * 100));

  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const pct = (done, total) => total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const progress = (prefix, done, total) => {
    const p = pct(done, total);
    set(prefix + 'Pct', p + '%');
    set(prefix + 'Count', `${done} / ${total} completed`);
    const bar = document.getElementById(prefix + 'Bar');
    if (bar) bar.style.width = p + '%';
    return p;
  };

  set('homeHoursDone', hrs.toFixed(1) + 'h');
  set('homeHoursGoal', goal + 'h');
  set('homeHoursPercent', `${hourPct}% of study-hour goal`);
  if (typeof computeStudyStreak === 'function') {
    const sk = computeStudyStreak();
    set('homeStreakPill', `🔥 ${sk.current}d streak · Best ${sk.best}d`);
  }
  const hourBar = document.getElementById('homeHoursProgress');
  if (hourBar) hourBar.style.width = hourPct + '%';

  const allTasks = getDailyTasksCombined();
  const due = allTasks.filter(t => t.date <= ds);
  const lectureTasks = due.filter(t => t.category === 'classes');
  const revisionTasks = due.filter(t => t.category === 'current' || t.category === 'oneslot');
  const backlogTasks = due.filter(t => t.category === 'backlog');

  const completedManualToday = (db.classes || []).filter(c => c.sourceType === 'manual' && c.status === 'completed' && c.date === ds).length;
  const lectureDone = lectureTasks.filter(t => t.done).length + completedManualToday;
  const lectureTotal = lectureTasks.length + completedManualToday;

  const revisionDone = revisionTasks.filter(t => t.done).length;
  const revisionTotal = revisionTasks.length;

  const backlogDoneToday = (db.backlogCompletionLog || []).filter(x => x.date === ds).length;
  const backlogPendingToday = backlogTasks.length;
  const backlogTotal = backlogDoneToday + backlogPendingToday;

  const totalDone = lectureDone + revisionDone + backlogDoneToday;
  const totalCount = lectureTotal + revisionTotal + backlogTotal;

  const lecP = progress('homeLectures', lectureDone, lectureTotal);
  const revP = progress('homeTasks', revisionDone, revisionTotal);
  const bklP = progress('homeBacklog', backlogDoneToday, backlogTotal);
  progress('homeOverall', totalDone, totalCount);

  set('pillLecPct', lecP + '%');
  set('pillRevPct', revP + '%');
  set('pillBklPct', bklP + '%');
  set('homeProgressDate', new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }));

  const C = 2 * Math.PI * 39;
  const denom = Math.max(1, totalCount);
  const segLec = (lectureDone / denom) * C;
  const segRev = (revisionDone / denom) * C;
  const segBkl = (backlogDoneToday / denom) * C;

  const elLec = document.getElementById('pieSegLectures');
  const elRev = document.getElementById('pieSegRevisions');
  const elBkl = document.getElementById('pieSegBacklog');
  if (elLec) {
    elLec.setAttribute('stroke-dasharray', `${segLec.toFixed(2)} ${C.toFixed(2)}`);
    elLec.setAttribute('stroke-dashoffset', '0');
  }
  if (elRev) {
    elRev.setAttribute('stroke-dasharray', `${segRev.toFixed(2)} ${C.toFixed(2)}`);
    elRev.setAttribute('stroke-dashoffset', (-segLec).toFixed(2));
  }
  if (elBkl) {
    elBkl.setAttribute('stroke-dasharray', `${segBkl.toFixed(2)} ${C.toFixed(2)}`);
    elBkl.setAttribute('stroke-dashoffset', (-(segLec + segRev)).toFixed(2));
  }

  const taskHost = document.getElementById('homeTodayTasks');
  if (taskHost) {
    const pendingDue = due.filter(t => !t.done).slice(0, 12);
    taskHost.innerHTML = pendingDue.length ? pendingDue.map(t => {
      const tag = t.date < ds ? 'Overdue' : (t.date === ds ? 'Today' : 'Due');
      const safeTitle = esc(t.title || 'Study task');
      const safeDetail = esc(t.detail || t.subject || '');
      const toggleExpr = esc(t.onToggle.replace(/this\.checked/g, 'true'));
      if (t.category === 'backlog') {
        return `<label class="home-task-row">
          <span class="home-task-copy">
            <span class="home-task-tag backlog">${tag} · Backlog</span>
            <b>${safeTitle}</b>
            <small>${safeDetail}</small>
          </span>
          <input class="check" type="checkbox" aria-label="Mark backlog lecture done" data-fn="${toggleExpr}" onchange="handleHomeTaskTick(this)">
        </label>`;
      }
      return `<label class="home-task-row">
        <span class="home-task-copy">
          <span class="home-task-tag">${tag} · ${esc(t.badge || 'Task')}</span>
          <b>${safeTitle}</b>
          <small>${safeDetail}</small>
        </span>
        <input class="check" type="checkbox" ${t.done ? 'checked' : ''} data-fn="${toggleExpr}" onchange="handleHomeTaskTick(this)">
      </label>`;
    }).join('') : '<div class="empty">🎉 All due and overdue tasks for today are completed!</div>';
  }

  const host = document.getElementById('homeCurrentChapters');
  if (host) {
    const active = SUBS.map(subject => ({ subject, chapter: (db.currentChapters?.[subject] || '').trim() })).filter(x => x.chapter);
    host.innerHTML = active.length ? active.map(x => `
      <div class="home-current-item">
        <b>${esc(x.subject)}</b>
        <span>${esc(x.chapter)}</span>
      </div>
    `).join('') : '<div class="empty">No current chapters yet. Log a Manual class to add one.</div>';
  }
  if (typeof renderWinterHomeBanner === 'function') renderWinterHomeBanner();
}

function renderDashboard() {
  const ds = today();
  const refDate = ds < getSlotStart() ? getSlotStart() : ds;
  const allTasks = getDailyTasksCombined();

  const filtered = allTasks.filter(t => {
    const isTodayPendingOrDoneToday = (!t.done && t.date <= ds) || (t.done && t.doneDate === ds);
    if (ovTaskFilterMode === 'today') return isTodayPendingOrDoneToday;
    if (ovTaskFilterMode === 'upcoming') return !t.done && t.date > ds && t.date <= plus(refDate, 7);
    if (ovTaskFilterMode === 'classes') return t.category === 'classes' && (isTodayPendingOrDoneToday || (!t.done && t.date === refDate));
    if (ovTaskFilterMode === 'current') return t.category === 'current' && (isTodayPendingOrDoneToday || (!t.done && t.date === refDate));
    if (ovTaskFilterMode === 'oneslot') return t.category === 'oneslot' && (isTodayPendingOrDoneToday || (!t.done && t.date === refDate));
    if (ovTaskFilterMode === 'backlog') return t.category === 'backlog' && (isTodayPendingOrDoneToday || (!t.done && t.date === refDate));
    return isTodayPendingOrDoneToday || (!t.done && t.date === refDate);
  });

  filtered.sort((a, b) => Number(a.done) - Number(b.done) || a.orderGroup - b.orderGroup || a.date.localeCompare(b.date));

  const renderOvRow = t => {
    const statusTag = t.done
      ? `<span class="tag">✓ Completed · ${t.doneDate || t.date}</span>`
      : t.date < ds
      ? `<span class="tag late">Overdue · ${t.date}</span>`
      : t.date === ds
      ? `<span class="tag due">Today · ${t.date}</span>`
      : `<span class="tag">Upcoming · ${t.date}</span>`;
    return `<div class="day-task between ${t.done ? 'done-row' : ''}">
      <div style="min-width:0;flex:1">
        <div class="row">
          ${statusTag}
          <span class="tag ${t.badgeColor}">${esc(t.badge)}</span>
          <b>${esc(t.title)}</b>
          <span class="small">(${esc(t.subject)})</span>
        </div>
        <div class="small" style="margin-top:2px">${esc(t.detail)}</div>
      </div>
      <div class="row" style="gap:6px;flex-shrink:0">
        ${t.isPwClass ? `<button type="button" class="sm" onclick="openLogClassForSubject('${esc(t.subject)}','${esc(t.date)}')">＋ Log</button>` : ''}
        <label class="row small" style="cursor:pointer;flex-shrink:0">
          <input class="check" type="checkbox" ${t.done ? 'checked' : ''} onchange="${t.onToggle}"> ${t.done ? 'Done ✓' : 'Done'}
        </label>
      </div>
    </div>`;
  };

  const pendingRows = filtered.filter(t => !t.done);
  const doneRows = filtered.filter(t => t.done);
  const box = document.getElementById('overviewRevBox');
  if (box) {
    let html = pendingRows.map(renderOvRow).join('');
    if (doneRows.length) {
      html += `<div class="between" style="margin-top:12px;padding:8px 0 4px;border-top:1px dashed var(--line)">
        <span class="small" style="font-weight:850;color:var(--primary)">✓ Completed Today (${doneRows.length})</span>
        <span class="small">Uncheck to move back to pending</span>
      </div>` + doneRows.map(renderOvRow).join('');
    }
    box.innerHTML = html || '<div class="empty">No pending tasks in this tab!</div>';
  }

  const subBox = document.getElementById('overviewSubjects');
  if (subBox) {
    subBox.innerHTML = SUBS.map((s, i) => {
      const tot = db.classes.filter(c => c.subject === s).length;
      const done = db.classes.filter(c => c.subject === s && c.status === 'completed').length;
      const pct = tot ? Math.round((done / tot) * 100) : 0;
      const curName = db.currentChapters[s] || 'No active chapter set';
      const qLen = (db.twoSlotQueues[s] || []).length;
      return `
        <div style="background:var(--surface2); border:1px solid var(--line); border-radius:14px; padding:13px 15px; margin-bottom:10px;">
          <div class="between" style="align-items:flex-start; margin-bottom:5px;">
            <div>
              <span class="tag" style="background:color-mix(in srgb, ${palette[i]} 16%, var(--surface)); color:${palette[i]}; margin-bottom:4px; display:inline-block;">${s}</span>
              <div style="font-size:13.5px; font-weight:750; color:var(--text);">${esc(curName)}</div>
            </div>
            <div style="text-align:right;">
              <span style="font-size:12px; font-weight:800; color:${palette[i]};">${pct}%</span>
              <div class="small" style="font-size:10.5px;">${done}/${tot} lec</div>
            </div>
          </div>
          <div class="small" style="margin-bottom:7px; color:var(--muted); font-size:11.5px;">1-Slot Queue: <b>${qLen} chapters</b></div>
          <div class="bar" style="height:6px;"><i style="width:${pct}%; background:${palette[i]};"></i></div>
        </div>
      `;
    }).join('');
  }

  const recBox = document.getElementById('overviewRecent');
  if (recBox) {
    recBox.innerHTML = [...db.classes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map(c => `
      <div class="day-task between">
        <div>
          <b>${esc(c.chapter)}</b> <span class="tag">${esc(c.subject)}</span>
          <span class="tag ${c.sourceType === 'imported' ? 'blue' : 'purple'}">${c.sourceType === 'imported' ? 'Imported · 1-Slot' : 'Manual · Current'}</span>
          <div class="small">${esc(c.topic)} · ${c.date}</div>
        </div>
        <button class="sm" onclick="openEditClassModal('${c.id}')">✎ Edit</button>
      </div>
    `).join('');
  }

  requestAnimationFrame(renderOverviewCharts);
}

// ── 7. 1-SLOT TAB & CURRENT CHAPTER TAB RENDERING ──
function quickSelectSlotChapter(date, subject, newChap) {
  if (!newChap) return;
  if (!db.twoSlotOverrides) db.twoSlotOverrides = {};
  db.twoSlotOverrides[`${date}||${subject}`] = newChap;
  saveDB();
  showToast(`Switched ${date} 1-Slot to "${newChap}"`);
}

function inlineRenameQueueChapter(sub, idx, newVal) {
  const clean = (newVal || '').trim();
  if (!clean || !db.twoSlotQueues[sub]) return;
  db.twoSlotQueues[sub][idx] = clean;
  saveDB();
  showToast(`Renamed queue item #${idx + 1}`);
}

function inlineMoveQueueChapter(sub, idx, dir) {
  const arr = db.twoSlotQueues[sub] || [];
  const target = idx + dir;
  if (target < 0 || target >= arr.length) return;
  [arr[idx], arr[target]] = [arr[target], arr[idx]];
  saveDB();
}

function inlineDeleteQueueChapter(sub, idx) {
  const arr = db.twoSlotQueues[sub] || [];
  if (arr.length <= 1) return showToast('Each subject must keep at least 1 chapter in its queue.', true);
  arr.splice(idx, 1);
  saveDB();
  showToast('Removed chapter from 1-Slot queue');
}

function inlineAddQueueChapter(sub) {
  const inp = document.getElementById('inlineAddQ-' + sub);
  if (!inp || !inp.value.trim()) return showToast('Type a chapter name first.', true);
  db.twoSlotQueues[sub].push(inp.value.trim());
  inp.value = '';
  saveDB();
  showToast(`Added chapter to ${sub} 1-Slot queue`);
}

function renderOneSlotTab() {
  const startInp = document.getElementById('oneSlotStartInput');
  if (startInp && startInp.value !== getSlotStart()) startInp.value = getSlotStart();
  const ds = today();
  const refDate = ds < getSlotStart() ? getSlotStart() : ds;
  const all = generateOneSlotSchedule(plus(refDate, 45));
  const todaySlots = all.filter(t => t.date === refDate);
  const overdueSlots = all.filter(t => t.date < ds && !t.done);

  const cardsEl = document.getElementById('todaySlotCards');
  if (cardsEl) {
    const plan = planForOneSlotDay(dateObj(refDate).getDay());
    if (!plan) {
      cardsEl.innerHTML = `<div class="notice"><b>Sunday (${refDate}) — Mock Test &amp; Catch-Up Day:</b> ${overdueSlots.length} overdue 1-slot task(s) available below.</div>`;
    } else {
      cardsEl.innerHTML = todaySlots.map(t => {
        const subQueue = db.twoSlotQueues[t.subject] || [];
        const options = subQueue.includes(t.chapter) ? subQueue : [t.chapter, ...subQueue];
        return `
        <div class="panel" style="background:var(--surface2)">
          <div class="between">
            <span class="tag ${t.isPracticeOnly ? 'purple' : 'blue'}">Today's 1-Slot · ${t.subject} (${t.date})</span>
            <span class="tag">${esc(t.taskMode)} · Cycle ${t.cycle} (#${t.orderIndex}/${t.totalInQueue})</span>
          </div>
          <div class="row" style="margin:10px 0 6px;align-items:center">
            <h3 class="slot-card-title">${esc(t.chapter)}</h3>
            <select class="slot-card-switch" aria-label="Quick change chapter" onchange="quickSelectSlotChapter('${t.date}','${t.subject}',this.value)">
              ${options.map(ch => `<option value="${esc(ch)}" ${ch === t.chapter ? 'selected' : ''}>Switch: ${esc(ch)}</option>`).join('')}
            </select>
            <button class="sm primary" onclick="openChangeSlotChapterModal('${t.date}','${t.subject}',${t.orderIndex - 1})">✎ Edit Chapter</button>
          </div>
          <div class="between" style="margin-top:10px">
            <label class="row" style="cursor:pointer;font-weight:700">
              <input class="check" type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTwoSlotCheck('${t.checkKey}', this.checked)">
              Mark Today's 1-Slot Complete
            </label>
          </div>
        </div>`;
      }).join('');
    }
  }

  const q = (document.getElementById('slotSearch')?.value || '').toLowerCase();
  const f = document.getElementById('slotFilter')?.value || 'due';
  const sf = document.getElementById('slotSubFilter')?.value || '';

  const rows = all.filter(t => {
    if (sf && t.subject !== sf) return false;
    if (q && !(t.chapter + ' ' + t.subject + ' ' + t.taskMode).toLowerCase().includes(q)) return false;
    if (f === 'due') return !t.done && t.date <= refDate;
    if (f === 'upcoming') return !t.done && t.date > refDate;
    if (f === 'done') return t.done;
    return true;
  });

  document.getElementById('twoSlotTable').innerHTML = rows.length ? `<div class="tablewrap"><table class="compact-table">
    <thead><tr><th>Date, Chapter &amp; Done</th><th>Mode &amp; Status</th></tr></thead>
    <tbody>${rows.map(t => {
      const subQueue = db.twoSlotQueues[t.subject] || [];
      const options = subQueue.includes(t.chapter) ? subQueue : [t.chapter, ...subQueue];
      return `
      <tr>
        <td style="width:62%">
          <div class="row" style="gap:5px;flex-wrap:wrap;align-items:center;margin-bottom:5px">
            <input class="check" type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTwoSlotCheck('${t.checkKey}', this.checked)">
            <b>${t.date}</b>
            <span class="tag">${t.subject}</span>
          </div>
          <div class="row" style="flex-wrap:nowrap;gap:4px">
            <select style="height:30px;font-size:11.5px;font-weight:700;min-width:0;width:100%;flex:1" onchange="quickSelectSlotChapter('${t.date}','${t.subject}',this.value)">
              ${options.map(ch => `<option value="${esc(ch)}" ${ch === t.chapter ? 'selected' : ''}>${esc(ch)}</option>`).join('')}
            </select>
            <button type="button" class="sm" style="padding:3px 6px;font-size:11px;flex-shrink:0" onclick="openChangeSlotChapterModal('${t.date}','${t.subject}',${t.orderIndex - 1})" title="Edit chapter">✎</button>
          </div>
        </td>
        <td style="width:38%">
          <span class="tag ${t.done ? '' : t.date < ds ? 'late' : t.date === ds ? 'due' : 'blue'}">${t.done ? 'Completed' : t.date < ds ? 'Overdue' : t.date === ds ? 'Due Today' : 'Scheduled'}</span>
          <div style="margin-top:4px"><span class="tag ${t.isPracticeOnly ? 'purple' : 'blue'}" style="font-size:10px">${esc(t.taskMode)}</span></div>
          <div class="small" style="margin-top:2px">Cycle ${t.cycle} (#${t.orderIndex}/${t.totalInQueue})</div>
        </td>
      </tr>`;
    }).join('')}</tbody></table></div>` : '<div class="empty">No 1-Slot revisions match this filter.</div>';

  const qView = document.getElementById('subjectQueuesView');
  if (qView) {
    qView.innerHTML = SUBS.map(s => {
      const list = db.twoSlotQueues[s] || [];
      return `<div class="panel" style="background:var(--surface2)">
        <div class="between" style="margin-bottom:8px">
          <b>${s} 1-Slot Queue (${list.length} chapters)</b>
          <span class="small">Type to rename · ↑/↓ to reorder</span>
        </div>
        <div style="max-height:240px;overflow-y:auto;overflow-x:hidden;padding-right:2px">
          ${list.map((ch, idx) => `
            <div class="queue-row">
              <span class="small" style="width:22px;flex-shrink:0;font-weight:800">#${idx + 1}</span>
              <input value="${esc(ch)}" onchange="inlineRenameQueueChapter('${s}',${idx},this.value)">
              <button class="sm" onclick="inlineMoveQueueChapter('${s}',${idx},-1)" title="Move Up">↑</button>
              <button class="sm" onclick="inlineMoveQueueChapter('${s}',${idx},1)" title="Move Down">↓</button>
              <button class="sm danger" onclick="inlineDeleteQueueChapter('${s}',${idx})" title="Remove">✕</button>
            </div>
          `).join('')}
        </div>
        <div class="queue-add-row">
          <input id="inlineAddQ-${s}" placeholder="Add new chapter to ${s}...">
          <button class="sm primary" onclick="inlineAddQueueChapter('${s}')">＋ Add</button>
        </div>
      </div>`;
    }).join('');
  }
}

function renderCurrentChapterTab() {
  const cardsEl = document.getElementById('currentChapterCards');
  if (cardsEl) {
    cardsEl.innerHTML = SUBS.map(s => {
      const active = db.currentChapters[s] || '';
      const count = db.currentChapterItems.filter(i => i.subject === s && !i.graduated).length;
      return `<div class="panel" style="background:var(--surface2)">
        <div class="between">
          <span class="tag purple">${s} · Current Chapter</span>
          <span class="small">${count} active topic(s)</span>
        </div>
        <h3 style="font-size:17px;margin:10px 0">${active ? esc(active) : '<span class="muted">No active current chapter set</span>'}</h3>
        <div class="row">
          <button class="sm primary" onclick="openSwitchCurrentChapterModal('${s}')">⇄ Set New Chapter (Graduates Old)</button>
          ${active ? `<button class="sm" onclick="openRenameCurrentChapterModal('${s}')">✎ Rename In-Place</button>` : ''}
        </div>
      </div>`;
    }).join('');
  }

  syncCurChapterInput();

  const f = document.getElementById('curRevFilter')?.value || 'due';
  const q = (document.getElementById('curRevSearch')?.value || '').toLowerCase();
  const ds = today();
  const occ = currentChapterOccurrences().filter(t => {
    if (q && !(t.chapter + ' ' + t.topic + ' ' + t.subject).toLowerCase().includes(q)) return false;
    if (f === 'due') return !t.done && t.date <= ds;
    if (f === 'upcoming') return !t.done && t.date > ds;
    if (f === 'done') return t.done;
    return true;
  }).sort((a, b) => a.date.localeCompare(b.date));

  document.getElementById('currentRevTable').innerHTML = occ.length ? `<div class="tablewrap"><table>
    <thead><tr><th>Checkpoint</th><th>Current Chapter</th><th>Topic / Lecture</th><th>Subject</th><th>Due Date</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>${occ.map(t => `
      <tr>
        <td><b>${t.label}</b></td>
        <td><b>${esc(t.chapter)}</b></td>
        <td>${esc(t.topic)}</td>
        <td><span class="tag purple">${t.subject}</span></td>
        <td>${t.date}</td>
        <td><span class="tag ${t.done ? '' : t.date < ds ? 'late' : t.date === ds ? 'due' : 'blue'}">${t.done ? 'Done' : t.date < ds ? 'Overdue' : t.date === ds ? 'Due Today' : 'Upcoming'}</span></td>
        <td>
          <div class="row">
            <input class="check" type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleCurrentChapterCheck('${t.item.id}','${t.key}',this.checked)">
            <button class="sm" onclick="openEditCurItemModal('${t.item.id}')">✎ Edit</button>
          </div>
        </td>
      </tr>
    `).join('')}</tbody></table></div>` : '<div class="empty">No Current Chapter revision checkpoints match this filter.</div>';
}

// ── 8. CLASSES TAB ──
function populateClassChapterDropdown(subjectChanged = false) {
  const sub = document.getElementById('cSub')?.value || 'Botany';
  const sel = document.getElementById('cChapSelect');
  const inp = document.getElementById('cChap');
  if (!sel || !inp) return;

  const set = new Set();
  const cur = (db?.currentChapters?.[sub] || '').trim();
  if (cur) set.add(cur);
  (db?.twoSlotQueues?.[sub] || []).forEach(c => { if (c && c.trim()) set.add(c.trim()); });
  (db?.classes || []).forEach(c => { if (c.subject === sub && c.chapter) set.add(c.chapter.trim()); });
  if (typeof FULL_NEET_SYLLABUS !== 'undefined') {
    FULL_NEET_SYLLABUS.forEach(([s, ch]) => { if (s === sub) set.add(ch); });
  }

  const prevVal = subjectChanged ? '' : inp.value.trim();
  const list = [...set];
  sel.innerHTML = `<option value="">-- Select ${esc(sub)} Chapter --</option>`
    + list.map(ch => `<option value="${esc(ch)}">${esc(ch)}${ch === cur ? ' ★ (Current)' : ''}</option>`).join('')
    + `<option value="__custom__">＋ Type Custom Chapter...</option>`;

  if (prevVal && list.includes(prevVal)) {
    sel.value = prevVal;
    inp.style.display = 'none';
  } else if (cur && !prevVal) {
    sel.value = cur;
    inp.value = cur;
    inp.style.display = 'none';
  } else if (prevVal) {
    sel.value = '__custom__';
    inp.style.display = 'block';
  } else {
    sel.value = '';
    inp.value = '';
    inp.style.display = 'none';
  }
}

function onClassChapterSelect(val) {
  const inp = document.getElementById('cChap');
  if (!inp) return;
  if (val === '__custom__') {
    inp.value = '';
    inp.style.display = 'block';
    inp.focus();
  } else {
    inp.value = val;
    inp.style.display = 'none';
  }
}

function toggleClassPracticeFields(type) {
  const k = { DPP: 'Dpp', KNQ: 'Knq', KPP: 'Kpp', 'Class Question': 'ClassQ', ClassQ: 'ClassQ' }[type];
  if (!k) return;
  const on = document.getElementById('c' + k + 'On')?.checked;
  ['Attempt', 'Correct'].forEach(s => {
    const el = document.getElementById('c' + k + s);
    if (el) el.disabled = !on;
  });
}

function addClassEntry(skipDupCheck = false) {
  const subject = document.getElementById('cSub').value;
  const sourceType = document.getElementById('cSourceType').value;
  const selVal = document.getElementById('cChapSelect')?.value || '';
  const chapter = (selVal && selVal !== '__custom__' ? selVal : document.getElementById('cChap').value).trim();
  const lecture = document.getElementById('cNo').value.trim();
  const date = document.getElementById('cDate').value || today();
  const duration = document.getElementById('cDur').value.trim();
  const topic = document.getElementById('cTopic').value.trim();
  if (!chapter) return showToast('Enter a chapter name first.', true);

  if (!skipDupCheck && lecture) {
    const dup = (db.classes || []).find(c =>
      c.subject === subject &&
      String(c.chapter || '').trim().toLowerCase() === chapter.toLowerCase() &&
      String(c.lecture || '').trim().toLowerCase() === lecture.toLowerCase() &&
      c.date === date
    );
    if (dup) {
      openModal(`
        <h2>⚠ Duplicate Lecture Found</h2>
        <p class="small">You already logged <b>${esc(subject)} · ${esc(chapter)} (Lec ${esc(lecture)})</b> on <b>${esc(date)}</b>. Log another entry anyway?</p>
        <div class="row" style="margin-top:16px;justify-content:flex-end">
          <button type="button" onclick="closeEditModal()">Cancel</button>
          <button type="button" class="primary" onclick="closeEditModal();addClassEntry(true)">Log Anyway</button>
        </div>
      `);
      return;
    }
  }

  const newEntry = {
    id: 'm-' + Date.now(),
    subject,
    chapter,
    lecture,
    date,
    duration,
    topic: topic || `${chapter} Lecture ${lecture}`,
    status: 'completed',
    completedDate: date === today() ? date : today(),
    sourceType,
    revisions: {}
  };

  const practiceTypes = [
    { type: 'DPP', key: 'Dpp' },
    { type: 'KNQ', key: 'Knq' },
    { type: 'KPP', key: 'Kpp' },
    { type: 'Class Question', key: 'ClassQ' }
  ];
  const selected = practiceTypes.filter(p => document.getElementById('c' + p.key + 'On')?.checked).map(p => ({
    ...p,
    attempted: Number(document.getElementById('c' + p.key + 'Attempt')?.value) || 0,
    correct: Number(document.getElementById('c' + p.key + 'Correct')?.value) || 0
  }));

  for (const p of selected) {
    if (p.correct > p.attempted) return showToast(`${p.type}: correct answers cannot exceed question count.`, true);
  }

  db.classes.push(newEntry);
  if (!Array.isArray(db.practice)) db.practice = [];
  selected.forEach(p => {
    db.practice.push({
      id: `${newEntry.id}-${p.key.toLowerCase()}`,
      classId: newEntry.id,
      subject,
      chapter,
      source: p.type,
      date,
      attempted: p.attempted,
      correct: p.correct,
      notes: `Logged with class ${lecture ? 'Lec ' + lecture : ''}`.trim(),
      fromClassLog: true
    });
  });

  // Auto-mark matching scheduled PW class slot as attended for this date & subject
  const slotsForDay = classesForDate(date);
  slotsForDay.forEach((s, idx) => {
    if (s[0] === subject) {
      if (!db.dailyClassChecks) db.dailyClassChecks = {};
      db.dailyClassChecks[`pwcls-${date}-${idx}-${subject}`] = today();
    }
  });

  if (sourceType === 'manual') {
    setOrChangeCurrentChapter(subject, chapter);
    db.currentChapterItems.push({
      id: 'cur-cls-' + newEntry.id,
      classId: newEntry.id,
      subject,
      chapter,
      topic: (lecture ? `Lec ${lecture}: ` : '') + newEntry.topic,
      date,
      checks: {},
      graduated: false
    });
  } else {
    if (!db.twoSlotQueues[subject].some(c => c.toLowerCase() === chapter.toLowerCase())) {
      db.twoSlotQueues[subject].push(chapter);
    }
  }

  ['cChap', 'cNo', 'cDur', 'cTopic'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  ['Dpp', 'Knq', 'Kpp', 'ClassQ'].forEach(k => {
    const cb = document.getElementById('c' + k + 'On');
    const a = document.getElementById('c' + k + 'Attempt');
    const c = document.getElementById('c' + k + 'Correct');
    if (cb) cb.checked = false;
    if (a) { a.value = '0'; a.disabled = true; }
    if (c) { c.value = '0'; c.disabled = true; }
  });

  saveDB();
  populateClassChapterDropdown();
  showToast(`✓ Logged ${subject}: ${chapter}`);
}

let classSourceFilterVal = 'manual';
function setClassSourceFilter(val) {
  classSourceFilterVal = (val === 'imported' || val === '') ? val : 'manual';
  const sel = document.getElementById('classSourceFilter');
  if (sel) sel.value = classSourceFilterVal;
  document.querySelectorAll('#classSourceTabs [data-csrc]').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.csrc ?? '') === classSourceFilterVal);
  });
  renderClasses();
}

function parseLecOrder(lec) {
  const m = String(lec || '').match(/\d+/);
  return m ? Number(m[0]) : 0;
}

function renderClasses() {
  const q = (document.getElementById('classSearch')?.value || '').toLowerCase();
  const selEl = document.getElementById('classSourceFilter');
  const src = classSourceFilterVal;
  if (selEl && selEl.value !== src) selEl.value = src;
  const sub = document.getElementById('classSubject')?.value || '';
  const st = document.getElementById('classStatus')?.value || '';
  const sortOrder = document.getElementById('classSortOrder')?.value || 'newest';

  const manualCount = (db.classes || []).filter(c => c.sourceType === 'manual').length;
  const oldCount = (db.classes || []).filter(c => c.sourceType === 'imported').length;
  const totalCount = (db.classes || []).length;

  document.querySelectorAll('#classSourceTabs [data-csrc]').forEach(btn => {
    const k = btn.dataset.csrc ?? '';
    btn.classList.toggle('active', k === src);
    if (k === 'manual') btn.textContent = `Manual (${manualCount})`;
    else if (k === 'imported') btn.textContent = `Old / Imported (${oldCount})`;
    else btn.textContent = `All Classes (${totalCount})`;
  });

  const countBadge = document.getElementById('classHistoryCount');
  if (countBadge) {
    countBadge.textContent = src === 'manual'
      ? `${manualCount} Manual Classes`
      : src === 'imported'
        ? `${oldCount} Old Classes`
        : `${totalCount} Total`;
  }

  let arr = (db.classes || []).filter(c => {
    if (src && c.sourceType !== src) return false;
    if (sub && c.subject !== sub) return false;
    if (st && c.status !== st) return false;
    if (q && !(c.chapter + ' ' + c.topic + ' ' + c.lecture).toLowerCase().includes(q)) return false;
    return true;
  });

  arr = [...arr].sort((a, b) => {
    if (sortOrder === 'oldest') {
      return (a.date || '').localeCompare(b.date || '')
        || parseLecOrder(a.lecture) - parseLecOrder(b.lecture)
        || String(a.id).localeCompare(String(b.id));
    }
    if (sortOrder === 'lecture-desc') {
      return parseLecOrder(b.lecture) - parseLecOrder(a.lecture)
        || (b.date || '').localeCompare(a.date || '');
    }
    if (sortOrder === 'lecture-asc') {
      return parseLecOrder(a.lecture) - parseLecOrder(b.lecture)
        || (a.date || '').localeCompare(b.date || '');
    }
    // Default: newest / descending order first
    return (b.date || '').localeCompare(a.date || '')
      || parseLecOrder(b.lecture) - parseLecOrder(a.lecture)
      || String(b.id).localeCompare(String(a.id));
  });

  document.getElementById('classTable').innerHTML = arr.length ? `<div class="tablewrap"><table class="compact-table">
    <thead><tr><th>Subject, Chapter &amp; Actions</th><th>Lecture / Topic</th><th>Date &amp; Info</th></tr></thead>
    <tbody>${arr.map(c => {
      const linkedPrac = (db.practice || []).filter(p => p.classId === c.id);
      const pracChips = linkedPrac.length
        ? `<div class="row" style="gap:3px;margin-top:4px;flex-wrap:wrap">${linkedPrac.map(p => `<span class="tag" style="font-size:9.5px;padding:1px 5px">${esc(p.source === 'Class Question' ? 'Class Q' : p.source)} ${p.correct}/${p.attempted}</span>`).join('')}</div>`
        : '';
      return `
      <tr>
        <td style="width:43%">
          <b>${esc(c.chapter)}</b>
          <div class="small">${esc(c.subject)}</div>
          <div class="row" style="flex-wrap:wrap;gap:3px;margin-top:5px">
            <button type="button" class="sm" style="padding:3px 6px;font-size:10px" onclick="openEditClassModal('${c.id}')">✎ Edit</button>
            <button type="button" class="sm" style="padding:3px 5px;font-size:10px" onclick="toggleClassStatus('${c.id}')">${c.status === 'completed' ? 'Pending' : 'Done'}</button>
            <button type="button" class="sm danger" style="padding:3px 5px;font-size:10px" onclick="deleteClassEntry('${c.id}')">✕</button>
          </div>
        </td>
        <td style="width:32%">${c.lecture ? '<b>Lec ' + esc(c.lecture) + '</b> · ' : ''}${esc(c.topic)}${pracChips}</td>
        <td style="width:25%">
          <div><b>${esc(c.date)}</b></div>
          <div class="small">${esc(c.duration || '—')}</div>
          <div class="row" style="gap:3px;margin-top:3px;flex-wrap:wrap">
            <span class="tag ${c.sourceType === 'imported' ? 'blue' : 'purple'}" style="font-size:9px;padding:1px 4px">${c.sourceType === 'imported' ? 'Old' : 'Manual'}</span>
            <span class="tag ${c.status === 'pending' ? 'due' : ''}" style="font-size:9px;padding:1px 4px">${esc(c.status)}</span>
          </div>
        </td>
      </tr>`;
    }).join('')}</tbody></table></div>` : `<div class="empty">${src === 'manual' ? 'No manual classes logged yet. Add one above or switch to <b>Old / Imported</b> to view imported lectures.' : 'No lectures match this filter.'}</div>`;
}

function toggleClassStatus(id) {
  const c = db.classes.find(x => x.id === id);
  if (c) {
    c.status = c.status === 'completed' ? 'pending' : 'completed';
    c.completedDate = c.status === 'completed' ? today() : '';
    saveDB();
    showToast(`Marked lecture ${c.status}`);
  }
}

function deleteClassEntry(id) {
  openModal(`
    <h2>🗑 Delete Lecture Record?</h2>
    <p class="small">Are you sure you want to remove this lecture entry and its linked current-chapter checkpoints?</p>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="danger" onclick="confirmDeleteClassEntry('${id}')">Delete Lecture</button>
    </div>
  `);
}
function confirmDeleteClassEntry(id) {
  db.currentChapterItems = (db.currentChapterItems || []).filter(it => it.classId !== id);
  db.classes = db.classes.filter(x => x.id !== id);
  syncCurrentChaptersFromClassTracker(false);
  closeEditModal();
  saveDB();
  showToast('Lecture entry deleted');
}

// ── 9. MODALS ──
function openModal(html) {
  document.getElementById('editModalContent').innerHTML = html;
  document.getElementById('editModalBackdrop').classList.add('open');
}
function closeEditModal() {
  document.getElementById('editModalBackdrop').classList.remove('open');
}

function openEditClassModal(id) {
  const c = db.classes.find(x => x.id === id);
  if (!c) return;
  openModal(`
    <h2>✎ Edit Lecture Details</h2>
    <div class="row">
      <div class="field"><label>Subject</label>
        <select id="emSub">${SUBS.map(s => `<option ${c.subject === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Classification</label>
        <select id="emSource">
          <option value="imported" ${c.sourceType === 'imported' ? 'selected' : ''}>Imported · 1-Slot Queue</option>
          <option value="manual" ${c.sourceType === 'manual' ? 'selected' : ''}>Manual · Current Chapter</option>
        </select>
      </div>
    </div>
    <div class="row" style="margin-top:10px">
      <div class="field"><label>Chapter Name</label><input id="emChap" value="${esc(c.chapter)}"></div>
      <div class="field"><label>Lecture No.</label><input id="emLec" value="${esc(c.lecture || '')}"></div>
    </div>
    <div class="row" style="margin-top:10px">
      <div class="field"><label>Date</label><input type="date" id="emDate" value="${c.date}"></div>
      <div class="field"><label>Duration</label><input id="emDur" value="${esc(c.duration || '')}"></div>
      <div class="field"><label>Status</label>
        <select id="emStatus">
          <option value="completed" ${c.status === 'completed' ? 'selected' : ''}>completed</option>
          <option value="pending" ${c.status === 'pending' ? 'selected' : ''}>pending</option>
        </select>
      </div>
    </div>
    <div class="field" style="margin-top:10px"><label>Topic / Notes</label><input id="emTopic" value="${esc(c.topic || '')}"></div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="primary" onclick="saveEditedClass('${c.id}')">Save Changes</button>
    </div>
  `);
}

function saveEditedClass(id) {
  const c = db.classes.find(x => x.id === id);
  if (!c) return;
  c.subject = document.getElementById('emSub').value;
  c.sourceType = document.getElementById('emSource').value;
  c.chapter = document.getElementById('emChap').value.trim() || c.chapter;
  c.lecture = document.getElementById('emLec').value.trim();
  c.date = document.getElementById('emDate').value || c.date;
  c.duration = document.getElementById('emDur').value.trim();
  c.status = document.getElementById('emStatus').value;
  c.topic = document.getElementById('emTopic').value.trim();
  closeEditModal();
  syncCurrentChaptersFromClassTracker(false);
  saveDB();
  showToast('✓ Lecture updated');
}

function openSwitchCurrentChapterModal(subject) {
  const cur = db.currentChapters[subject] || '';
  openModal(`
    <h2>⇄ Set New Current Chapter (${subject})</h2>
    <p class="small">Active chapter: <b>${cur ? esc(cur) : 'None'}</b>. Setting a new chapter automatically graduates the previous chapter into ${subject}'s 1-Slot queue.</p>
    <div class="field" style="margin-top:10px">
      <label>New Current Chapter Name</label>
      <input id="emNewCurChap" placeholder="Enter new chapter name..." value="">
    </div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="primary" onclick="confirmSwitchCurrentChapter('${subject}')">Set &amp; Graduate Old Chapter</button>
    </div>
  `);
}
function confirmSwitchCurrentChapter(subject) {
  const val = document.getElementById('emNewCurChap').value.trim();
  if (!val) return showToast('Enter a new chapter name.', true);
  setOrChangeCurrentChapter(subject, val);
  closeEditModal();
  saveDB();
}

function openRenameCurrentChapterModal(subject) {
  const cur = db.currentChapters[subject] || '';
  openModal(`
    <h2>✎ Rename Active Current Chapter (${subject})</h2>
    <div class="field" style="margin-top:10px">
      <label>Corrected Chapter Name</label>
      <input id="emRenameCurChap" value="${esc(cur)}">
    </div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="primary" onclick="renameCurrentChapterInPlace('${subject}', document.getElementById('emRenameCurChap').value);closeEditModal()">Save Name</button>
    </div>
  `);
}

function openEditCurItemModal(itemId) {
  const it = db.currentChapterItems.find(x => x.id === itemId);
  if (!it) return;
  openModal(`
    <h2>✎ Edit Current Chapter Topic</h2>
    <div class="field"><label>Chapter Name (in-place)</label><input id="emCurItChap" value="${esc(it.chapter)}"></div>
    <div class="field" style="margin-top:10px"><label>Topic / Lecture</label><input id="emCurItTopic" value="${esc(it.topic)}"></div>
    <div class="field" style="margin-top:10px"><label>Entry Date</label><input type="date" id="emCurItDate" value="${it.date}"></div>
    <div class="row" style="margin-top:16px;justify-content:space-between">
      <button class="danger" onclick="deleteCurItem('${it.id}')">Delete Topic</button>
      <div class="row">
        <button onclick="closeEditModal()">Cancel</button>
        <button class="primary" onclick="saveCurItemEdit('${it.id}')">Save</button>
      </div>
    </div>
  `);
}
function saveCurItemEdit(itemId) {
  const it = db.currentChapterItems.find(x => x.id === itemId);
  if (!it) return;
  it.chapter = document.getElementById('emCurItChap').value.trim() || it.chapter;
  it.topic = document.getElementById('emCurItTopic').value.trim() || it.topic;
  it.date = document.getElementById('emCurItDate').value || it.date;
  db.currentChapters[it.subject] = it.chapter;
  closeEditModal();
  saveDB();
  showToast('✓ Topic checkpoint updated');
}
function deleteCurItem(itemId) {
  db.currentChapterItems = db.currentChapterItems.filter(x => x.id !== itemId);
  closeEditModal();
  saveDB();
  showToast('Topic deleted');
}

function openChangeSlotChapterModal(date, subject, queueIndex = 0) {
  const list = db.twoSlotQueues[subject] || [];
  const slotObj = generateOneSlotSchedule(plus(date, 2)).find(x => x.date === date && x.subject === subject);
  const currentChapter = slotObj ? slotObj.chapter : (list[queueIndex] || '');
  openModal(`
    <h2>✎ Edit 1-Slot Chapter (${subject} · ${date})</h2>
    <div class="field">
      <label>Pick from ${subject} Queue</label>
      <select id="emSlotPick" onchange="document.getElementById('emSlotCustom').value=this.value">
        ${list.map(ch => `<option value="${esc(ch)}" ${ch === currentChapter ? 'selected' : ''}>${esc(ch)}</option>`).join('')}
      </select>
    </div>
    <div class="field" style="margin-top:10px">
      <label>Chapter Name</label>
      <input id="emSlotCustom" value="${esc(currentChapter)}">
    </div>
    <div class="field" style="margin-top:10px">
      <label>Apply Scope</label>
      <select id="emSlotApplyScope">
        <option value="date">Change for this date (${date}) only</option>
        <option value="queue">Permanently rename Queue #${queueIndex + 1} in ${subject} rotation</option>
      </select>
    </div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Cancel</button>
      <button class="primary" onclick="saveSlotOverride('${date}','${subject}',${queueIndex})">Save Chapter</button>
    </div>
  `);
}
function saveSlotOverride(date, subject, queueIndex = 0) {
  const val = document.getElementById('emSlotCustom').value.trim();
  const scope = document.getElementById('emSlotApplyScope')?.value || 'date';
  if (!val) return showToast('Enter a chapter name.', true);
  if (!db.twoSlotOverrides) db.twoSlotOverrides = {};
  if (scope === 'queue' && db.twoSlotQueues[subject] && db.twoSlotQueues[subject][queueIndex] !== undefined) {
    db.twoSlotQueues[subject][queueIndex] = val;
    delete db.twoSlotOverrides[`${date}||${subject}`];
  } else {
    db.twoSlotOverrides[`${date}||${subject}`] = val;
  }
  closeEditModal();
  saveDB();
  showToast('✓ 1-Slot chapter updated');
}

function openQueueManagerModal(defaultSub = 'Botany') {
  const list = db.twoSlotQueues[defaultSub] || [];
  openModal(`
    <h2>⚙ Manage 1-Slot Chapter Queue</h2>
    <div class="field">
      <label>Subject Queue</label>
      <select id="qmSub" onchange="openQueueManagerModal(this.value)">
        ${SUBS.map(s => `<option ${s === defaultSub ? 'selected' : ''}>${s}</option>`).join('')}
      </select>
    </div>
    <div style="margin-top:12px;max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:11px;padding:8px">
      ${list.map((ch, idx) => `
        <div class="row" style="margin-bottom:6px">
          <span class="small" style="width:24px;font-weight:800">#${idx + 1}</span>
          <input value="${esc(ch)}" id="qm-item-${idx}" style="flex:1;height:34px">
          <button class="sm" onclick="moveQueueItem('${defaultSub}',${idx},-1)">↑</button>
          <button class="sm" onclick="moveQueueItem('${defaultSub}',${idx},1)">↓</button>
          <button class="sm danger" onclick="removeQueueItem('${defaultSub}',${idx})">✕</button>
        </div>
      `).join('')}
    </div>
    <div class="row" style="margin-top:10px">
      <input id="qmNewChap" placeholder="Add chapter to ${defaultSub} 1-slot queue..." style="flex:1">
      <button onclick="addQueueItem('${defaultSub}')">＋ Add</button>
    </div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button onclick="closeEditModal()">Close</button>
      <button class="primary" onclick="saveQueueEdits('${defaultSub}')">Save Queue Names</button>
    </div>
  `);
}
function saveQueueEdits(sub) {
  const list = db.twoSlotQueues[sub] || [];
  db.twoSlotQueues[sub] = list.map((old, idx) => {
    const inp = document.getElementById('qm-item-' + idx);
    return inp && inp.value.trim() ? inp.value.trim() : old;
  });
  closeEditModal();
  saveDB();
  showToast(`✓ Saved ${sub} queue`);
}
function moveQueueItem(sub, idx, dir) {
  const list = db.twoSlotQueues[sub] || [];
  db.twoSlotQueues[sub] = list.map((old, i) => document.getElementById('qm-item-' + i)?.value.trim() || old);
  const arr = db.twoSlotQueues[sub];
  const target = idx + dir;
  if (target < 0 || target >= arr.length) return openQueueManagerModal(sub);
  [arr[idx], arr[target]] = [arr[target], arr[idx]];
  saveDB();
  openQueueManagerModal(sub);
}
function removeQueueItem(sub, idx) {
  if ((db.twoSlotQueues[sub] || []).length <= 1) return showToast('Keep at least 1 chapter in the queue.', true);
  db.twoSlotQueues[sub].splice(idx, 1);
  saveDB();
  openQueueManagerModal(sub);
}
function addQueueItem(sub) {
  const val = document.getElementById('qmNewChap').value.trim();
  if (!val) return;
  db.twoSlotQueues[sub].push(val);
  saveDB();
  openQueueManagerModal(sub);
}

