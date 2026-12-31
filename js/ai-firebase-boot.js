// ── 15. PYQ-CALIBRATED AI INTEL & CALENDAR TIME-BLOCKING ENGINE ──
function jumpToTrackerChapter(sub, chap) {
  showTab('tracker');
  const scopeEl = document.getElementById('trackerCatalogScope');
  if (scopeEl && scopeEl.value === 'logged') scopeEl.value = 'sheet11';
  const searchEl = document.getElementById('trackerSearch');
  if (searchEl) searchEl.value = chap || '';
  setTrackerSubjectTab(sub || '');
}

function aiTimeBlockChapter(subject, chapter, taskLabel = 'NCERT + PYQ Focus', hours = 1.5, targetDate = '', marksPotential = 0) {
  db.aiTimeBlocks = db.aiTimeBlocks || [];
  const ds = targetDate || today();
  const exists = db.aiTimeBlocks.some(b => !b.done && b.date === ds && b.subject === subject && b.chapter === chapter);
  if (exists) {
    showToast(`Already blocked "${chapter}" on ${ds}`);
    return false;
  }
  const dayCount = db.aiTimeBlocks.filter(b => b.date === ds).length;
  const slots = ['07:00–08:30 AM', '02:30–04:00 PM', '06:00–07:30 PM', '09:00–10:30 PM'];
  db.aiTimeBlocks.push({
    id: 'aib-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    date: ds,
    timeSlot: slots[dayCount % slots.length],
    hours: Number(hours) || 1.5,
    subject,
    chapter,
    task: taskLabel,
    marksPotential: Math.round(Number(marksPotential) || 0),
    done: false
  });
  selectedCalDate = ds;
  saveDB();
  showToast(`📅 Time-blocked ${chapter} (${slots[dayCount % slots.length]}) on ${ds}`);
  return true;
}

function autoScheduleTopWeakChapters() {
  const ai = computeAdvancedAiIntel();
  const candidates = ai.bottlenecks.slice(0, 3);
  if (!candidates.length) {
    return showToast('No critical bottlenecks to time-block right now!');
  }
  let added = 0;
  candidates.forEach((b, idx) => {
    const ds = plus(today(), idx);
    if (aiTimeBlockChapter(b.subject, b.chapter, b.tag, 1.5, ds, b.marksUpside)) added++;
  });
  if (added) {
    showToast(`📅 Auto-blocked top ${added} PYQ-priority chapters into Calendar`);
  }
}

function computeAdvancedAiIntel() {
  const practiceItems = db.practice || [];
  const mockTests = [...(db.mockTests || [])].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const backlogs = db.backlogs || [];
  const mistakes = db.mistakeVault || [];
  const revisions = typeof getUnifiedRevisions === 'function' ? getUnifiedRevisions() : [];
  const trackerRows = typeof buildTrackerRows === 'function' ? buildTrackerRows('all72') : [];
  const activeRows = trackerRows.filter(r => r.lectures > 0 || r.ncertReads > 0 || r.mastery > 0 || Object.keys(r.v || {}).length > 0);
  const evalRows = activeRows.length ? activeRows : trackerRows.filter(r => r.classLevel === '11');

  // 1. Practice accuracy (15%)
  const totalAttempted = practiceItems.reduce((s, p) => s + (+p.attempted || 0), 0);
  const totalCorrect = practiceItems.reduce((s, p) => s + (+p.correct || 0), 0);
  const practiceAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 72;

  // 2. Mock trajectory (35%)
  let mockScoreAvg = 480;
  let mockDelta = 0;
  if (mockTests.length) {
    const weights = mockTests.map((_, idx) => idx + 1);
    const wSum = weights.reduce((a, b) => a + b, 0);
    mockScoreAvg = Math.round(mockTests.reduce((s, m, i) => s + (+m.total || 0) * weights[i], 0) / wSum);
    if (mockTests.length >= 2) {
      mockDelta = (+mockTests[mockTests.length - 1].total || 0) - (+mockTests[mockTests.length - 2].total || 0);
    }
  }
  const mockRatio = Math.min(100, (mockScoreAvg / 720) * 100);

  // 3. PYQ-Weighted Syllabus Readiness & Mark Potential (25%)
  const totalPyqMarksAll = trackerRows.reduce((s, r) => s + (r.avgQs || 1.5) * 4, 0) || 720;
  const capturedMarksRaw = trackerRows.reduce((s, r) => s + (r.avgQs || 1.5) * 4 * (r.mastery / 100), 0);
  const syllabusPyqPct = Math.round((capturedMarksRaw / totalPyqMarksAll) * 100);

  const evalWeightSum = evalRows.reduce((s, r) => s + (r.avgQs || 1.5) * 4, 0) || 1;
  const trackerAvgMastery = Math.round(evalRows.reduce((s, r) => s + r.mastery * (r.avgQs || 1.5) * 4, 0) / evalWeightSum);
  const totalNcertReads = trackerRows.reduce((s, r) => s + r.ncertReads, 0);
  const startedCount = activeRows.length;

  // 4. Spaced-repetition adherence (15%)
  const tday = typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10);
  const dueOrLateRev = revisions.filter(r => !r.done && r.date <= tday).length;
  const doneRev = revisions.filter(r => r.done).length;
  const revHealth = revisions.length ? Math.max(25, Math.min(100, Math.round(((doneRev + Math.max(0, revisions.length - dueOrLateRev)) / (revisions.length * 1.4)) * 100))) : 80;

  // 5. Backlog health (10%)
  const totalBacklogLecs = backlogs.reduce((s, b) => s + (+b.count || 0), 0);
  const backlogHealth = Math.max(15, Math.min(100, 100 - totalBacklogLecs * 2.5));

  const confidence = Math.min(99, Math.max(28, Math.round(
    mockRatio * 0.35 +
    trackerAvgMastery * 0.25 +
    practiceAccuracy * 0.15 +
    revHealth * 0.15 +
    backlogHealth * 0.10
  )));

  const momentumAdj = (trackerAvgMastery - 50) * 0.8 + (practiceAccuracy - 70) * 0.6 + mockDelta * 0.25;
  const baseProjected = mockTests.length ? (mockScoreAvg + momentumAdj) : Math.round(300 + syllabusPyqPct * 2.1 + confidence * 2.3);
  const projectedMid = Math.max(240, Math.min(710, Math.round(baseProjected)));
  const projLow = Math.max(200, projectedMid - 20);
  const projHigh = Math.min(720, projectedMid + 20);

  const targetDateStr = db.neet2028Date || '2028-05-07';
  const daysLeft = Math.max(1, Math.round((new Date(targetDateStr + 'T00:00:00') - new Date()) / 86400000));

  const isMistakeOpen = m => (m && m.status ? m.status === 'open' : !m?.resolved);

  // 4-Subject PYQ-Weighted Diagnostic Matrix
  const subjects = ['Botany', 'Zoology', 'Chemistry', 'Physics'];
  const subjectStats = subjects.map(sub => {
    const subRows = trackerRows.filter(r => r.subject === sub);
    const subActive = subRows.filter(r => r.lectures > 0 || r.ncertReads > 0 || r.mastery > 0);
    const sample = subActive.length ? subActive : subRows.filter(r => r.classLevel === '11');
    const subSampleMarks = sample.reduce((s, r) => s + (r.avgQs || 1.5) * 4, 0) || 1;
    const mastery = Math.round(sample.reduce((s, r) => s + r.mastery * (r.avgQs || 1.5) * 4, 0) / subSampleMarks);

    const subTotalMarks = Math.round(subRows.reduce((s, r) => s + (r.avgQs || 1.5) * 4, 0));
    const subSecuredMarks = Math.round(subRows.reduce((s, r) => s + (r.avgQs || 1.5) * 4 * (r.mastery / 100), 0));
    const marksUpside = Math.max(0, subTotalMarks - subSecuredMarks);

    const ncertReads = subRows.reduce((s, r) => s + r.ncertReads, 0);
    const allenDone = sample.reduce((s, r) => s + ['allenEx1', 'allenEx2', 'allenEx3', 'allenExtraEdge', 'allenNcrRace'].filter(k => r.v[k]).length, 0);
    const allenPct = sample.length ? Math.round((allenDone / (sample.length * 5)) * 100) : 0;

    const subPrac = practiceItems.filter(p => p.subject === sub);
    const sAtt = subPrac.reduce((s, p) => s + (+p.attempted || 0), 0);
    const sCor = subPrac.reduce((s, p) => s + (+p.correct || 0), 0);
    const pracAcc = sAtt > 0 ? Math.round((sCor / sAtt) * 100) : null;

    const subKey = sub.toLowerCase();
    const withSubMock = mockTests.filter(m => m[subKey] !== undefined && m[subKey] !== '' && m[subKey] !== null);
    const mockAvg = withSubMock.length
      ? Math.round(withSubMock.reduce((s, m) => s + (+m[subKey] || 0), 0) / withSubMock.length)
      : (mockTests.length ? Math.round(mockScoreAvg / 4) : null);

    const openMistakes = mistakes.filter(m => m.subject === sub && isMistakeOpen(m)).length;
    const backlogLecs = backlogs.filter(b => b.subject === sub).reduce((s, b) => s + (+b.count || 0), 0);
    const roiScore = marksUpside * 0.75 + openMistakes * 7 + backlogLecs * 2.2 + (mockAvg !== null ? (180 - mockAvg) * 0.55 : 15);
    return {
      subject: sub, mastery, ncertReads, allenPct, pracAcc, mockAvg, openMistakes,
      backlogLecs, activeCount: subActive.length, subTotalMarks, subSecuredMarks, marksUpside, roiScore
    };
  });

  const highestRoiSub = [...subjectStats].sort((a, b) => b.roiScore - a.roiScore)[0]?.subject || 'Physics';

  // High-Yield Bottlenecks ranked by Recoverable NEET PYQ Marks
  const bottlenecks = [];
  trackerRows.forEach(r => {
    const pyqA = Number(r.v?.pyqAttempted) || 0;
    const pyqC = Number(r.v?.pyqCorrect) || 0;
    const pyqAcc = pyqA ? Math.round((pyqC / pyqA) * 100) : null;
    const revDone = ['rev1', 'rev2', 'rev3', 'rev4'].filter(k => r.v?.[k]).length;
    const avgQs = Number(r.avgQs) || 1.5;
    const chapterMarks = Math.round(avgQs * 4);
    const marksUpside = Math.max(1, Math.round(chapterMarks * (1 - r.mastery / 100)));

    if ((r.lectures > 0 || r.v?.pwNotes) && r.ncertReads === 0) {
      bottlenecks.push({
        sev: marksUpside * 4 + (r.yield === 'High' ? 28 : 10),
        tag: `0× NCERT · ~${avgQs}Q`,
        tagCls: 'late',
        subject: r.subject,
        chapter: r.chapter,
        marksUpside,
        reason: `${r.lectures} lec logged, 0 NCERT reads (${chapterMarks}M weightage · +${marksUpside}M upside).`,
        actionLabel: 'Fix →',
        actionJs: `jumpToTrackerChapter('${esc(r.subject).replace(/'/g, "\\'")}','${esc(r.chapter).replace(/'/g, "\\'")}')`
      });
    } else if (pyqAcc !== null && pyqA >= 15 && pyqAcc < 65) {
      bottlenecks.push({
        sev: marksUpside * 4 + 24,
        tag: `${pyqAcc}% PYQ · ~${avgQs}Q`,
        tagCls: 'due',
        subject: r.subject,
        chapter: r.chapter,
        marksUpside,
        reason: `MTG PYQ accuracy is ${pyqAcc}% (${pyqC}/${pyqA}) on ${chapterMarks}M chapter.`,
        actionLabel: 'Fix →',
        actionJs: `jumpToTrackerChapter('${esc(r.subject).replace(/'/g, "\\'")}','${esc(r.chapter).replace(/'/g, "\\'")}')`
      });
    } else if (r.yield === 'High' && r.lectures > 0 && revDone === 0 && r.mastery < 55) {
      bottlenecks.push({
        sev: marksUpside * 3.5 + 14,
        tag: `No Rev · ~${avgQs}Q`,
        tagCls: 'purple',
        subject: r.subject,
        chapter: r.chapter,
        marksUpside,
        reason: `${chapterMarks}M High-Yield chapter at ${r.mastery}% mastery with 0 Revisions.`,
        actionLabel: 'Fix →',
        actionJs: `jumpToTrackerChapter('${esc(r.subject).replace(/'/g, "\\'")}','${esc(r.chapter).replace(/'/g, "\\'")}')`
      });
    }
  });

  // Mistake Vault hotspots
  const mvMap = new Map();
  mistakes.filter(isMistakeOpen).forEach(m => {
    const key = (m.subject || 'Other') + '||' + (m.chapter || 'General');
    mvMap.set(key, (mvMap.get(key) || 0) + 1);
  });
  mvMap.forEach((cnt, key) => {
    if (cnt >= 2) {
      const [sub, ch] = key.split('||');
      bottlenecks.push({
        sev: 55 + cnt * 8,
        tag: `${cnt} Mistakes`,
        tagCls: 'late',
        subject: sub,
        chapter: ch,
        marksUpside: cnt * 4,
        reason: `${cnt} unresolved concept/NCERT errors queued in Mistake Vault.`,
        actionLabel: 'Vault →',
        actionJs: `showTab('mistakes')`
      });
    }
  });

  backlogs.filter(b => (+b.count || 0) >= 8).forEach(b => {
    bottlenecks.push({
      sev: (b.priority === 'High' ? 68 : 45) + (+b.count || 0),
      tag: `${b.count} Lec Backlog`,
      tagCls: 'due',
      subject: b.subject,
      chapter: b.chapter,
      marksUpside: 8,
      reason: `${b.priority} priority backlog with ${b.count} pending lectures.`,
      actionLabel: 'Backlog →',
      actionJs: `showTab('backlog')`
    });
  });

  bottlenecks.sort((a, b) => b.sev - a.sev);

  const goalHrs = Math.max(2, Number(db.dailyGoalHours) || 6);
  const revHrs = dueOrLateRev > 4 ? +(goalHrs * 0.30).toFixed(1) : +(goalHrs * 0.22).toFixed(1);
  const backlogHrs = totalBacklogLecs > 10 ? +(goalHrs * 0.25).toFixed(1) : (totalBacklogLecs > 0 ? +(goalHrs * 0.15).toFixed(1) : 0);
  const pracHrs = +(goalHrs * 0.33).toFixed(1);
  const theoryNcertHrs = Math.max(1, +(goalHrs - revHrs - backlogHrs - pracHrs).toFixed(1));

  const upcomingBlocks = [...(db.aiTimeBlocks || [])]
    .filter(b => !b.done)
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
    .slice(0, 6);

  return {
    confidence, projectedMid, projLow, projHigh, daysLeft, mockScoreAvg, mockDelta,
    practiceAccuracy, trackerAvgMastery, syllabusPyqPct, capturedMarks: Math.round(capturedMarksRaw),
    totalNcertReads, startedCount, dueOrLateRev, totalBacklogLecs, subjectStats,
    highestRoiSub, bottlenecks: bottlenecks.slice(0, 6), upcomingBlocks,
    goalHrs, split: { theoryNcertHrs, pracHrs, revHrs, backlogHrs }
  };
}

function calculateExamConfidence() {
  return computeAdvancedAiIntel().confidence;
}

function getAiRoadmapInsights() {
  const ai = computeAdvancedAiIntel();
  if (ai.totalBacklogLecs > 20) {
    return {
      roadmapStatus: 'Backlog Recovery Mode',
      advice: `${ai.totalBacklogLecs} backlog lectures & ${ai.dueOrLateRev} due revisions detected. Dedicate ${ai.split.backlogHrs}h/day to ${ai.highestRoiSub} backlogs and protect your D+3/D+7 NCERT passes.`,
      alertType: 'late'
    };
  }
  if (ai.dueOrLateRev > 5) {
    return {
      roadmapStatus: 'Revision Catch-Up',
      advice: `${ai.dueOrLateRev} spaced-repetition checkpoints are due. Prioritize ${ai.highestRoiSub} (highest PYQ mark upside) before adding heavy new modules.`,
      alertType: 'due'
    };
  }
  return {
    roadmapStatus: 'Peak Momentum',
    advice: `${ai.capturedMarks}/720 weighted syllabus marks secured across ${ai.startedCount} active chapters. Time-block ${ai.highestRoiSub} Allen Ex-2/Ex-3 & timed MTG PYQs next.`,
    alertType: 'blue'
  };
}

function checkProactiveWarnings() {
  const ai = computeAdvancedAiIntel();
  const warnings = [];
  const highBacklog = (db.backlogs || []).find(b => b.priority === 'High' && (+b.count || 0) > 12);
  if (highBacklog) {
    warnings.push({
      title: 'Heavy High-Priority Backlog',
      desc: `"${highBacklog.chapter}" (${highBacklog.subject}) has ${highBacklog.count} pending lectures.`
    });
  }
  if (ai.dueOrLateRev > 6) {
    warnings.push({
      title: 'Spaced Repetition Queue Building',
      desc: `${ai.dueOrLateRev} D+1/D+3/D+7/D+21 checkpoints need completion to keep long-term retention high.`
    });
  }
  if (ai.confidence < 72) {
    warnings.push({
      title: 'Readiness Boost Needed',
      desc: `Current readiness index is ${ai.confidence}%. Clearing Mistake Vault items and raising NCERT reads to 2–3× per high-weightage chapter yields the fastest mark gain.`
    });
  }
  if (!warnings.length) {
    warnings.push({
      title: 'System Calibrated & Optimal',
      desc: 'Backlogs, revision cadence, and PYQ mark coverage look healthy. Keep logging mocks for tighter score predictions.'
    });
  }
  return warnings;
}

function renderAiIntelWidget() {
  const contentEl = document.getElementById('aiIntelWidgetContent');
  if (!contentEl || !db) return;

  const presetSel = document.getElementById('aiPyqPreset');
  if (presetSel) presetSel.value = db.pyqExamPreset || 'avg';
  const presetLabel = (typeof NEET_PYQ_YEAR_PROFILES !== 'undefined' && NEET_PYQ_YEAR_PROFILES[db.pyqExamPreset || 'avg']?.label) || '5-Yr NEET Avg';
  const overrideCnt = Object.keys(db.pyqWeightOverrides || {}).length;

  const ai = computeAdvancedAiIntel();
  const roadmap = getAiRoadmapInsights();
  const warnings = checkProactiveWarnings();
  const deltaBadge = ai.mockDelta > 0 ? `+${ai.mockDelta} vs last` : ai.mockDelta < 0 ? `${ai.mockDelta} vs last` : 'Steady trend';

  contentEl.innerHTML = `
    <div class="ai-intel-card between" style="gap:14px;flex-wrap:wrap">
      <div style="min-width:0;max-width:100%">
        <div class="eyebrow">PYQ-CALIBRATED EXAM READINESS · ${esc(presetLabel.toUpperCase())}${overrideCnt ? ` (${overrideCnt} CUSTOM)` : ''}</div>
        <div class="row" style="gap:6px 12px;align-items:baseline;margin-top:4px">
          <span style="font-size:28px;font-weight:950;color:var(--primary);font-family:var(--font-mono)">${ai.confidence}%</span>
          <span class="small" style="line-height:1.4">Projected NEET Band: <b style="color:var(--text)">${ai.projLow}–${ai.projHigh} / 720</b> · ${ai.daysLeft}d to Exam</span>
        </div>
        <div class="small" style="margin-top:6px;line-height:1.45">
          PYQ Marks Secured: <b>${ai.capturedMarks}/720</b> (${ai.syllabusPyqPct}%) · Mock (${ai.mockScoreAvg}/720, ${deltaBadge}) · Practice (${ai.practiceAccuracy}%) · NCERT (${ai.totalNcertReads}×)
        </div>
      </div>
      <div class="row" style="gap:6px">
        <button type="button" class="sm primary" onclick="autoScheduleTopWeakChapters()">📅 Auto-Schedule Top 3 to Calendar</button>
        <span class="tag purple">🎯 Top ROI: ${esc(ai.highestRoiSub)}</span>
        <span class="tag ${roadmap.alertType}">${roadmap.roadmapStatus}</span>
      </div>
    </div>

    <div class="ai-grid-4">
      ${ai.subjectStats.map(s => {
        const isRoi = s.subject === ai.highestRoiSub;
        return `<div class="ai-sub-card" style="${isRoi ? 'border-color:color-mix(in srgb,var(--purple) 60%,var(--line))' : ''}">
          <div class="between">
            <b>${esc(s.subject)}</b>
            ${isRoi ? '<span class="tag purple" style="font-size:10px;padding:1px 6px">Top ROI</span>' : `<span class="small">+${s.marksUpside}M upside</span>`}
          </div>
          <div style="font-size:20px;font-weight:900;color:var(--primary);margin-top:6px;font-family:var(--font-mono)">${s.mastery}% <span class="small" style="font-weight:600">PYQ-Wtd</span></div>
          <div class="bar" style="margin:6px 0 8px"><i style="width:${s.mastery}%"></i></div>
          <div class="small" style="line-height:1.55">
            Secured: <b>${s.subSecuredMarks}/${s.subTotalMarks}M</b> · NCERT: <b>${s.ncertReads}×</b><br>
            Allen: <b>${s.allenPct}%</b> · Practice: <b>${s.pracAcc !== null ? s.pracAcc + '%' : '—'}</b><br>
            Mock: <b>${s.mockAvg !== null ? s.mockAvg + '/180' : '—'}</b> · Mistakes: <b>${s.openMistakes}</b> · Bl: <b>${s.backlogLecs}</b>
          </div>
        </div>`;
      }).join('')}
    </div>

    <div class="ai-radar-grid">
      <div class="ai-intel-card">
        <div class="between" style="margin-bottom:8px">
          <b style="color:var(--primary2)">🎯 PYQ-Weighted Bottleneck Radar</b>
          <span class="small">Sorted by recoverable marks</span>
        </div>
        ${ai.bottlenecks.length ? ai.bottlenecks.map(b => {
          const sEsc = esc(b.subject).replace(/'/g, "\\'");
          const cEsc = esc(b.chapter).replace(/'/g, "\\'");
          const tEsc = esc(b.tag).replace(/'/g, "\\'");
          return `
          <div class="ai-radar-item">
            <div style="min-width:0;width:100%">
              <div class="row" style="gap:6px">
                <span class="tag ${b.tagCls}" style="font-size:10px;padding:1px 6px">${esc(b.tag)}</span>
                <b style="font-size:12.5px">${esc(b.chapter)}</b>
                <span class="small">(${esc(b.subject)})</span>
              </div>
              <div class="small" style="margin-top:3px;line-height:1.45">${esc(b.reason)}</div>
            </div>
            <div class="ai-radar-actions">
              <button type="button" class="sm" onclick="aiTimeBlockChapter('${sEsc}','${cEsc}','${tEsc}',1.5,'',${b.marksUpside})" title="Schedule 1.5h focus block today on Calendar">📅 Block</button>
              <button type="button" class="sm" onclick="${b.actionJs}">${esc(b.actionLabel)}</button>
            </div>
          </div>`;
        }).join('') : '<div class="small">No critical chapter bottlenecks detected right now — keep logging NCERT reads, Allen modules, and PYQs!</div>'}
      </div>

      <div style="display:flex;flex-direction:column;gap:12px">
        <div class="ai-intel-card">
          <div class="between" style="margin-bottom:6px">
            <b style="color:var(--primary2)">📅 Active Calendar Time-Blocks</b>
            <button type="button" class="sm" onclick="showTab('calendar')">Open Calendar →</button>
          </div>
          ${ai.upcomingBlocks.length ? ai.upcomingBlocks.map(blk => `
            <div class="ai-radar-item" style="padding:8px 0">
              <div style="min-width:0;width:100%">
                <div class="row" style="gap:6px">
                  <span class="tag blue" style="font-size:10px;padding:1px 6px">${esc(blk.date)} · ${esc(blk.timeSlot || 'Focus')}</span>
                  <b style="font-size:12px">${esc(blk.chapter)}</b>
                </div>
                <div class="small" style="margin-top:2px;line-height:1.4">${esc(blk.subject)} · ${esc(blk.task)}${blk.marksPotential ? ` · +${blk.marksPotential}M ROI` : ''}</div>
              </div>
              <div class="ai-radar-actions">
                <input class="check" type="checkbox" ${blk.done ? 'checked' : ''} onchange="toggleAiTimeBlock('${blk.id}',this.checked)">
                <button type="button" class="sm danger" onclick="deleteAiTimeBlock('${blk.id}')">✕</button>
              </div>
            </div>
          `).join('') : '<div class="small">No AI blocks scheduled yet. Click <b>📅 Block</b> on any bottleneck or <b>Auto-Schedule Top 3</b> to lock focus sessions onto your Calendar!</div>'}
        </div>

        <div class="ai-intel-card">
          <b style="color:var(--primary2)">💡 Strategic Forecast &amp; ${ai.goalHrs}h/day Smart Split</b>
          <div class="small" style="margin-top:5px;line-height:1.5">${roadmap.advice}</div>
          <div class="chip-row" style="margin-top:10px">
            <span class="tag blue">📖 Theory + NCERT (${ai.highestRoiSub}): ${ai.split.theoryNcertHrs}h</span>
            <span class="tag">📝 Allen / MTG PYQs: ${ai.split.pracHrs}h</span>
            <span class="tag purple">🔁 Spaced Revisions: ${ai.split.revHrs}h</span>
            ${ai.split.backlogHrs > 0 ? `<span class="tag due">⏳ Backlogs: ${ai.split.backlogHrs}h</span>` : ''}
          </div>
        </div>
        ${warnings.map(w => `
          <div class="ai-intel-alert">
            <b style="color:var(--orange)">⚠️ ${esc(w.title)}</b>
            <div class="small" style="margin-top:4px">${esc(w.desc)}</div>
            <div class="row" style="margin-top:10px;justify-content:flex-end">
              <button type="button" class="sm primary" onclick="handleWidgetRescheduleAction()">⚡ Auto-Optimize &amp; Reschedule</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function handleWidgetRescheduleAction() {
  (db.backlogs || []).forEach(b => {
    if (b.target) b.target = plus(b.target, 3);
  });
  saveDB();
  renderAiIntelWidget();
  showToast('⚡ Smart-shifted backlog targets by +3 days');
}

// ── 16. BACKUP, AUTO JSON EXPORT, LOCAL SNAPSHOTS & CSV IMPORT/EXPORT ──
const AUTO_BACKUP_SNAPS_KEY = 'neet_auto_backups_v1';
const AUTO_BACKUP_FREQ_KEY = 'neet_auto_backup_days_v1';
const LAST_JSON_EXPORT_TS_KEY = 'neet_last_json_export_ts_v1';
const AUTO_EXPORT_ATTEMPT_DAY_KEY = 'neet_auto_export_attempt_day_v1';
const BACKUP_BANNER_DISMISS_DAY_KEY = 'neet_backup_banner_dismiss_day_v1';
const MAX_LOCAL_BACKUPS = 5;

function getAutoBackupFreq() {
  const raw = localStorage.getItem(AUTO_BACKUP_FREQ_KEY);
  if (raw === null || raw === '') return 7;
  const n = Number(raw);
  return [0, 1, 3, 7].includes(n) ? n : 7;
}
function setAutoBackupFreq(val) {
  const n = Number(val);
  const safe = [0, 1, 3, 7].includes(n) ? n : 7;
  try { localStorage.setItem(AUTO_BACKUP_FREQ_KEY, String(safe)); } catch (e) {}
  renderAutoBackupUI();
  showToast(safe === 0 ? 'Auto JSON export turned off' : `✓ Auto JSON export set to every ${safe} day(s)`);
}
function getLocalBackupSnapshots() {
  try {
    const raw = JSON.parse(localStorage.getItem(AUTO_BACKUP_SNAPS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}
function persistLocalBackupSnapshots(snaps) {
  let list = snaps.slice(0, MAX_LOCAL_BACKUPS);
  while (list.length > 0) {
    try {
      localStorage.setItem(AUTO_BACKUP_SNAPS_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      list = list.slice(0, -1);
    }
  }
  return false;
}
function hasRealTrackerData() {
  return (db?.classes?.length || 0) > 0
    || (db?.practice?.length || 0) > 0
    || (db?.mockTests?.length || 0) > 0
    || Object.keys(db?.chapterTracker || {}).length > 0;
}
function buildFullBackupPayload() {
  return {
    ...db,
    studySessions: studyStore(),
    backupTimestamp: new Date().toISOString(),
    version: 'neet-nebula-os-v4'
  };
}
function saveAutoLocalSnapshot(reason = 'daily', force = false) {
  if (!hasRealTrackerData() && !force) return null;
  const ds = today();
  const snaps = getLocalBackupSnapshots();
  if (!force && snaps.some(s => s.date === ds)) return snaps.find(s => s.date === ds) || null;
  const json = JSON.stringify(buildFullBackupPayload());
  const snap = {
    id: `snap-${Date.now()}`,
    date: ds,
    ts: Date.now(),
    reason,
    sizeKB: Math.max(1, Math.round(json.length / 1024)),
    json
  };
  const next = [snap, ...snaps.filter(s => s.id !== snap.id)];
  if (!persistLocalBackupSnapshots(next)) {
    if (force) showToast('Browser storage full — download a JSON file instead.', true);
    return null;
  }
  renderAutoBackupUI();
  if (force) showToast(`✓ Saved local snapshot (${snap.sizeKB} KB)`);
  return snap;
}
function downloadJsonText(payload, filename) {
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { try { document.body.removeChild(a); } catch (e) {} URL.revokeObjectURL(url); }, 450);
}
function exportJSON(isAuto = false) {
  try {
    const payload = JSON.stringify(buildFullBackupPayload(), null, 2);
    if (!isAuto) {
      const rawBox = document.getElementById('rawJsonArea');
      if (rawBox) rawBox.value = payload;
    }
    const filename = isAuto
      ? `neet_nebula_os_auto_backup_${today()}.json`
      : `neet_nebula_os_backup_${today()}.json`;
    downloadJsonText(payload, filename);
    try { localStorage.setItem(LAST_JSON_EXPORT_TS_KEY, String(Date.now())); } catch (e) {}
    saveAutoLocalSnapshot(isAuto ? 'auto-export' : 'manual', false);
    const msgEl = document.getElementById('backupStatusMsg');
    if (msgEl) {
      msgEl.textContent = isAuto
        ? `✓ Auto JSON backup exported (${Math.round(payload.length / 1024)} KB).`
        : `✓ Backup file downloaded (${Math.round(payload.length / 1024)} KB).`;
    }
    renderAutoBackupUI();
    showToast(isAuto ? '💾 Auto JSON backup downloaded' : '✓ JSON backup downloaded');
    return true;
  } catch (err) {
    if (!isAuto) showToast('Use "Copy Backup JSON" below.', true);
    return false;
  }
}
function downloadAutoBackupSnapshot(id) {
  const s = getLocalBackupSnapshots().find(x => x.id === id);
  if (!s) return showToast('Snapshot not found.', true);
  downloadJsonText(s.json, `neet_nebula_os_snapshot_${s.date}.json`);
  try { localStorage.setItem(LAST_JSON_EXPORT_TS_KEY, String(Date.now())); } catch (e) {}
  renderAutoBackupUI();
  showToast(`✓ Downloaded snapshot (${s.date})`);
}
function restoreAutoBackupSnapshot(id) {
  const s = getLocalBackupSnapshots().find(x => x.id === id);
  if (!s) return showToast('Snapshot not found.', true);
  openConfirmModal(
    'Restore Local Snapshot',
    `Restore data from ${s.date} (${s.sizeKB} KB)? Your current state will be saved as a safety snapshot first.`,
    () => {
      try {
        saveAutoLocalSnapshot('pre-restore', true);
        applyRestoredObject(JSON.parse(s.json));
        const msgEl = document.getElementById('backupStatusMsg');
        if (msgEl) msgEl.textContent = `✓ Restored snapshot from ${s.date}!`;
        showToast(`✓ Restored backup from ${s.date}`);
      } catch (err) {
        showToast('Snapshot restore failed: ' + err.message, true);
      }
    },
    'Restore Snapshot',
    false
  );
}
function deleteAutoBackupSnapshot(id) {
  const next = getLocalBackupSnapshots().filter(x => x.id !== id);
  persistLocalBackupSnapshots(next);
  renderAutoBackupUI();
}
function dismissBackupBanner() {
  try { localStorage.setItem(BACKUP_BANNER_DISMISS_DAY_KEY, today()); } catch (e) {}
  renderAutoBackupUI();
}
function isJsonBackupOverdue() {
  const freq = getAutoBackupFreq();
  if (freq <= 0 || !hasRealTrackerData()) return false;
  const lastTs = Number(localStorage.getItem(LAST_JSON_EXPORT_TS_KEY) || 0);
  return !lastTs || (Date.now() - lastTs >= freq * 86400000);
}
function renderAutoBackupUI() {
  const freq = getAutoBackupFreq();
  const sel = document.getElementById('autoBackupFreqSel');
  if (sel) sel.value = String(freq);
  const lastTs = Number(localStorage.getItem(LAST_JSON_EXPORT_TS_KEY) || 0);
  const snaps = getLocalBackupSnapshots();
  const metaEl = document.getElementById('autoBackupMeta');
  if (metaEl) {
    const lastStr = lastTs ? new Date(lastTs).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Never';
    const nextStr = freq === 0
      ? 'Auto-export off'
      : lastTs
        ? `Next auto: ${new Date(lastTs + freq * 86400000).toLocaleDateString([], { month: 'short', day: 'numeric' })}`
        : 'Due on next load';
    metaEl.textContent = `Last JSON file: ${lastStr} · ${nextStr} · ${snaps.length}/${MAX_LOCAL_BACKUPS} local snapshot(s)`;
  }
  const listEl = document.getElementById('autoBackupList');
  if (listEl) {
    listEl.innerHTML = snaps.length
      ? snaps.map(s => {
          const tStr = new Date(s.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          return `<div class="backup-snap-row">
            <div><b>${esc(s.date)}</b> <span class="small">· ${esc(tStr)} · ${s.sizeKB} KB · ${esc(s.reason)}</span></div>
            <div class="row" style="gap:4px;flex-wrap:nowrap">
              <button type="button" class="sm" style="padding:3px 7px;font-size:10.5px" onclick="downloadAutoBackupSnapshot('${esc(s.id)}')">⬇</button>
              <button type="button" class="sm primary" style="padding:3px 7px;font-size:10.5px" onclick="restoreAutoBackupSnapshot('${esc(s.id)}')">↺ Restore</button>
              <button type="button" class="sm danger" style="padding:3px 6px;font-size:10.5px" onclick="deleteAutoBackupSnapshot('${esc(s.id)}')">✕</button>
            </div>
          </div>`;
        }).join('')
      : '<div class="small" style="padding:6px 0">No local snapshots yet — one saves automatically each day.</div>';
  }
  const banner = document.getElementById('homeBackupBanner');
  if (banner) {
    const dismissed = localStorage.getItem(BACKUP_BANNER_DISMISS_DAY_KEY) === today();
    const show = isJsonBackupOverdue() && !dismissed;
    banner.style.display = show ? 'flex' : 'none';
    if (show) {
      const daysAgo = lastTs ? Math.floor((Date.now() - lastTs) / 86400000) : null;
      const txt = banner.querySelector('#homeBackupBannerText');
      if (txt) {
        txt.innerHTML = daysAgo === null
          ? '<b>Backup reminder:</b> Download a JSON backup of your NEET logs.'
          : `<b>Backup due:</b> Last JSON export was <b>${daysAgo}d ago</b>.`;
      }
    }
  }
}
function maybeRunAutoBackupOnBoot() {
  if (window.__NEET_TEST_MODE) return;
  saveAutoLocalSnapshot('daily', false);
  if (isJsonBackupOverdue() && localStorage.getItem(AUTO_EXPORT_ATTEMPT_DAY_KEY) !== today()) {
    try { localStorage.setItem(AUTO_EXPORT_ATTEMPT_DAY_KEY, today()); } catch (e) {}
    exportJSON(true);
  }
  renderAutoBackupUI();
}

function populateRawJsonArea() {
  const payload = JSON.stringify(buildFullBackupPayload(), null, 2);
  document.getElementById('rawJsonArea').value = payload;
  document.getElementById('backupStatusMsg').textContent = '✓ Current tracker JSON loaded into the box below.';
}

function copyJSONBackup() {
  const payload = JSON.stringify(buildFullBackupPayload(), null, 2);
  const rawBox = document.getElementById('rawJsonArea');
  if (rawBox) {
    rawBox.value = payload;
    rawBox.select();
    try { document.execCommand('copy'); } catch (e) {}
  }
  document.getElementById('backupStatusMsg').textContent = '✓ Full JSON backup copied to clipboard!';
  showToast('✓ JSON copied to clipboard');
}

function applyRestoredObject(parsed) {
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON object');
  if (!Array.isArray(parsed.classes) && !parsed.twoSlotQueues && !parsed.currentChapters) {
    throw new Error('Missing tracker fields in JSON');
  }
  if (Array.isArray(parsed.studySessions)) {
    localStorage.setItem('neet_study_sessions', JSON.stringify(parsed.studySessions));
  }
  localStorage.setItem(KEY, JSON.stringify(parsed));
  db = loadDB(parsed);
  saveDB();
  renderStudyHours();
  renderStreakHeatmap();
}

function restoreJSON(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const parsed = JSON.parse(r.result);
      applyRestoredObject(parsed);
      document.getElementById('backupStatusMsg').textContent = '✓ Backup restored from file!';
      showToast('✓ Backup restored successfully!');
    } catch (err) {
      showToast('Invalid JSON backup file: ' + err.message, true);
    } finally {
      e.target.value = '';
    }
  };
  r.readAsText(f);
}

function restoreFromPastedJSON() {
  const raw = document.getElementById('rawJsonArea').value.trim();
  if (!raw) return showToast('Paste your JSON backup into the box first.', true);
  try {
    const parsed = JSON.parse(raw);
    applyRestoredObject(parsed);
    document.getElementById('backupStatusMsg').textContent = '✓ Backup restored from pasted JSON!';
    showToast('✓ Backup restored from pasted JSON!');
  } catch (err) {
    showToast('Invalid pasted JSON: ' + err.message, true);
  }
}

function exportCSV() {
  const lines = ['subject,chapter,lecture,date,status,duration,notes,sourceType'];
  db.classes.forEach(c => {
    lines.push([c.subject, c.chapter, c.lecture, c.date, c.status, c.duration, c.topic, c.sourceType].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = `neet_lectures_export_${today()}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
  showToast('✓ Lectures CSV exported');
}

function parseCSV(s) {
  let rows = [], row = [], v = '', q = false;
  for (let i = 0; i < s.length; i++) {
    let c = s[i];
    if (c === '"' && s[i + 1] === '"' && q) { v += '"'; i++; }
    else if (c === '"') q = !q;
    else if (c === ',' && !q) { row.push(v); v = ''; }
    else if ((c === '\n' || c === '\r') && !q) {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(v); if (row.some(x => x.trim())) rows.push(row); row = []; v = '';
    } else v += c;
  }
  row.push(v); if (row.some(x => x.trim())) rows.push(row);
  return rows;
}
function loadCSVFile(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { document.getElementById('csvText').value = r.result; };
  r.readAsText(f);
}
function importCSV() {
  const rows = parseCSV(document.getElementById('csvText').value.trim());
  if (rows.length < 2) return showToast('Paste CSV with header and at least one row.', true);
  const h = rows.shift().map(x => x.trim().toLowerCase());
  const idx = k => h.indexOf(k);
  const defSrc = document.getElementById('csvDefaultSource').value;
  let added = 0, skipped = 0;
  rows.forEach(r => {
    const subject = (r[idx('subject')] || 'Botany').trim();
    const chapter = (r[idx('chapter')] || '').trim();
    if (!chapter) return;
    let rawLec = (r[idx('lecture')] || '').trim();
    if (rawLec.endsWith('.0')) rawLec = rawLec.slice(0, -2);
    const date = (r[idx('date')] || today()).trim();
    const sig1 = `${subject}||${chapter}||${rawLec}||${date}`;
    const sig2 = `${subject}||${chapter}||${rawLec.padStart(2, '0')}||${date}`;
    const isCanonical = CANONICAL_SIGS.has(sig1) || CANONICAL_SIGS.has(sig2);
    if (isCanonical && db.classes.some(c => `${c.subject}||${c.chapter}||${c.lecture}||${c.date}` === sig1 || `${c.subject}||${c.chapter}||${c.lecture}||${c.date}` === sig2)) {
      skipped++;
      return;
    }
    const sourceType = isCanonical ? 'imported' : defSrc;
    db.classes.push({
      id: 'csv-' + Date.now() + '-' + Math.random().toString(16).slice(2, 6),
      subject,
      chapter,
      lecture: rawLec,
      date,
      status: (r[idx('status')] || 'completed').toLowerCase(),
      duration: r[idx('duration')] || '',
      topic: r[idx('notes')] || chapter,
      sourceType,
      revisions: {}
    });
    added++;
  });
  saveDB();
  document.getElementById('importMsg').textContent = `Imported ${added} new row(s) (${skipped} duplicates skipped).`;
  showToast(`✓ Imported ${added} lectures`);
}

function importScreenTimeCsv(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    const rows = parseCSV(r.result.trim());
    if (rows.length < 2) return showToast('CSV needs header + data rows (date,hours).', true);
    const arr = studyStore();
    let count = 0;
    rows.slice(1).forEach(row => {
      const d = (row[0] || '').trim().slice(0, 10);
      const h = parseFloat(row[1]);
      if (/^\d{4}-\d{2}-\d{2}$/.test(d) && isFinite(h) && h > 0) {
        addStudyHours(d, h);
        count++;
      }
    });
    renderStudyHours();
    renderStreakHeatmap();
    renderHomeDashboard();
    showToast(`✓ Imported ${count} screen-time study logs`);
  };
  r.readAsText(f);
}

// ── 17. NON-BLOCKING FIREBASE REALTIME SYNC & COMMAND PALETTE ──
const FB_CFG_KEY = 'neet_tracker_fb_cfg_v1';
const DEFAULT_FB_WEB_CFG = {
  apiKey: '', // Entered once in browser Settings / sign-in prompt and stored only in localStorage
  authDomain: 'neet-tracker-2028.firebaseapp.com',
  databaseURL: 'https://neet-tracker-2028-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'neet-tracker-2028',
  storageBucket: 'neet-tracker-2028.firebasestorage.app',
  messagingSenderId: '171573390450',
  appId: '1:171573390450:web:70391953d93fef8f8466eb'
};
let fbConfig = {
  enabled: true,
  url: DEFAULT_FB_WEB_CFG.databaseURL,
  node: 'neet_os_state',
  apiKey: '',
  authDomain: DEFAULT_FB_WEB_CFG.authDomain,
  projectId: DEFAULT_FB_WEB_CFG.projectId,
  appId: DEFAULT_FB_WEB_CFG.appId,
  authMethod: '',
  authEmail: '',
  authUid: '',
  authToken: '',
  idToken: '',
  refreshToken: '',
  idTokenExp: 0
};
try {
  const savedFb = localStorage.getItem(FB_CFG_KEY);
  if (savedFb) {
    const parsedFb = JSON.parse(savedFb);
    fbConfig = { ...fbConfig, ...parsedFb };
    if (!fbConfig.authDomain) fbConfig.authDomain = DEFAULT_FB_WEB_CFG.authDomain;
    if (!fbConfig.projectId) fbConfig.projectId = DEFAULT_FB_WEB_CFG.projectId;
    if (!fbConfig.appId) fbConfig.appId = DEFAULT_FB_WEB_CFG.appId;
  }
} catch (e) {}

let fbPushTimer = null;
let fbEventSource = null;
let fbApplyingCloud = false;
let fbLastSyncTime = null;
let fbPendingPush = false;
let fbLastPushedTs = 0;
let fbSyncInFlight = false;
let fbQueuedWhileInFlight = false;
let fbAuthSdk = null;
let fbAuthInstance = null;
let fbAuthListenerBound = false;
let fbGoogleSigningIn = false;

function saveFbConfig() {
  try { localStorage.setItem(FB_CFG_KEY, JSON.stringify(fbConfig)); } catch (e) {}
}
function fbAuthToken() {
  return (fbConfig.idToken || fbConfig.authToken || '').trim();
}
function isFbAuthProtected() {
  return Boolean(fbAuthToken());
}
function fbRulesSnippet() {
  const email = (fbConfig.authEmail || '').trim();
  const uid = (fbConfig.authUid || '').trim();
  const node = String(fbConfig.node || 'neet_os_state').trim().replace(/^\/+|\/+$/g, '') || 'neet_os_state';
  const cond = email
    ? `auth != null && auth.token.email === '${email}' && auth.token.email_verified === true`
    : uid
      ? `auth != null && auth.uid === '${uid}'`
      : `auth != null && auth.token.email === 'YOUR_GMAIL_HERE' && auth.token.email_verified === true`;
  return JSON.stringify({
    rules: {
      [node]: {
        '.read': cond,
        '.write': cond
      }
    }
  }, null, 2);
}
let fbAuthInitKey = '';
function getConfiguredFbApiKey() {
  return (document.getElementById('fbApiKey')?.value || fbConfig.apiKey || '').trim();
}
function clearSavedFbApiKey() {
  fbConfig.apiKey = '';
  fbAuthSdk = null;
  fbAuthInstance = null;
  fbAuthListenerBound = false;
  fbAuthInitKey = '';
  const ak = document.getElementById('fbApiKey');
  if (ak) ak.value = '';
  saveFbConfig();
}
function isExpiredOrInvalidApiKeyError(err) {
  const txt = `${err?.code || ''} ${err?.message || ''}`.toLowerCase();
  return txt.includes('api-key-expired') || txt.includes('api_key_expired') || txt.includes('invalid-api-key') || txt.includes('api_key_invalid');
}
function openFbApiKeyPrompt(continueGoogle = true, note = '') {
  openModal(`
    <h2>🔑 Enter Firebase Web API Key</h2>
    ${note ? `<div class="notice" style="margin:6px 0 8px">${esc(note)}</div>` : ''}
    <p class="small">Paste your active <b>NEET Tracker Web (Restricted)</b> key once on this device. It is saved <b>only in this browser's localStorage</b>.</p>
    <p class="small" style="margin-top:6px">Find it in Google Cloud Console → <b>APIs &amp; Services → Credentials → Show key</b>.</p>
    <div class="field" style="margin-top:10px">
      <label for="fbKeyPromptInput">Firebase Web API Key</label>
      <input id="fbKeyPromptInput" type="password" placeholder="Paste your new Web API Key" autocomplete="off" value="${esc(fbConfig.apiKey || '')}">
    </div>
    <div class="row" style="margin-top:14px;justify-content:flex-end;gap:8px">
      <button type="button" onclick="closeEditModal()">Cancel</button>
      <button type="button" class="primary" onclick="saveFbApiKeyFromPrompt(${continueGoogle ? 'true' : 'false'})">${continueGoogle ? 'Save & Sign In' : 'Save Key'}</button>
    </div>
  `);
  setTimeout(() => document.getElementById('fbKeyPromptInput')?.focus(), 60);
}
function saveFbApiKeyFromPrompt(continueGoogle = true) {
  const val = (document.getElementById('fbKeyPromptInput')?.value || '').trim();
  if (!val) return showToast('Paste your Firebase Web API Key first.', true);
  if (val !== fbAuthInitKey) {
    fbAuthSdk = null;
    fbAuthInstance = null;
    fbAuthListenerBound = false;
  }
  fbConfig.apiKey = val;
  saveFbConfig();
  const ak = document.getElementById('fbApiKey');
  if (ak) ak.value = val;
  closeEditModal();
  syncFirebaseSettingsUI();
  showToast('✓ Web API Key saved locally on this device');
  if (continueGoogle) signInWithGoogleAuth();
}
async function ensureFirebaseAuthSdk() {
  const apiKey = getConfiguredFbApiKey();
  if (!apiKey) throw new Error('Missing Firebase Web API Key');
  if (fbAuthSdk && fbAuthInstance && fbAuthInitKey === apiKey) {
    return { sdk: fbAuthSdk, auth: fbAuthInstance };
  }
  const [appMod, authMod] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js')
  ]);
  const appCfg = {
    apiKey,
    authDomain: fbConfig.authDomain || DEFAULT_FB_WEB_CFG.authDomain,
    databaseURL: fbConfig.url || DEFAULT_FB_WEB_CFG.databaseURL,
    projectId: fbConfig.projectId || DEFAULT_FB_WEB_CFG.projectId,
    storageBucket: DEFAULT_FB_WEB_CFG.storageBucket,
    messagingSenderId: DEFAULT_FB_WEB_CFG.messagingSenderId,
    appId: fbConfig.appId || DEFAULT_FB_WEB_CFG.appId
  };
  const existing = appMod.getApps();
  if (existing.length && existing[0]?.options?.apiKey !== apiKey) {
    try { await appMod.deleteApp(existing[0]); } catch (e) {}
    fbAuthListenerBound = false;
  }
  const afterApps = appMod.getApps();
  const app = afterApps.length ? afterApps[0] : appMod.initializeApp(appCfg);
  const auth = authMod.getAuth(app);
  try { await authMod.setPersistence(auth, authMod.browserLocalPersistence); } catch (e) {}
  fbAuthSdk = authMod;
  fbAuthInstance = auth;
  fbAuthInitKey = apiKey;
  if (!fbAuthListenerBound) {
    fbAuthListenerBound = true;
    authMod.onIdTokenChanged(auth, async (user) => {
      if (!user) return;
      try {
        const prevTok = fbConfig.idToken;
        const tok = await user.getIdToken();
        const res = await user.getIdTokenResult();
        fbConfig.authMethod = 'google';
        fbConfig.authEmail = user.email || fbConfig.authEmail;
        fbConfig.authUid = user.uid || fbConfig.authUid;
        fbConfig.idToken = tok;
        fbConfig.idTokenExp = res?.expirationTime ? new Date(res.expirationTime).getTime() : (Date.now() + 3300000);
        saveFbConfig();
        syncFirebaseSettingsUI();
        if (!fbGoogleSigningIn && tok && tok !== prevTok && fbConfig.enabled) {
          startFirebaseSync();
        }
      } catch (e) {}
    });
  }
  return { sdk: authMod, auth };
}
function initGoogleAuthListenerIfNeeded() {
  if (window.__NEET_TEST_MODE) return;
  if (fbConfig.authMethod === 'google' && fbConfig.apiKey) {
    ensureFirebaseAuthSdk().catch(() => {});
  }
}
async function signInWithGoogleAuth() {
  const apiKey = getConfiguredFbApiKey();
  if (!apiKey) {
    openFbApiKeyPrompt(true);
    return;
  }
  fbConfig.apiKey = apiKey;
  saveFbConfig();
  fbGoogleSigningIn = true;
  try {
    setCloudStatusUI('connecting', 'Opening Google Sign-In...');
    const { sdk, auth } = await ensureFirebaseAuthSdk();
    const provider = new sdk.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await sdk.signInWithPopup(auth, provider);
    const user = cred?.user;
    if (!user) throw new Error('No Google user returned');
    const tok = await user.getIdToken(true);
    const res = await user.getIdTokenResult();
    fbConfig.authMethod = 'google';
    fbConfig.authEmail = user.email || '';
    fbConfig.authUid = user.uid || '';
    fbConfig.idToken = tok;
    fbConfig.refreshToken = user.refreshToken || '';
    fbConfig.idTokenExp = res?.expirationTime ? new Date(res.expirationTime).getTime() : (Date.now() + 3300000);
    saveFbConfig();
    syncFirebaseSettingsUI();
    await startFirebaseSync();
    showToast(`🔒 Signed in with Google as ${fbConfig.authEmail}`);
  } catch (err) {
    if (isExpiredOrInvalidApiKeyError(err)) {
      clearSavedFbApiKey();
      setCloudStatusUI('auth', 'Saved API key expired — paste new key');
      openFbApiKeyPrompt(true, 'Your saved API key expired or was deleted. Paste the new "NEET Tracker Web (Restricted)" key below.');
      return;
    }
    const code = err?.code || '';
    const msg = code === 'auth/popup-blocked'
      ? 'Popup blocked — allow popups for this site and tap again.'
      : code === 'auth/popup-closed-by-user'
        ? 'Google Sign-In cancelled.'
        : (err?.message || 'Sign-in failed');
    setCloudStatusUI('auth', msg);
    showToast('Google Sign-In failed: ' + msg, true);
  } finally {
    fbGoogleSigningIn = false;
  }
}
function rtdbSafeKey(k) {
  return String(k)
    .replace(/%/g, '%25')
    .replace(/\./g, '%2E')
    .replace(/\$/g, '%24')
    .replace(/#/g, '%23')
    .replace(/\[/g, '%5B')
    .replace(/\]/g, '%5D')
    .replace(/\//g, '%2F');
}

function rtdbRestoreKey(k) {
  try { return decodeURIComponent(String(k)); } catch (e) { return String(k); }
}

function rtdbTransformKeys(val, encode = true) {
  if (val === null || val === undefined || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(item => rtdbTransformKeys(item, encode));
  const out = {};
  Object.keys(val).forEach(k => {
    const mapped = encode ? rtdbSafeKey(k) : rtdbRestoreKey(k);
    out[mapped] = rtdbTransformKeys(val[k], encode);
  });
  return out;
}

function formatFbHttpError(status) {
  if (status === 401 || status === 403) return 'Auth required — sign in in Settings';
  return `HTTP ${status}`;
}

function setCloudStatusUI(state, msg) {
  const pill = document.getElementById('cloudSyncPill');
  const badge = document.getElementById('settingsCloudBadge');
  const detail = document.getElementById('settingsCloudLastSync');
  const label = state === 'synced'
    ? (isFbAuthProtected() ? '🔒 RTDB: Live' : '🔥 RTDB: Live')
    : state === 'connecting'
      ? '🔥 RTDB: Syncing'
      : state === 'disabled'
        ? 'RTDB: Paused'
        : state === 'auth'
          ? '🔒 RTDB: Sign In'
          : 'RTDB: Local-Safe';
  const cls = `tag ${state === 'synced' ? '' : (state === 'offline' || state === 'auth') ? 'due' : 'blue'}`;
  if (pill) { pill.textContent = label; pill.className = cls; pill.title = msg || label; }
  if (badge) { badge.textContent = msg || label; badge.className = cls; }
  if (detail) {
    const syncStamp = fbLastSyncTime ? ` · Last sync: ${fbLastSyncTime}` : '';
    const chCount = Object.keys(db?.chapterTracker || {}).length;
    detail.textContent = `${msg || label}${syncStamp} · ${(db?.classes || []).length} classes · ${chCount} tracked chapters`;
  }
}

function syncFirebaseSettingsUI() {
  const en = document.getElementById('fbSyncEnabled');
  const ur = document.getElementById('fbDbUrl');
  const nd = document.getElementById('fbSyncNode');
  const ak = document.getElementById('fbApiKey');
  const em = document.getElementById('fbAuthEmail');
  const tk = document.getElementById('fbAuthToken');
  const st = document.getElementById('fbAuthStatus');
  const rb = document.getElementById('fbRulesSnippet');
  const so = document.getElementById('fbSignOutBtn');
  const gBtn = document.getElementById('fbGoogleSignInBtn');
  if (en) en.checked = !!fbConfig.enabled;
  if (ur) ur.value = fbConfig.url || '';
  if (nd) nd.value = fbConfig.node || 'neet_os_state';
  if (ak && !ak.value) ak.value = fbConfig.apiKey || '';
  if (em && !em.value) em.value = fbConfig.authEmail || '';
  if (tk) tk.value = fbConfig.authToken || '';
  const signedIn = Boolean(fbConfig.idToken || fbConfig.authToken);
  if (st) {
    if (fbConfig.idToken && fbConfig.authEmail) {
      st.textContent = `🔒 Signed in as ${fbConfig.authEmail}`;
      st.className = 'tag';
    } else if (fbConfig.authToken) {
      st.textContent = '🔒 Token / DB secret active';
      st.className = 'tag';
    } else {
      st.textContent = '⚠ Sign in to protect your data';
      st.className = 'tag due';
    }
  }
  if (so) so.style.display = signedIn ? 'inline-flex' : 'none';
  if (gBtn) gBtn.style.display = signedIn ? 'none' : 'inline-flex';
  if (rb) rb.textContent = fbRulesSnippet();
  if (typeof renderAutoBackupUI === 'function') renderAutoBackupUI();
  if (window.NeetFullstack && typeof window.NeetFullstack.renderCard === 'function') window.NeetFullstack.renderCard();
}

function fbEndpoint() {
  const base = String(fbConfig.url || '').trim().replace(/\/+$/, '');
  const node = String(fbConfig.node || 'neet_os_state').trim().replace(/^\/+|\/+$/g, '');
  if (!base || !node) return '';
  const tok = fbAuthToken();
  return tok ? `${base}/${node}.json?auth=${encodeURIComponent(tok)}` : `${base}/${node}.json`;
}

async function refreshFirebaseIdTokenIfNeeded() {
  if (fbConfig.idToken && fbConfig.idTokenExp && Date.now() < fbConfig.idTokenExp - 120000) {
    return fbEndpoint();
  }
  if (fbAuthInstance && fbAuthInstance.currentUser) {
    try {
      const tok = await fbAuthInstance.currentUser.getIdToken(true);
      const res = await fbAuthInstance.currentUser.getIdTokenResult();
      fbConfig.idToken = tok;
      fbConfig.idTokenExp = res?.expirationTime ? new Date(res.expirationTime).getTime() : (Date.now() + 3300000);
      saveFbConfig();
      syncFirebaseSettingsUI();
      return fbEndpoint();
    } catch (e) {}
  }
  if (!fbConfig.refreshToken || !fbConfig.apiKey) return fbEndpoint();
  try {
    const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(fbConfig.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(fbConfig.refreshToken)}`
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data && data.id_token) {
      fbConfig.idToken = data.id_token;
      fbConfig.refreshToken = data.refresh_token || fbConfig.refreshToken;
      fbConfig.authUid = data.user_id || fbConfig.authUid;
      fbConfig.idTokenExp = Date.now() + ((Number(data.expires_in) || 3600) * 1000);
      saveFbConfig();
      syncFirebaseSettingsUI();
    }
  } catch (e) {}
  return fbEndpoint();
}

async function signInFirebaseAuth() {
  const apiKey = getConfiguredFbApiKey();
  const email = (document.getElementById('fbAuthEmail')?.value || '').trim();
  const passEl = document.getElementById('fbAuthPassword');
  const password = passEl ? passEl.value : '';
  if (!apiKey || !email || !password) {
    return showToast('Enter Web API Key, Email, and Password.', true);
  }
  try {
    setCloudStatusUI('connecting', 'Signing in to Firebase Auth...');
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    });
    const data = await res.json();
    if (!res.ok || !data.idToken) {
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    }
    fbConfig.authMethod = 'password';
    fbConfig.apiKey = apiKey;
    fbConfig.authEmail = data.email || email;
    fbConfig.authUid = data.localId || '';
    fbConfig.idToken = data.idToken;
    fbConfig.refreshToken = data.refreshToken || '';
    fbConfig.idTokenExp = Date.now() + ((Number(data.expiresIn) || 3600) * 1000);
    if (passEl) passEl.value = '';
    saveFbConfig();
    syncFirebaseSettingsUI();
    startFirebaseSync();
    showToast(`🔒 Signed in as ${fbConfig.authEmail}`);
  } catch (err) {
    setCloudStatusUI('auth', `Sign-in failed (${err.message})`);
    showToast('Firebase sign-in failed: ' + err.message, true);
  }
}

function signOutFirebaseAuth() {
  if (fbAuthSdk && fbAuthInstance) {
    try { fbAuthSdk.signOut(fbAuthInstance).catch(() => {}); } catch (e) {}
  }
  fbConfig.authMethod = '';
  fbConfig.idToken = '';
  fbConfig.refreshToken = '';
  fbConfig.idTokenExp = 0;
  fbConfig.authUid = '';
  fbConfig.authEmail = '';
  fbConfig.authToken = '';
  saveFbConfig();
  const tk = document.getElementById('fbAuthToken');
  if (tk) tk.value = '';
  syncFirebaseSettingsUI();
  startFirebaseSync();
  showToast('Signed out of Firebase Auth');
}

function copyFirebaseRulesSnippet() {
  const txt = fbRulesSnippet();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).catch(() => {});
  } else {
    const ta = document.createElement('textarea');
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }
  showToast('✓ Copied Firebase RTDB rules JSON');
}

async function putDbToFirebase(ep) {
  if (!db._ts) db._ts = Date.now();
  const pushTs = db._ts;
  const safePayload = rtdbTransformKeys(db, true);
  const res = await fetch(ep, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(safePayload)
  });
  if (!res.ok) {
    const err = new Error(formatFbHttpError(res.status));
    err.status = res.status;
    throw err;
  }
  fbPendingPush = false;
  fbLastPushedTs = Math.max(fbLastPushedTs, pushTs);
  fbLastSyncTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  setCloudStatusUI('synced', `Live synced to ${fbConfig.node}`);
}

function flushFirebaseKeepalive() {
  if (!fbConfig.enabled || fbApplyingCloud || (!fbPendingPush && !fbSyncInFlight)) return;
  const ep = fbEndpoint();
  if (!ep || !db) return;
  const patchSlice = rtdbTransformKeys({
    _ts: db._ts || Date.now(),
    twoSlotChecks: db.twoSlotChecks || {},
    twoSlotOverrides: db.twoSlotOverrides || {},
    currentChapters: db.currentChapters || {},
    currentChapterItems: db.currentChapterItems || [],
    dailyClassChecks: db.dailyClassChecks || {},
    pwClassOverrides: db.pwClassOverrides || {},
    backlogCompletionLog: db.backlogCompletionLog || [],
    backlogs: db.backlogs || [],
    chapterTracker: db.chapterTracker || {},
    aiTimeBlocks: db.aiTimeBlocks || [],
    pyqExamPreset: db.pyqExamPreset || 'avg',
    pyqWeightOverrides: db.pyqWeightOverrides || {},
    studyLogs: db.studyLogs || {},
    winterChecklist: db.winterChecklist || { checked: {}, notes: {}, bondMins: 90 }
  }, true);
  try {
    const body = JSON.stringify(patchSlice);
    if (body.length < 62000) {
      fetch(ep, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true
      }).catch(() => {});
    }
  } catch (e) {}
}

function pushToFirebaseCloud(immediate = false) {
  if (!fbConfig.enabled || fbApplyingCloud) return;
  if (!fbEndpoint()) return;
  fbPendingPush = true;
  clearTimeout(fbPushTimer);
  setCloudStatusUI('connecting', 'Syncing to Firebase RTDB...');
  const runPush = async () => {
    if (fbSyncInFlight) {
      fbQueuedWhileInFlight = true;
      return;
    }
    fbSyncInFlight = true;
    fbQueuedWhileInFlight = false;
    try {
      const ep = await refreshFirebaseIdTokenIfNeeded();
      await putDbToFirebase(ep);
    } catch (err) {
      const isAuthErr = err && (err.status === 401 || err.status === 403);
      setCloudStatusUI(isAuthErr ? 'auth' : 'offline', isAuthErr ? err.message : `Offline (${err.message})`);
    } finally {
      fbSyncInFlight = false;
      if (fbQueuedWhileInFlight) {
        fbQueuedWhileInFlight = false;
        pushToFirebaseCloud(true);
      }
    }
  };
  if (immediate) runPush();
  else fbPushTimer = setTimeout(runPush, 120);
}

window.addEventListener('pagehide', flushFirebaseKeepalive);
window.addEventListener('beforeunload', flushFirebaseKeepalive);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushFirebaseKeepalive();
});

async function manualCloudPush() {
  const ep = await refreshFirebaseIdTokenIfNeeded();
  if (!ep) return showToast('Enter Firebase Database URL & Sync Node first.', true);
  try {
    setCloudStatusUI('connecting', 'Pushing to Firebase RTDB...');
    await putDbToFirebase(ep);
    showToast('✓ Pushed local state to Firebase RTDB');
  } catch (err) {
    const isAuthErr = err && (err.status === 401 || err.status === 403);
    setCloudStatusUI(isAuthErr ? 'auth' : 'offline', isAuthErr ? err.message : `Offline (${err.message})`);
    showToast('Cloud push failed: ' + err.message, true);
  }
}

async function manualCloudPull() {
  const ep = await refreshFirebaseIdTokenIfNeeded();
  if (!ep) return showToast('Enter Firebase Database URL & Sync Node first.', true);
  try {
    setCloudStatusUI('connecting', 'Pulling from Firebase RTDB...');
    const res = await fetch(ep, { cache: 'no-store' });
    if (!res.ok) {
      const err = new Error(formatFbHttpError(res.status));
      err.status = res.status;
      throw err;
    }
    const rawCloud = await res.json();
    const cloudData = rawCloud ? rtdbTransformKeys(rawCloud, false) : null;
    if (!cloudData || typeof cloudData !== 'object') return showToast('No cloud snapshot found yet.', true);
    fbApplyingCloud = true;
    db = loadDB(cloudData);
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
    renderAll();
    renderStudyHours();
    renderStreakHeatmap();
    fbApplyingCloud = false;
    fbLastSyncTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setCloudStatusUI('synced', `Pulled from ${fbConfig.node}`);
    showToast('✓ Synced latest data from Firebase RTDB');
  } catch (err) {
    fbApplyingCloud = false;
    const isAuthErr = err && (err.status === 401 || err.status === 403);
    setCloudStatusUI(isAuthErr ? 'auth' : 'offline', isAuthErr ? err.message : `Offline (${err.message})`);
    showToast('Cloud pull failed: ' + err.message, true);
  }
}

function saveFirebaseConfigFromUI() {
  const nextApiKey = (document.getElementById('fbApiKey')?.value || fbConfig.apiKey || '').trim();
  if (nextApiKey !== fbAuthInitKey) {
    fbAuthSdk = null;
    fbAuthInstance = null;
    fbAuthListenerBound = false;
  }
  fbConfig = {
    ...fbConfig,
    enabled: Boolean(document.getElementById('fbSyncEnabled')?.checked),
    url: (document.getElementById('fbDbUrl')?.value || '').trim().replace(/\/+$/, ''),
    node: (document.getElementById('fbSyncNode')?.value || 'neet_os_state').trim(),
    apiKey: nextApiKey,
    authEmail: (document.getElementById('fbAuthEmail')?.value || fbConfig.authEmail || '').trim(),
    authToken: (document.getElementById('fbAuthToken')?.value || '').trim()
  };
  saveFbConfig();
  syncFirebaseSettingsUI();
  startFirebaseSync();
  showToast(fbConfig.enabled ? '✓ Firebase RTDB config saved & reconnecting' : 'Firebase sync paused (local-only)');
}

async function startFirebaseSync() {
  if (fbEventSource) { try { fbEventSource.close(); } catch (e) {} fbEventSource = null; }
  if (!fbConfig.enabled) {
    setCloudStatusUI('disabled', 'Cloud sync paused (local-only)');
    return;
  }
  const ep = await refreshFirebaseIdTokenIfNeeded();
  if (!ep) return;
  setCloudStatusUI('connecting', 'Connecting to Firebase RTDB...');
  try {
    const res = await fetch(ep, { cache: 'no-store' });
    if (!res.ok) {
      const err = new Error(formatFbHttpError(res.status));
      err.status = res.status;
      throw err;
    }
    const rawCloud = await res.json();
    const cloudData = rawCloud ? rtdbTransformKeys(rawCloud, false) : null;
    if (cloudData && typeof cloudData === 'object') {
      const tinyBlankWipe = Boolean(cloudData.blankMode && (cloudData.classes || []).length <= 2 && (db.classes || []).length > 10);
      const cloudNewer = !tinyBlankWipe && cloudData._ts && (!db._ts || cloudData._ts > db._ts);
      const localNewer = (db._ts && (!cloudData._ts || db._ts > cloudData._ts)) || tinyBlankWipe;
      const studyLogsChanged = !tinyBlankWipe && cloudData.studyLogs && JSON.stringify(cloudData.studyLogs) !== JSON.stringify(db.studyLogs || {});
      if (cloudNewer) {
        fbApplyingCloud = true;
        db = loadDB(cloudData);
        try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
        renderAll();
        renderStudyHours();
        renderStreakHeatmap();
        fbApplyingCloud = false;
      } else if (!localNewer && studyLogsChanged) {
        fbApplyingCloud = true;
        db.studyLogs = { ...(db.studyLogs || {}), ...cloudData.studyLogs };
        try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
        renderHomeDashboard();
        renderStudyHours();
        renderStreakHeatmap();
        fbApplyingCloud = false;
      }
      if (localNewer || !cloudData._ts) {
        await putDbToFirebase(ep);
      } else {
        fbLastSyncTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setCloudStatusUI('synced', `Live synced to ${fbConfig.node}`);
      }
    } else {
      await putDbToFirebase(ep);
    }

    if (typeof EventSource !== 'undefined') {
      fbEventSource = new EventSource(ep);
      fbEventSource.addEventListener('put', evt => {
        try {
          const payload = JSON.parse(evt.data);
          if (!payload || !payload.data || payload.path !== '/') return;
          const incoming = rtdbTransformKeys(payload.data, false);
          const tinyBlankWipe = Boolean(incoming.blankMode && (incoming.classes || []).length <= 2 && (db.classes || []).length > 10);
          if (!tinyBlankWipe && incoming._ts && (!db._ts || incoming._ts > db._ts)) {
            fbApplyingCloud = true;
            db = loadDB(incoming);
            try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
            renderAll();
            renderStudyHours();
            renderStreakHeatmap();
            fbApplyingCloud = false;
            fbLastSyncTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            setCloudStatusUI('synced', `Live update from ${fbConfig.node}`);
          }
        } catch (e) {}
      });
      fbEventSource.onerror = () => {
        if (fbEventSource && fbEventSource.readyState === 2) {
          setCloudStatusUI('offline', 'Cloud stream closed (local-safe mode)');
        }
      };
    }
  } catch (err) {
    const isAuthErr = err && (err.status === 401 || err.status === 403);
    setCloudStatusUI(isAuthErr ? 'auth' : 'offline', isAuthErr ? err.message : `Local-safe mode (${err.message})`);
  }
}

window.addEventListener('online', () => {
  if (fbConfig.enabled) startFirebaseSync();
});

const _origSaveDB = saveDB;
saveDB = function(skipRender = false) {
  _origSaveDB(skipRender);
  if (!fbApplyingCloud && !window.__NEET_TEST_MODE) pushToFirebaseCloud(true);
};

// ── 18. MASTER RENDER & INITIALIZATION ──
function renderAll() {
  if (window.__NEET_TEST_MODE) return;
  syncCurrentChaptersFromClassTracker(false);

  const impCount = db.classes.filter(c => c.sourceType === 'imported').length;
  const manCount = db.classes.filter(c => c.sourceType === 'manual').length;
  document.getElementById('statTotal').textContent = db.classes.length;
  document.getElementById('statTotalSub').textContent = `${impCount} Imported · ${manCount} Manual`;

  const ds = today();
  const dueList = getUnifiedRevisions().filter(r => !r.done && r.date <= ds);
  document.getElementById('statDue').textContent = dueList.length;

  const activeCurCount = SUBS.filter(s => (db.currentChapters[s] || '').trim()).length;
  document.getElementById('statCurCount').textContent = `${activeCurCount} / 4`;

  const pAtt = db.practice.reduce((s, p) => s + (+p.attempted || 0), 0);
  const pCor = db.practice.reduce((s, p) => s + (+p.correct || 0), 0);
  document.getElementById('statAcc').textContent = pAtt ? Math.round((pCor / pAtt) * 100) + '%' : '—';
  document.getElementById('statAccSub').textContent = pAtt ? `${pCor} correct of ${pAtt} MCQs` : 'Log Practice & Mistake Vault';

  renderHomeDashboard();
  const activeTabId = document.querySelector('.content.active')?.id || 'home';
  if (activeTabId === 'dashboard') renderDashboard();
  else if (activeTabId === 'revisions' || activeTabId === 'currentChapter') {
    renderOneSlotTab();
    renderCurrentChapterTab();
  }
  else if (activeTabId === 'classes') renderClasses();
  else if (activeTabId === 'mockAnalytics') { renderMockTests(); renderAnalyticsCharts(); }
  else if (activeTabId === 'practice' || activeTabId === 'mistakes') { renderPractice(); renderMistakeVault(); }
  else if (activeTabId === 'backlog') {
    renderBacklogs();
    if (typeof renderWinterChecklist === 'function') renderWinterChecklist();
  }
  else if (activeTabId === 'calendar') renderCalendar();
  else if (activeTabId === 'tracker') renderChapterTracker();
  else if (activeTabId === 'aiIntel') renderAiIntelWidget();
}

let _lastResizeWidth = window.innerWidth;
window.addEventListener('resize', () => {
  const activeTag = document.activeElement?.tagName;
  const isEditing = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
  if (isEditing && Math.abs(window.innerWidth - _lastResizeWidth) < 4) return;
  _lastResizeWidth = window.innerWidth;
  clearTimeout(window._rz);
  window._rz = setTimeout(() => {
    renderOverviewCharts();
    renderAnalyticsCharts();
    drawMockScoreChart();
    if (typeof drawStudyHoursChart === 'function') drawStudyHoursChart();
  }, 150);
});

window.addEventListener('DOMContentLoaded', () => {
  if (window.__NEET_TEST_MODE) return;
  let savedTheme = localStorage.getItem('neet_theme_v2') || 'space';
  if (savedTheme === 'daylight') savedTheme = 'light';
  if (savedTheme === 'aurora-lab') savedTheme = 'aurora';
  document.documentElement.dataset.theme = savedTheme;
  if (typeof syncThemeSystemBar === 'function') syncThemeSystemBar(savedTheme);
  const savedFont = localStorage.getItem('neet_font_v1') || 'inter';
  document.documentElement.dataset.font = savedFont;

  const dToday = today();
  ['curDateInput', 'cDate', 'mtDate', 'pDate', 'manualStudyDate'].forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.value) el.value = dToday;
  });

function mountSubpageBackBars() {
  const defs = [
    ['revisions', 'Revision'],
    ['currentChapter', 'Current Chapter'],
    ['classes', 'Classes'],
    ['calendar', 'Calendar & Schedule'],
    ['mockAnalytics', 'Mock Tests'],
    ['backlog', 'Backlog & Winter Plan']
  ];
  defs.forEach(([id, title]) => {
    const sec = document.getElementById(id);
    if (!sec || sec.querySelector('.subpage-bar')) return;
    const bar = document.createElement('div');
    bar.className = 'subpage-bar';
    bar.innerHTML = `<div class="subpage-bar-left">
      <button type="button" class="subpage-back" onclick="showTab('home')">← Home</button>
      <h2 class="subpage-title">${esc(title)}</h2>
    </div>`;
    sec.insertBefore(bar, sec.firstChild);
  });
}

  syncSettingsControls();
  mountSubpageBackBars();
  renderAll();
  populateClassChapterDropdown();
  renderStudyHours();
  renderStreakHeatmap();
  if (typeof restorePersistedTimers === 'function') restorePersistedTimers();
  renderAutoBackupUI();
  initGoogleAuthListenerIfNeeded();
  startFirebaseSync();
  setTimeout(() => { maybeRunAutoBackupOnBoot(); }, 2200);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
