// ── ZERO-DEPENDENCY .XLSX ROUND-TRIP CODEC (BOTANY / ZOOLOGY / CHEMISTRY / PHYSICS) ──
(function () {
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function u16(v) { return [v & 0xff, (v >>> 8) & 0xff]; }
  function u32(v) { return [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]; }
  function r16(b, i) { return b[i] | (b[i + 1] << 8); }
  function r32(b, i) { return (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0; }

  async function inflateRawBytes(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser does not support DecompressionStream deflate-raw.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  }

  async function unzipXlsx(arrayBuffer) {
    const buf = new Uint8Array(arrayBuffer);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
      if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x05 && buf[i + 3] === 0x06) {
        eocd = i; break;
      }
    }
    if (eocd < 0) throw new Error('Invalid .xlsx ZIP archive (EOCD missing).');
    const totalEntries = r16(buf, eocd + 10);
    let cdOffset = r32(buf, eocd + 16);
    const dec = new TextDecoder('utf-8');
    const entries = {};

    for (let n = 0; n < totalEntries; n++) {
      if (r32(buf, cdOffset) !== 0x02014b50) break;
      const method = r16(buf, cdOffset + 10);
      const compSize = r32(buf, cdOffset + 20);
      const nameLen = r16(buf, cdOffset + 28);
      const extraLen = r16(buf, cdOffset + 30);
      const cmtLen = r16(buf, cdOffset + 32);
      const lfhOffset = r32(buf, cdOffset + 42);
      const name = dec.decode(buf.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset += 46 + nameLen + extraLen + cmtLen;

      if (r32(buf, lfhOffset) !== 0x04034b50) continue;
      const lNameLen = r16(buf, lfhOffset + 26);
      const lExtraLen = r16(buf, lfhOffset + 28);
      const dataStart = lfhOffset + 30 + lNameLen + lExtraLen;
      const rawData = buf.subarray(dataStart, dataStart + compSize);
      let plain;
      if (method === 0) plain = rawData;
      else if (method === 8) plain = await inflateRawBytes(rawData);
      else continue;
      entries[name] = dec.decode(plain);
    }
    return entries;
  }

  function buildZipBlob(files) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;

    files.forEach(({ name, text }) => {
      const nameBytes = enc.encode(name);
      const dataBytes = typeof text === 'string' ? enc.encode(text) : text;
      const crc = crc32(dataBytes);
      const localHeader = new Uint8Array([
        0x50, 0x4b, 0x03, 0x04,
        ...u16(20), ...u16(0x0800), ...u16(0),
        ...u16(0), ...u16(0),
        ...u32(crc), ...u32(dataBytes.length), ...u32(dataBytes.length),
        ...u16(nameBytes.length), ...u16(0)
      ]);
      parts.push(localHeader, nameBytes, dataBytes);

      const cdHeader = new Uint8Array([
        0x50, 0x4b, 0x01, 0x02,
        ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0),
        ...u16(0), ...u16(0),
        ...u32(crc), ...u32(dataBytes.length), ...u32(dataBytes.length),
        ...u16(nameBytes.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
        ...u32(0), ...u32(offset)
      ]);
      central.push(cdHeader, nameBytes);
      offset += localHeader.length + nameBytes.length + dataBytes.length;
    });

    const cdSize = central.reduce((s, a) => s + a.length, 0);
    const eocd = new Uint8Array([
      0x50, 0x4b, 0x05, 0x06,
      ...u16(0), ...u16(0),
      ...u16(files.length), ...u16(files.length),
      ...u32(cdSize), ...u32(offset),
      ...u16(0)
    ]);

    return new Blob([...parts, ...central, eocd], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  function colLettersToIdx(ref) {
    const m = /^([A-Z]+)/i.exec(String(ref || ''));
    if (!m) return 0;
    const s = m[1].toUpperCase();
    let idx = 0;
    for (let i = 0; i < s.length; i++) idx = idx * 26 + (s.charCodeAt(i) - 64);
    return idx - 1;
  }

  function idxToColLetters(idx) {
    let n = idx + 1;
    let out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  function xmlEsc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseBoolMark(val) {
    const t = String(val ?? '').trim().toLowerCase();
    if (!t || t === '–' || t === '-' || t === '0' || t === 'false' || t === 'no' || t === 'pending') return false;
    return true;
  }

  function parseNcertMark(val, prevReads = 0) {
    const raw = String(val ?? '').trim();
    if (!raw || raw === '–' || raw === '-' || raw === '0') return 0;
    const numMatch = raw.match(/(\d+)/);
    if (numMatch) return Math.max(0, Number(numMatch[1]) || 0);
    if (parseBoolMark(raw)) return Math.max(1, prevReads);
    return 0;
  }

  function parseWorksheetRows(xmlText, sharedStrings) {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const rowNodes = [...doc.getElementsByTagName('row')];
    return rowNodes.map(rn => {
      const arr = [];
      [...rn.getElementsByTagName('c')].forEach(c => {
        const colIdx = colLettersToIdx(c.getAttribute('r') || 'A1');
        const type = c.getAttribute('t') || '';
        let val = '';
        if (type === 'inlineStr') {
          const isEl = c.getElementsByTagName('is')[0];
          val = isEl ? isEl.textContent : '';
        } else {
          const vEl = c.getElementsByTagName('v')[0];
          const raw = vEl ? vEl.textContent : '';
          val = type === 's' ? (sharedStrings[Number(raw)] ?? '') : raw;
        }
        arr[colIdx] = String(val || '').replace(/\r?\n/g, ' ').trim();
      });
      return arr;
    });
  }

  window.importTrackerXlsx = async function (file) {
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const entries = await unzipXlsx(buf);
      const parser = new DOMParser();

      let sharedStrings = [];
      if (entries['xl/sharedStrings.xml']) {
        const ssDoc = parser.parseFromString(entries['xl/sharedStrings.xml'], 'text/xml');
        sharedStrings = [...ssDoc.getElementsByTagName('si')].map(si =>
          [...si.getElementsByTagName('t')].map(t => t.textContent).join('')
        );
      }

      const wbDoc = parser.parseFromString(entries['xl/workbook.xml'] || '', 'text/xml');
      const relDoc = parser.parseFromString(entries['xl/_rels/workbook.xml.rels'] || '', 'text/xml');
      const relMap = {};
      [...relDoc.getElementsByTagName('Relationship')].forEach(r => {
        relMap[r.getAttribute('Id')] = r.getAttribute('Target');
      });

      const sheets = [...wbDoc.getElementsByTagName('sheet')].map(s => {
        const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        let target = (relMap[rid] || '').replace(/^\/+/, '');
        if (target && !target.startsWith('xl/')) target = 'xl/' + target;
        return { name: s.getAttribute('name') || '', target };
      });

      const store = db.chapterTracker || (db.chapterTracker = {});
      let updatedCount = 0;

      const canonLookup = new Map();
      FULL_NEET_SYLLABUS.forEach(([sub, ch]) => {
        canonLookup.set((sub + '||' + ch).toLowerCase(), sub + '||' + ch);
      });
      Object.entries(TRACKER_ALIASES || {}).forEach(([alias, target]) => {
        canonLookup.set(alias.toLowerCase(), target);
      });

      const resolveKey = (subject, chName) => {
        const norm = (subject + '||' + chName.replace(/\s+/g, ' ').trim()).toLowerCase();
        if (canonLookup.has(norm)) return canonLookup.get(norm);
        const loose = norm.replace(/[:\-&().,]/g, ' ').replace(/\s+/g, ' ').trim();
        for (const [k, v] of canonLookup.entries()) {
          if (k.replace(/[:\-&().,]/g, ' ').replace(/\s+/g, ' ').trim() === loose) return v;
        }
        return subject + '||' + chName.replace(/\s+/g, ' ').trim();
      };

      const guessSubject = (sheetName, rows) => {
        const flat = (sheetName + ' ' + rows.slice(0, 4).flat().join(' ')).toLowerCase();
        if (flat.includes('botany')) return 'Botany';
        if (flat.includes('zoology')) return 'Zoology';
        if (flat.includes('chemistry')) return 'Chemistry';
        if (flat.includes('physics')) return 'Physics';
        return '';
      };

      sheets.forEach(sh => {
        const xml = entries[sh.target];
        if (!xml) return;
        const rows = parseWorksheetRows(xml, sharedStrings);
        const subject = guessSubject(sh.name, rows);
        if (!subject) return;

        let hdrIdx = rows.findIndex(r => r.some(c => /chapter\s*name/i.test(c || '')));
        if (hdrIdx < 0) return;
        const hdr = rows[hdrIdx] || [];
        const subHdr = rows[hdrIdx + 1] || [];
        const hasSubRow = subHdr.some(c => /ex\s*[-–]?\s*1|ncr|extra/i.test(c || ''));

        const colMap = {};
        const maxCols = Math.max(hdr.length, subHdr.length);
        let inAllen = false, inTest = false, inRev = false;

        for (let c = 0; c < maxCols; c++) {
          const h1 = String(hdr[c] || '').trim().toLowerCase();
          const h2 = String((hasSubRow ? subHdr[c] : '') || '').trim().toLowerCase();
          const label = (h1 + ' ' + h2).trim();

          if (/allen/.test(h1)) { inAllen = true; inTest = false; inRev = false; }
          else if (h1 === 'test') { inTest = true; inAllen = false; inRev = false; }
          else if (h1 === 'revision') { inRev = true; inAllen = false; inTest = false; }
          else if (h1 && !/ex|extra|ncr/.test(h2) && !/^\d+$/.test(h2)) { inAllen = false; inTest = false; inRev = false; }

          if (/chapter\s*name/.test(label)) colMap.chapter = c;
          else if (/pw\s*notes/.test(label)) colMap.pwNotes = c;
          else if (/punch|balaji|pandey|ref/.test(label)) colMap.refBook = c;
          else if (/short\s*notes/.test(label)) colMap.shortNotes = c;
          else if (/^ncert(\s*reads)?$/i.test(h1) || /^ncert$/i.test(h2) || (label.includes('ncert') && !label.includes('punch'))) colMap.ncert = c;
          else if (/dpps?/.test(label)) colMap.dpps = c;
          else if (/mtg|pyq/.test(label) && !/attempted|correct/.test(label)) colMap.mtgPyq = c;
          else if (/ex\s*[-–]?\s*1|ex1/.test(h2) || /ex\s*[-–]?\s*1/.test(h1)) colMap.allenEx1 = c;
          else if (/ex\s*[-–]?\s*2|ex2/.test(h2) || /ex\s*[-–]?\s*2/.test(h1)) colMap.allenEx2 = c;
          else if (/ex\s*[-–]?\s*3|ex3/.test(h2) || /ex\s*[-–]?\s*3/.test(h1)) colMap.allenEx3 = c;
          else if (/extra\s*edge/.test(label)) colMap.allenExtraEdge = c;
          else if (/ncr/.test(label)) colMap.allenNcrRace = c;
          else if (/pyq\s*attempted/.test(label)) colMap.pyqAttempted = c;
          else if (/pyq\s*correct/.test(label)) colMap.pyqCorrect = c;
          else if (inTest && h2 === '1') colMap.test1 = c;
          else if (inTest && h2 === '2') colMap.test2 = c;
          else if (inRev && h2 === '1') colMap.rev1 = c;
          else if (inRev && h2 === '2') colMap.rev2 = c;
          else if (inRev && h2 === '3') colMap.rev3 = c;
          else if (inRev && h2 === '4') colMap.rev4 = c;
        }

        if (colMap.chapter === undefined) return;
        const startRow = hdrIdx + (hasSubRow ? 2 : 1);

        for (let r = startRow; r < rows.length; r++) {
          const row = rows[r];
          if (!row) continue;
          const chRaw = String(row[colMap.chapter] || '').trim();
          if (!chRaw || /^chapter\s*name$/i.test(chRaw)) continue;

          const key = resolveKey(subject, chRaw);
          const entry = store[key] || (store[key] = {});

          if (colMap.ncert !== undefined && row[colMap.ncert] !== undefined && row[colMap.ncert] !== '') {
            const reads = parseNcertMark(row[colMap.ncert], getTrackerNcertReads(entry));
            entry.ncertReads = reads;
            entry.ncert = reads > 0;
          }

          ['pwNotes', 'shortNotes', 'allenEx1', 'allenEx2', 'allenEx3', 'allenExtraEdge', 'allenNcrRace', 'dpps', 'mtgPyq', 'refBook', 'test1', 'test2', 'rev1', 'rev2', 'rev3', 'rev4'].forEach(f => {
            if (colMap[f] !== undefined && row[colMap[f]] !== undefined && row[colMap[f]] !== '') {
              entry[f] = parseBoolMark(row[colMap[f]]);
            }
          });

          if (colMap.pyqAttempted !== undefined && row[colMap.pyqAttempted] !== '') {
            entry.pyqAttempted = Math.max(0, Number(row[colMap.pyqAttempted]) || 0);
          }
          if (colMap.pyqCorrect !== undefined && row[colMap.pyqCorrect] !== '') {
            entry.pyqCorrect = Math.max(0, Number(row[colMap.pyqCorrect]) || 0);
          }
          updatedCount++;
        }
      });

      if (!updatedCount) {
        return showToast('No matching NEET Success Tracker chapters found in that .xlsx file.', true);
      }
      saveDB();
      showToast(`✓ Imported ${updatedCount} chapters from ${file.name}`);
    } catch (err) {
      showToast('Failed to import .xlsx: ' + err.message, true);
    }
  };

  window.exportTrackerXlsx = function () {
    if (!db) return;
    const subjects = ['Botany', 'Zoology', 'Chemistry', 'Physics'];
    const allRows = buildTrackerRows('all72');
    const shared = [];
    const sMap = new Map();
    const intern = val => {
      const str = String(val ?? '');
      if (sMap.has(str)) return sMap.get(str);
      const id = shared.length;
      shared.push(str);
      sMap.set(str, id);
      return id;
    };

    const sheetXmlList = subjects.map((sub, sIdx) => {
      const rows = allRows.filter(r => r.subject === sub);
      const refHdr = sub === 'Chemistry'
        ? 'BALAJI N.AWASTHI/MS.CHOUHAN/VK.JAISWAL'
        : sub === 'Physics'
          ? 'DC PANDEY- NEET'
          : 'PW NCERT PUNCH';
      const unitHdr = sub === 'Chemistry' ? 'BRANCH OF CHEMISTRY' : 'NAME OF THE UNIT';

      const grid = [
        [`NEET UG - ${sub.toUpperCase()} SUCCESS TRACKER (NEBULA OS EXPORT ${today()})`],
        [unitHdr, 'CHAPTER NAME', 'PW NOTES', 'NCERT (READS)', 'SHORT NOTES', 'ALLEN MODULE', '', '', '', '', 'DPPS', 'MTG PYQS', refHdr, 'TEST', '', 'REVISION', '', '', '', 'PYQ ATTEMPTED', 'PYQ CORRECT', 'MASTERY %'],
        ['', '', '', '', '', 'EX - 1', 'EX - 2', 'EX - 3', 'EXTRA EDGE', 'NCR & RACE', '', '', '', '1', '2', '1', '2', '3', '4', '', '', '']
      ];

      const mark = b => (b ? '✓' : '');
      rows.forEach(r => {
        const v = r.v || {};
        grid.push([
          r.unit,
          r.chapter,
          mark(v.pwNotes),
          r.ncertReads > 0 ? String(r.ncertReads) : '',
          mark(v.shortNotes),
          mark(v.allenEx1),
          mark(v.allenEx2),
          mark(v.allenEx3),
          mark(v.allenExtraEdge),
          mark(v.allenNcrRace),
          mark(v.dpps || r.dppCount > 0),
          mark(v.mtgPyq),
          mark(v.refBook),
          mark(v.test1),
          mark(v.test2),
          mark(v.rev1),
          mark(v.rev2),
          mark(v.rev3),
          mark(v.rev4),
          Number(v.pyqAttempted) || 0,
          Number(v.pyqCorrect) || 0,
          `${r.mastery}%`
        ]);
      });

      const rowsXml = grid.map((rowVals, rIdx) => {
        const rNum = rIdx + 1;
        const cells = rowVals.map((val, cIdx) => {
          const ref = idxToColLetters(cIdx) + rNum;
          const styleIdx = rIdx === 0 ? 1 : (rIdx <= 2 ? 2 : (cIdx >= 2 ? 3 : 0));
          if (typeof val === 'number') {
            return `<c r="${ref}" s="${styleIdx}"><v>${val}</v></c>`;
          }
          if (val === '') return `<c r="${ref}" s="${styleIdx}"/>`;
          return `<c r="${ref}" t="s" s="${styleIdx}"><v>${intern(val)}</v></c>`;
        }).join('');
        return `<row r="${rNum}">${cells}</row>`;
      }).join('');

      const merges = [
        'A1:V1', 'A2:A3', 'B2:B3', 'C2:C3', 'D2:D3', 'E2:E3',
        'F2:J2', 'K2:K3', 'L2:L3', 'M2:M3', 'N2:O2', 'P2:S2',
        'T2:T3', 'U2:U3', 'V2:V3'
      ].map(m => `<mergeCell ref="${m}"/>`).join('');

      return {
        name: sub.toUpperCase(),
        file: `xl/worksheets/sheet${sIdx + 1}.xml`,
        xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="26" customWidth="1"/>
    <col min="2" max="2" width="36" customWidth="1"/>
    <col min="3" max="22" width="12" customWidth="1"/>
  </cols>
  <sheetData>${rowsXml}</sheetData>
  <mergeCells count="15">${merges}</mergeCells>
</worksheet>`
      };
    });

    const ssXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${shared.length}" uniqueCount="${shared.length}">
${shared.map(s => `<si><t xml:space="preserve">${xmlEsc(s)}</t></si>`).join('')}
</sst>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0D3B66"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF185A9D"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/></border>
    <border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>
  ${sheetXmlList.map(s => `<Override PartName="/${s.file}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n  ')}
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const wbXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${sheetXmlList.map((s, i) => `<sheet name="${s.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('\n    ')}
  </sheets>
</workbook>`;

    const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheetXmlList.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n  ')}
  <Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>
</Relationships>`;

    const zipFiles = [
      { name: '[Content_Types].xml', text: contentTypes },
      { name: '_rels/.rels', text: rootRels },
      { name: 'xl/workbook.xml', text: wbXml },
      { name: 'xl/_rels/workbook.xml.rels', text: wbRels },
      { name: 'xl/styles.xml', text: stylesXml },
      { name: 'xl/sharedStrings.xml', text: ssXml },
      ...sheetXmlList.map(s => ({ name: s.file, text: s.xml }))
    ];

    const blob = buildZipBlob(zipFiles);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `NEET_SUCCESS_TRACKER_Export_${today()}.xlsx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast('✓ Exported 4-sheet NEET_SUCCESS_TRACKER .xlsx');
  };
})();
