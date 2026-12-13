// Automated Unit & Integration Test Suite for NEET Tracker Modular Codebase
(function () {
  function assert(cond, msg) {
    if (!cond) throw new Error(msg || 'Assertion failed');
  }
  function assertEqual(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error(`${msg || 'Mismatch'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  }

  const tests = [];
  function test(name, fn) {
    tests.push({ name, fn });
  }

  test('FULL_NEET_SYLLABUS sums cleanly to 180 Questions (720 Marks)', () => {
    const sums = { Botany: 0, Zoology: 0, Chemistry: 0, Physics: 0 };
    const seen = new Set();
    FULL_NEET_SYLLABUS.forEach(([sub, ch, yld, unit, cls, avgQs]) => {
      assert(sums[sub] !== undefined, 'Valid subject: ' + sub);
      assert(['High', 'Medium', 'Low'].includes(yld), 'Valid yield: ' + yld);
      assert(['11', '12'].includes(cls), 'Valid class: ' + cls);
      assert(unit && unit.length > 1, 'Non-empty unit for ' + ch);
      const k = sub + '||' + ch;
      assert(!seen.has(k), 'Duplicate syllabus chapter: ' + k);
      seen.add(k);
      sums[sub] += Number(avgQs);
    });
    assertEqual(Math.round(sums.Botany), 45, 'Botany Qs');
    assertEqual(Math.round(sums.Zoology), 45, 'Zoology Qs');
    assertEqual(Math.round(sums.Chemistry), 45, 'Chemistry Qs');
    assertEqual(Math.round(sums.Physics), 45, 'Physics Qs');
  });

  test('PYQ Year Presets & Custom Per-Chapter Overrides resolve correctly', () => {
    db.pyqExamPreset = 'avg';
    db.pyqWeightOverrides = {};
    assertEqual(getChapterPyqWeight('Physics', 'Current Electricity', 3.0), 3.0, 'Baseline avg Qs');

    db.pyqExamPreset = '2025';
    assertEqual(getChapterPyqWeight('Physics', 'Current Electricity', 3.0), 4.0, 'NEET 2025 preset Qs');

    setChapterPyqWeightOverride(encodeURIComponent('Physics||Current Electricity'), '5.5');
    assertEqual(getChapterPyqWeight('Physics', 'Current Electricity', 3.0), 5.5, 'Manual override Qs');

    setChapterPyqWeightOverride(encodeURIComponent('Physics||Current Electricity'), '');
    assertEqual(getChapterPyqWeight('Physics', 'Current Electricity', 3.0), 4.0, 'Cleared override falls back to preset');

    resetPyqWeightOverrides();
    db.pyqExamPreset = 'avg';
  });

  test('Chapter Tracker NCERT Read Count backward compatibility & Mastery calculation', () => {
    assertEqual(getTrackerNcertReads(null), 0, 'Null entry -> 0');
    assertEqual(getTrackerNcertReads({ ncert: true }), 1, 'Legacy ncert:true -> 1');
    assertEqual(getTrackerNcertReads({ ncert: true, ncertReads: 3 }), 3, 'Explicit ncertReads:3 -> 3');
    assertEqual(getTrackerNcertReads({ ncert: false, ncertReads: 0 }), 0, 'Zero reads -> 0');

    assertEqual(computeTrackerMastery(0, {}, 0), 0, 'Empty chapter mastery -> 0%');
    const partial = computeTrackerMastery(5, { pwNotes: true, ncertReads: 2, allenEx1: true }, 1);
    assert(partial > 25 && partial < 60, 'Partial mastery bounded cleanly: ' + partial);

    const fullEntry = {
      pwNotes: true, shortNotes: true, ncertReads: 3,
      allenEx1: true, allenEx2: true, allenEx3: true, allenExtraEdge: true, allenNcrRace: true,
      dpps: true, refBook: true, pyqAttempted: 50, pyqCorrect: 50,
      test1: true, test2: true, rev1: true, rev2: true, rev3: true, rev4: true
    };
    assertEqual(computeTrackerMastery(10, fullEntry, 2), 100, 'Fully completed chapter -> 100%');
  });

  test('Subject-Specific Reference Books map cleanly', () => {
    assertEqual(getTrackerRefBook('Botany'), 'PW NCERT Punch', 'Botany ref book');
    assertEqual(getTrackerRefBook('Zoology'), 'PW NCERT Punch', 'Zoology ref book');
    assertEqual(getTrackerRefBook('Chemistry'), 'Balaji (NA/MSC/VKJ)', 'Chemistry ref book');
    assertEqual(getTrackerRefBook('Physics'), 'DC Pandey - NEET', 'Physics ref book');
  });

  test('Firebase RTDB key sanitizer encodes & decodes disallowed chars lossless', () => {
    const sample = {
      chapterTracker: {
        'Physics||Ch. 1/2 [Units] $Sec#A': { ncertReads: 2, pwNotes: true }
      }
    };
    const encoded = rtdbTransformKeys(sample, true);
    const encKeys = Object.keys(encoded.chapterTracker);
    assertEqual(encKeys.length, 1, 'Encoded single key');
    assert(!/[.#$\[\]\/]/.test(encKeys[0]), 'No forbidden RTDB chars in encoded key: ' + encKeys[0]);
    const decoded = rtdbTransformKeys(encoded, false);
    assertEqual(decoded.chapterTracker['Physics||Ch. 1/2 [Units] $Sec#A'].ncertReads, 2, 'Round-trip value preserved');
  });

  test('AI Intel PYQ Calibration & Calendar Time-Blocking lifecycle', () => {
    db = buildBlankState();
    db.classes.push({ id: 't1', subject: 'Botany', chapter: 'Molecular Basis of Inheritance', lecture: '1', date: today(), status: 'completed' });
    const ai = computeAdvancedAiIntel();
    assert(ai.confidence >= 28 && ai.confidence <= 99, 'Confidence within 28..99');
    assert(ai.projLow <= ai.projHigh && ai.projHigh <= 720, 'Projected score band valid');
    assertEqual(ai.subjectStats.length, 4, '4 subjects returned');
    assert(ai.bottlenecks.length > 0, 'Detects 0x NCERT bottleneck after lecture');

    const added = aiTimeBlockChapter('Botany', 'Molecular Basis of Inheritance', '0× NCERT', 1.5, '2026-12-20', 16);
    assert(added === true, 'Adds AI time-block');
    const dup = aiTimeBlockChapter('Botany', 'Molecular Basis of Inheritance', '0× NCERT', 1.5, '2026-12-20', 16);
    assert(dup === false, 'Prevents duplicate same-day block');
    assertEqual(db.aiTimeBlocks.length, 1, 'Single block stored');

    toggleAiTimeBlock(db.aiTimeBlocks[0].id, true);
    assertEqual(db.aiTimeBlocks[0].done, true, 'Marks AI block complete');
    deleteAiTimeBlock(db.aiTimeBlocks[0].id);
    assertEqual(db.aiTimeBlocks.length, 0, 'Deletes AI block');
  });

  test('XLSX ZIP Importer parses synthetic 4-sheet workbook rows cleanly', async () => {
    db = buildBlankState();
    const u16 = v => [v & 255, (v >>> 8) & 255];
    const u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    const tbl = new Uint32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); return c >>> 0; });
    const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = tbl[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

    const files = [
      {
        name: 'xl/workbook.xml',
        text: '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="BOTANY" sheetId="1" r:id="rId1"/></sheets></workbook>'
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        text: '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        text: `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>
          <row r="1"><c r="A1" t="inlineStr"><is><t>UNIT</t></is></c><c r="B1" t="inlineStr"><is><t>CHAPTER NAME</t></is></c><c r="C1" t="inlineStr"><is><t>PW NOTES</t></is></c><c r="D1" t="inlineStr"><is><t>NCERT</t></is></c><c r="E1" t="inlineStr"><is><t>ALLEN MODULE</t></is></c><c r="F1" t="inlineStr"><is><t>REVISION</t></is></c></row>
          <row r="2"><c r="E2" t="inlineStr"><is><t>EX - 1</t></is></c><c r="F2" t="inlineStr"><is><t>1</t></is></c></row>
          <row r="3"><c r="A3" t="inlineStr"><is><t>Plant Physiology</t></is></c><c r="B3" t="inlineStr"><is><t>Photosynthesis in Higher Plants</t></is></c><c r="C3" t="inlineStr"><is><t>✓</t></is></c><c r="D3"><v>3</v></c><c r="E3" t="inlineStr"><is><t>yes</t></is></c><c r="F3" t="inlineStr"><is><t>✓</t></is></c></row>
        </sheetData></worksheet>`
      }
    ];

    const enc = new TextEncoder();
    const parts = [], central = [];
    let off = 0;
    files.forEach(({ name, text }) => {
      const nb = enc.encode(name), dbuf = enc.encode(text), crc = crc32(dbuf);
      const lh = new Uint8Array([0x50,0x4b,0x03,0x04,...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(dbuf.length),...u32(dbuf.length),...u16(nb.length),...u16(0)]);
      parts.push(lh, nb, dbuf);
      const cd = new Uint8Array([0x50,0x4b,0x01,0x02,...u16(20),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(dbuf.length),...u32(dbuf.length),...u16(nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]);
      central.push(cd, nb);
      off += lh.length + nb.length + dbuf.length;
    });
    const cdSize = central.reduce((s, a) => s + a.length, 0);
    const eocd = new Uint8Array([0x50,0x4b,0x05,0x06,...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cdSize),...u32(off),...u16(0)]);
    const blob = new Blob([...parts, ...central, eocd]);
    const file = new File([blob], 'synthetic_tracker.xlsx');

    await importTrackerXlsx(file);
    const parsed = db.chapterTracker['Botany||Photosynthesis in Higher Plants'];
    assert(parsed, 'Imported Photosynthesis in Higher Plants entry');
    assertEqual(parsed.pwNotes, true, 'Parsed PW Notes ✓');
    assertEqual(parsed.ncertReads, 3, 'Parsed NCERT read count 3');
    assertEqual(parsed.allenEx1, true, 'Parsed Allen EX - 1 yes');
    assertEqual(parsed.rev1, true, 'Parsed Revision 1 ✓');
  });

  test('Theme switcher updates meta theme-color & root background dynamically', () => {
    const prevTheme = document.documentElement.dataset.theme || 'space';
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.id = 'metaThemeColor';
    document.head.appendChild(meta);
    try {
      setTheme('light');
      assertEqual(meta.getAttribute('content'), '#eef4fc', 'Light theme updates meta theme-color');
      setTheme('shore');
      assertEqual(meta.getAttribute('content'), '#e3f7fa', 'Shore theme updates meta theme-color');
      setTheme('aurora');
      assertEqual(meta.getAttribute('content'), '#061b24', 'Aurora theme updates meta theme-color');
      setTheme('space');
      assertEqual(meta.getAttribute('content'), '#060416', 'Space theme updates meta theme-color');
    } finally {
      setTheme(prevTheme);
      meta.remove();
    }
  });

  test('Daily tasks remove completed from Home filter & place Done after Backlog in Overview', () => {
    db = buildBlankState();
    const ds = today();
    db.oneSlotStartDate = ds;
    db.backlogSettings = { mode: 'daily', perDay: 2, deadline: '' };
    db.backlogs.push({ id: 'b-test', subject: 'Chemistry', chapter: 'Chemical Bonding', count: 5, priority: 'High', target: '' });
    db.twoSlotChecks[`${ds}||${planForOneSlotDay(dateObj(ds).getDay())?.subject || 'Zoology'}`] = ds;
    backlogDoneOne('b-test');

    const combined = getDailyTasksCombined();
    const pendingHome = combined.filter(t => t.date <= ds && !t.done);
    const doneRows = combined.filter(t => t.done);
    assert(doneRows.length >= 1, 'Completed task entries present for Overview');
    const firstDoneIdx = combined.findIndex(t => t.done);
    const lastPendingIdx = combined.reduce((acc, t, idx) => (!t.done ? idx : acc), -1);
    assert(firstDoneIdx > lastPendingIdx, 'All done tasks sort strictly after pending & backlog tasks');

    const todaysPendingBacklog = pendingHome.filter(t => t.category === 'backlog' && t.date === ds);
    assertEqual(todaysPendingBacklog.length, 1, 'Today backlog quota decremented (2 - 1 = 1 remaining)');
  });

  test('setStudyHoursForDate overwrites and clears daily study hours cleanly', () => {
    db = buildBlankState();
    const ds = today();
    addStudyHours(ds, 4.1);
    assertEqual(db.studyLogs[ds], 4.1, 'Added initial 4.1h');
    setStudyHoursForDate(ds, 2.5);
    assertEqual(db.studyLogs[ds], 2.5, 'Overwrote exact study hours to 2.5h');
    setStudyHoursForDate(ds, 0);
    assertEqual(db.studyLogs[ds], undefined, 'Cleared day when set to 0');
  });

  test('loadDB dedup and syncCurrentChapters preserve checks without recreating duplicate pending entries', () => {
    const raw = buildBlankState();
    raw.blankMode = true;
    raw.classes = [{
      id: 'm-dup1', sourceType: 'manual', subject: 'Chemistry',
      chapter: 'Isomerism Test', lecture: '1', topic: 'Intro', date: '2026-12-10', status: 'completed'
    }];
    raw.currentChapters.Chemistry = 'Isomerism Test';
    raw.currentChapterItems = [
      { id: 'cur-cls-m-dup1', classId: 'm-dup1', subject: 'Chemistry', chapter: 'Isomerism Test', topic: 'Lec 1: Intro', date: '2026-12-10', checks: { D1: '2026-12-13' }, graduated: true },
      { id: 'cur-cls-m-dup1', classId: 'm-dup1', subject: 'Chemistry', chapter: 'Isomerism Test', topic: 'Lec 1: Intro', date: '2026-12-10', checks: {}, graduated: false }
    ];
    db = loadDB(raw);
    syncCurrentChaptersFromClassTracker(false);
    assertEqual(db.currentChapterItems.length, 1, 'Deduplicated to 1 active entry');
    assertEqual(db.currentChapterItems[0].graduated, false, 'Preserved active status');
    assertEqual(db.currentChapterItems[0].checks.D1, '2026-12-13', 'Preserved D1 completion after sync');
  });

  test('12. Renamed chapter matches by classId without re-spawning unchecked duplicate in Overview', () => {
    const raw = buildBlankState();
    raw.blankMode = true;
    raw.classes = [{
      id: 'm-rename1', sourceType: 'manual', subject: 'Zoology',
      chapter: 'Locomotion and Movement', lecture: '0', topic: 'Intro', date: plus(today(), -5), status: 'completed'
    }];
    raw.currentChapters.Zoology = 'Locomotion and Movement';
    raw.currentChapterItems = [
      { id: 'cur-cls-m-rename1', classId: 'm-rename1', subject: 'Zoology', chapter: 'Locomotion & Movement', topic: 'Lec 0: Intro', date: plus(today(), -5), checks: { D1: today(), D3: today() }, graduated: false },
      { id: 'cur-cls-m-rename1', classId: 'm-rename1', subject: 'Zoology', chapter: 'Locomotion and Movement', topic: 'Lec 0: Intro', date: plus(today(), -5), checks: { D1: today(), D3: today() }, graduated: false }
    ];
    db = loadDB(raw);
    syncCurrentChaptersFromClassTracker(false);
    assertEqual(db.currentChapterItems.length, 1, 'Merged by id/classId without respawning unchecked duplicate');
    assertEqual(db.currentChapterItems[0].chapter, 'Locomotion and Movement', 'Updated chapter spelling cleanly');
    assertEqual(db.currentChapterItems[0].checks.D1, today(), 'D1 remained checked after reload');
    assertEqual(db.currentChapterItems[0].checks.D3, today(), 'D3 remained checked after reload');
    const tasks = getDailyTasksCombined();
    const curTasks = tasks.filter(t => t.category === 'current' && (t.date <= today() || t.doneDate === today()));
    assert(curTasks.every(t => t.done && t.doneDate === today()), 'Completed checkpoints move under Completed Today in Overview');
  });

  window.runAllTests = async function () {
    const host = document.getElementById('testResults');
    const sum = document.getElementById('testSummary');
    if (!host || !sum) return;

    // Preserve user localStorage and window.name, and disable live RTDB writes during isolated test run
    const lsBackup = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      lsBackup[k] = localStorage.getItem(k);
    }
    const prevWinName = window.name;
    const prevFb = fbConfig.enabled;
    fbConfig.enabled = false;

    const results = [];
    const t0 = performance.now();
    try {
      for (const tc of tests) {
        try {
          await tc.fn();
          results.push({ name: tc.name, ok: true });
        } catch (err) {
          results.push({ name: tc.name, ok: false, err: err.message });
        }
      }
    } finally {
      localStorage.clear();
      Object.entries(lsBackup).forEach(([k, v]) => localStorage.setItem(k, v));
      window.name = prevWinName;
      fbConfig.enabled = prevFb;
      db = loadDB();
    }

    const ms = Math.round(performance.now() - t0);
    const passed = results.filter(r => r.ok).length;
    const failed = results.length - passed;
    sum.innerHTML = failed === 0
      ? `<b class="pass">✓ ALL ${passed}/${results.length} UNIT &amp; INTEGRATION TESTS PASSED</b> <span class="small">(${ms} ms · zero side effects on user storage)</span>`
      : `<b class="fail">✗ ${failed} FAILED, ${passed} PASSED</b> <span class="small">(${ms} ms)</span>`;
    host.innerHTML = results.map(r => `
      <div class="test-row">
        <div>
          <div><b>${r.name}</b></div>
          ${r.err ? `<div class="small fail">${r.err}</div>` : ''}
        </div>
        <span class="tag ${r.ok ? '' : 'late'}">${r.ok ? 'PASS' : 'FAIL'}</span>
      </div>
    `).join('');
  };

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(runAllTests, 40);
  });
})();
