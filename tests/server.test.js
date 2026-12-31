import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.js';
import { computeAnalytics } from '../lib/analytics.js';
import { rtdbTransformKeys, validateStateObject } from '../lib/rtdb.js';
import { extractBearerToken } from '../lib/auth.js';

function createMockDb(initial = {}) {
  const store = structuredClone(initial);
  const getAt = p => {
    const parts = p.split('/').filter(Boolean);
    let cur = store;
    for (const part of parts) {
      if (!cur || typeof cur !== 'object' || !(part in cur)) return null;
      cur = cur[part];
    }
    return structuredClone(cur);
  };
  const setAt = (p, val) => {
    const parts = p.split('/').filter(Boolean);
    let cur = store;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!cur[part] || typeof cur[part] !== 'object') cur[part] = {};
      cur = cur[part];
    }
    const leaf = parts[parts.length - 1];
    if (val === null) delete cur[leaf];
    else cur[leaf] = structuredClone(val);
  };
  return {
    store,
    ref(p) {
      return {
        async once() { return { val: () => getAt(p) }; },
        async set(v) { setAt(p, v); },
        async update(patch) {
          for (const [k, v] of Object.entries(patch)) setAt(`${p}/${k}`, v);
        }
      };
    }
  };
}

describe('NEET Tracker 2028 full-stack helpers', () => {
  it('encodes and decodes forbidden RTDB characters losslessly', () => {
    const input = {
      chapterTracker: {
        'Physics||Ch. 1/2 [Units] $Sec#A%': { ncertReads: 3, pwNotes: true }
      }
    };
    const encoded = rtdbTransformKeys(input, true);
    const key = Object.keys(encoded.chapterTracker)[0];
    assert.ok(!/[.#$[\]/]/.test(key), `unexpected RTDB char in ${key}`);
    const decoded = rtdbTransformKeys(encoded, false);
    assert.deepEqual(decoded, input);
  });

  it('validates state payload and rejects arrays/primitives', () => {
    assert.equal(validateStateObject(null).ok, false);
    assert.equal(validateStateObject([]).ok, false);
    const res = validateStateObject({ classes: [], dailyGoalHours: 8 });
    assert.equal(res.ok, true);
    assert.ok(res.state._ts > 0);
    assert.ok(typeof res.state._serverUpdatedAt === 'string');
  });

  it('extracts Bearer tokens accurately', () => {
    assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
    assert.equal(extractBearerToken('Basic xyz'), '');
    assert.equal(extractBearerToken(undefined), '');
  });

  it('computes accurate NEET 2028 analytics, streaks, subjects, and mocks', () => {
    const state = {
      neet2028Date: '2028-05-07',
      dailyGoalHours: 8,
      streakMinHours: 1,
      studyLogs: {
        '2026-12-28': 2.5,
        '2026-12-29': { Botany: 2, Physics: 1.5 },
        '2026-12-30': 4
      },
      classes: [
        { subject: 'Botany', status: 'completed' },
        { subject: 'Botany', status: 'completed' },
        { subject: 'Physics', status: 'completed' },
        { subject: 'Physics', status: 'pending' }
      ],
      chapterTracker: {
        'Botany||Cell Cycle': { ncertReads: 2, shortNotes: true }
      },
      mockTests: [
        { id: 'm1', date: '2026-11-01', bot: 150, zoo: 155, chem: 140, phy: 135, total: 580 },
        { id: 'm2', date: '2026-12-01', bot: 165, zoo: 160, chem: 150, phy: 145, total: 620 }
      ],
      backlogs: [{ id: 'b1', done: false }, { id: 'b2', done: true }],
      practice: [{ attempted: 50, correct: 40 }]
    };

    const out = computeAnalytics(state, new Date('2026-12-30T10:00:00Z'));
    assert.equal(out.study.totalHours, 10);
    assert.equal(out.study.todayHours, 4);
    assert.equal(out.study.goalProgressPct, 50);
    assert.equal(out.study.currentStreak, 3);
    assert.equal(out.study.bestStreak, 3);
    assert.equal(out.mocks.count, 2);
    assert.equal(out.mocks.latestScore, 620);
    assert.equal(out.mocks.trendDelta, 40);
    assert.equal(out.mocks.averageScore, 600);
    assert.equal(out.backlogs.pending, 1);
    assert.equal(out.practice.accuracyPct, 80);
    assert.equal(out.subjects.find(s => s.subject === 'Botany').completionPct, 100);
    assert.equal(out.subjects.find(s => s.subject === 'Physics').completionPct, 50);
  });
});

describe('NEET Tracker 2028 HTTP API', () => {
  let server;
  let baseUrl;
  let mockDb;

  before(async () => {
    mockDb = createMockDb();
    const fakeAdmin = {
      ready: true,
      auth: {
        async verifyIdToken(token) {
          if (token === 'valid-test-token') {
            return { uid: 'uid_tester', email: 'student@example.com', email_verified: true, name: 'Test Aspirant' };
          }
          throw new Error('bad token');
        }
      },
      db: mockDb
    };
    const app = createApp({ adminProvider: () => fakeAdmin, adminReadyFn: () => true });
    server = http.createServer(app);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise(resolve => server.close(resolve));
  });

  it('serves /api/health and /api/config publicly without secrets', async () => {
    const h = await fetch(`${baseUrl}/api/health`);
    assert.equal(h.status, 200);
    assert.equal(h.headers.get('x-content-type-options'), 'nosniff');
    const hBody = await h.json();
    assert.equal(hBody.ok, true);
    assert.equal(hBody.cloudAdminReady, true);

    const c = await fetch(`${baseUrl}/api/config`);
    assert.equal(c.status, 200);
    const cBody = await c.json();
    assert.equal(cBody.projectId, 'neet-tracker-2028');
    assert.ok(cBody.databaseURL.includes('firebasedatabase.app'));
  });

  it('blocks access to server source and config files', async () => {
    for (const p of ['/server.js', '/package.json', '/database.rules.json', '/.env.example']) {
      const res = await fetch(`${baseUrl}${p}`);
      assert.equal(res.status, 404, `${p} should be blocked`);
    }
  });

  it('serves allowlisted frontend assets', async () => {
    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    const text = await home.text();
    assert.ok(text.includes('NEET Tracker'));
    const js = await fetch(`${baseUrl}/js/fullstack-api.js`);
    assert.equal(js.status, 200);
  });

  it('rejects unauthenticated requests to protected endpoints with 401', async () => {
    for (const [method, p] of [
      ['GET', '/api/me'],
      ['GET', '/api/state'],
      ['PUT', '/api/state'],
      ['GET', '/api/analytics'],
      ['POST', '/api/mocks'],
      ['POST', '/api/study-logs'],
      ['GET', '/api/backups'],
      ['POST', '/api/backups'],
      ['GET', '/api/export']
    ]) {
      const res = await fetch(`${baseUrl}${p}`, {
        method,
        headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' },
        body: method === 'GET' ? undefined : '{}'
      });
      assert.equal(res.status, 401, `${method} ${p} should require auth`);
    }
  });

  it('supports full authenticated CRUD lifecycle (state, mocks, study logs, analytics, backups, export)', async () => {
    const authHeaders = {
      Authorization: 'Bearer valid-test-token',
      'Content-Type': 'application/json'
    };

    const me = await (await fetch(`${baseUrl}/api/me`, { headers: authHeaders })).json();
    assert.equal(me.user.uid, 'uid_tester');

    const save = await fetch(`${baseUrl}/api/state`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        state: {
          dailyGoalHours: 6,
          classes: [{ subject: 'Chemistry', status: 'completed' }],
          chapterTracker: { 'Chemistry||Mole.Concept/1': { ncertReads: 2 } },
          mockTests: []
        }
      })
    });
    assert.equal(save.status, 200);

    const todayIso = new Date().toISOString().slice(0, 10);
    const mockAdd = await fetch(`${baseUrl}/api/mocks`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Part Test 1', date: todayIso, bot: 170, zoo: 165, chem: 155, phy: 150 })
    });
    assert.equal(mockAdd.status, 201);
    const mockBody = await mockAdd.json();
    assert.equal(mockBody.mock.total, 640);

    const logAdd = await fetch(`${baseUrl}/api/study-logs`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ date: todayIso, hours: 2, minutes: 30, subject: 'Chemistry' })
    });
    assert.equal(logAdd.status, 201);
    assert.equal((await logAdd.json()).addedHours, 2.5);

    const analytics = await (await fetch(`${baseUrl}/api/analytics`, { headers: authHeaders })).json();
    assert.equal(analytics.mocks.latestScore, 640);
    assert.equal(analytics.study.todayHours, 2.5);

    const bk = await (await fetch(`${baseUrl}/api/backups`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ label: 'Before revision' })
    })).json();
    assert.equal(bk.ok, true);

    const list = await (await fetch(`${baseUrl}/api/backups`, { headers: authHeaders })).json();
    assert.equal(list.backups.length, 1);

    const delMock = await fetch(`${baseUrl}/api/mocks/${mockBody.mock.id}`, { method: 'DELETE', headers: authHeaders });
    assert.equal(delMock.status, 200);

    const restore = await fetch(`${baseUrl}/api/backups/${bk.backup.id}/restore`, { method: 'POST', headers: authHeaders });
    assert.equal(restore.status, 200);
    assert.equal((await restore.json()).state.mockTests.length, 1);

    const exp = await fetch(`${baseUrl}/api/export`, { headers: authHeaders });
    assert.equal(exp.status, 200);
    assert.ok(exp.headers.get('content-disposition')?.includes('attachment'));
  });
});
