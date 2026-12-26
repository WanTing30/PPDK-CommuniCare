
// Evidence for the Module 5 quality attributes. Run with: npm run test:module5
process.env.JWT_SECRET = 'test-secret';

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const jwt = require('jsonwebtoken');
const { createTestDatabase, seed } = require('./testDatabase');

const db = createTestDatabase();
seed(db);

const service = require('../progressMonitoringService');
const { setup } = require('../setupProgressMonitoring');
const { readRange } = require('../dateRange');

const sign = (teacherId, options = {}) =>
  jwt.sign({ teacher_id: teacherId, role: options.role || 'teacher' }, 'test-secret', {
    expiresIn: options.expiresIn || '1h'
  });

let server;
let base;

const call = (url, { token = sign(1), ...options } = {}) =>
  fetch(base + url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    }
  });

before(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/progress-monitoring', require('../progressMonitoringRoutes'));

  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });

  base = `http://localhost:${server.address().port}/api/progress-monitoring`;
});

after(() => server.close());

const stats = (summary, key) =>
  Object.fromEntries(
    summary.metrics.find((m) => m.key === key).data.map((s) => [s.id, s])
  );

describe('Functions', () => {
  test('overview lists the students of every teacher', async () => {
    const { students } = await (await call('/overview')).json();

    assert.deepEqual(
      students.map((s) => s.name),
      ['Aiman', 'Mei Ling', 'Other Class']
    );

    assert.equal(students[0].selections, 4);
    assert.equal(students[0].activities, 2);
    assert.equal(students[0].active_days, 3);
    assert.equal(students[0].top_symbol, 'Water');
    assert.equal(students[1].last_active, null);
  });

  test('summary counts participation, activities and frequent symbols', async () => {
    const summary = await (await call('/students/1/summary')).json();

    const participation = stats(summary, 'participation');

    assert.equal(participation.sessions.value, 2);
    assert.equal(participation.sessions.previous, 1);
    assert.equal(participation.averageMinutes.value, 10);

    const activities = stats(summary, 'activityCompletion');

    assert.equal(activities.completed.value, 2);
    assert.equal(activities.accuracy.value, 50);

    const symbols = summary.metrics.find(
      (m) => m.key === 'frequentSymbols'
    ).data;

    assert.deepEqual(
      symbols.map((s) => [s.label, s.value]),
      [['Water', 3], ['Help', 1]]
    );

    const daily = summary.metrics.find(
      (m) => m.key === 'dailySelections'
    ).data;

    assert.equal(daily.length, 30);
    assert.equal(daily.reduce((sum, d) => sum + d.value, 0), 4);
  });

  test('history is newest first, filtered and paged', async () => {
    const all = await (await call('/students/1/history?limit=5')).json();

    assert.equal(all.items.length, 5);
    assert.equal(all.hasMore, true);

    const times = all.items.map((item) => item.time);
    assert.deepEqual(times, [...times].sort().reverse());

    const last = await (
      await call('/students/1/history?limit=5&page=2')
    ).json();

    assert.equal(last.items.length, 2);
    assert.equal(last.hasMore, false);

    const activity = await (
      await call('/students/1/history?type=activity')
    ).json();

    assert.equal(activity.items.length, 3);
  });

  test('a report is saved and downloaded as PDF', async () => {
    const created = await call('/students/1/reports', {
      method: 'POST',
      body: JSON.stringify({ days: 30 })
    });

    assert.equal(created.status, 201);

    const { report_id } = await created.json();

    const pdf = await call(`/reports/${report_id}/pdf`);

    assert.equal(pdf.status, 200);

    assert.equal(
      Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(),
      '%PDF-'
    );

    assert.equal(
      (await call(`/reports/${report_id}/pdf`, {
        token: sign(2)
      })).status,
      200
    );
  });

  test('invalid input is rejected', async () => {
    for (const url of [
      '/overview?days=0',
      '/overview?from=2026-02-31&to=2026-03-01',
      '/students/abc/summary',
      '/students/1/history?type=x',
      '/students/1/history?page=-1'
    ]) {
      assert.equal((await call(url)).status, 400, url);
    }

    assert.equal(
      (await call('/students/999/summary')).status,
      404
    );
  });
});

describe('Security', () => {
  const routes = [
    '/students/3/summary',
    '/students/3/history'
  ];

  test('no login -> 401', async () => {
    for (const url of ['/overview', ...routes, '/reports/1/pdf']) {
      assert.equal(
        (await call(url, { token: null })).status,
        401
      );
    }
  });

  test('fake, expired or non-teacher login -> 403', async () => {
    const fake = jwt.sign(
      { teacher_id: 1, role: 'teacher' },
      'wrong-secret'
    );

    for (const token of [
      fake,
      sign(1, { expiresIn: '-1s' }),
      sign(1, { role: 'child' })
    ]) {
      assert.equal(
        (await call('/overview', { token })).status,
        403
      );
    }
  });

  test('every logged-in teacher can open every student', async () => {
    for (const url of routes) {
      for (const teacher of [1, 2]) {
        assert.equal(
          (await call(url, { token: sign(teacher) })).status,
          200
        );
      }
    }
  });

  test('a report records which teacher created it', async () => {
    const response = await call('/students/3/reports', {
      method: 'POST',
      body: '{}'
    });

    assert.equal(response.status, 201);

    const { report_id } = await response.json();

    const result = await db.execute({
      sql: `
        SELECT teacher_id
        FROM progress_report
        WHERE report_id = ?
      `,
      args: [report_id]
    });

    const row = result.rows[0];

    assert.equal(row.teacher_id, 1);
  });
});

describe('Modularity', () => {
  test('a new metric file is loaded without changing any code', async () => {
    const root = path.join(__dirname, '..');
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'metrics-'));

    fs.cpSync(
      path.join(root, 'metrics'),
      path.join(temp, 'metrics'),
      { recursive: true }
    );

    fs.copyFileSync(
      path.join(root, 'dateRange.js'),
      path.join(temp, 'dateRange.js')
    );

    const metricsDir = path.join(temp, 'metrics');
    const before = service.loadMetrics(metricsDir).length;

    fs.copyFileSync(
      path.join(root, 'demo/symbolCategories.js'),
      path.join(metricsDir, 'symbolCategories.js')
    );

    const metrics = service.loadMetrics(metricsDir);

    assert.equal(metrics.length, before + 1);

    const added = metrics.find(
      (m) => m.key === 'symbolCategories'
    );

    const data = await added.compute(db, {
      studentId: 1,
      ...readRange({ days: 30 })
    });

    assert.deepEqual(data, [
      { label: 'Needs', value: 4 }
    ]);

    fs.rmSync(temp, { recursive: true });
  });
});

describe('Fault tolerance', () => {
  test('database down -> 503, then works again without a restart', async () => {
    db.offline = true;

    assert.equal((await call('/overview')).status, 503);
    assert.equal((await call('/students/1/summary')).status, 503);

    db.offline = false;

    assert.equal((await call('/overview')).status, 200);
  });

  test('one broken metric does not hide the others', async () => {
    db.sqlite.exec(
      'ALTER TABLE activity RENAME TO activity_hidden'
    );

    const response = await call('/students/1/summary');

    db.sqlite.exec(
      'ALTER TABLE activity_hidden RENAME TO activity'
    );

    const { metrics } = await response.json();

    assert.equal(response.status, 200);

    assert.deepEqual(
      metrics.filter((m) => m.failed).map((m) => m.key),
      ['activityCompletion', 'rewards']
    );
  });
});

describe('PDF pictures', () => {
  test('a damaged, missing or unsafe picture does not stop the report', async () => {
    const uploads = path.join(
      __dirname,
      '../../../../uploads/symbols'
    );

    fs.mkdirSync(uploads, { recursive: true });

    const damaged = path.join(
      uploads,
      'module5-test-damaged.png'
    );

    const good = fs.readFileSync(
      path.join(
        __dirname,
        '../../../../client/public/symbols/water.png'
      )
    );

    fs.writeFileSync(
      damaged,
      good.map((byte, i) =>
        i > 300 && i < 900 ? 0 : byte
      )
    );

    try {
      const { buildPdf } = require('../progressReport');

      const images = [
        '/uploads/symbols/module5-test-damaged.png',
        '/symbols/none.png',
        '/symbols/../../../package.json',
        null
      ];

      const pdf = await buildPdf({
        student: { name: 'Aiman', age: 7 },
        range: readRange({ days: 7 }),
        text: 'Test',
        createdAt: '2026-12-25',
        metrics: [
          {
            title: 'Symbols',
            kind: 'bars',
            data: images.map((image) => ({
              label: 'Water',
              value: 1,
              image
            }))
          }
        ]
      });

      assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    } finally {
      fs.rmSync(damaged);
    }
  });
});

describe('Performance', () => {
  test('indexes make the queries faster with 20,000 extra selections', async (t) => {
    db.sqlite.exec(`
      WITH RECURSIVE n(i) AS (
        SELECT 1
        UNION ALL
        SELECT i + 1 FROM n WHERE i < 100
      )
      INSERT INTO student_profile (
        student_id, teacher_id, name
      )
      SELECT 100 + i, 2, 'Student ' || i FROM n;

      WITH RECURSIVE n(i) AS (
        SELECT 1
        UNION ALL
        SELECT i + 1 FROM n WHERE i < 4000
      )
      INSERT INTO communication_session (
        session_id, student_id, start_time
      )
      SELECT
        1000 + i,
        101 + i % 100,
        datetime('now', '-' || (i % 28) || ' days')
      FROM n;

      WITH RECURSIVE n(i) AS (
        SELECT 0
        UNION ALL
        SELECT i + 1 FROM n WHERE i < 19999
      )
      INSERT INTO symbol_selection (
        session_id, symbol_id, selected_at
      )
      SELECT
        1001 + i % 4000,
        1 + i % 4,
        datetime('now', '-' || (i % 28) || ' days')
      FROM n;
    `);

    const measure = async () => {
      const times = [];

      for (let i = 0; i < 20; i++) {
        const start = performance.now();

        await service.getStudentSummary(
          { student_id: 101 },
          readRange({ days: 30 })
        );

        times.push(performance.now() - start);
      }

      return times.sort((a, b) => a - b)[10];
    };

    const without = await measure();

    assert.equal(
      (await setup(db, false)).length,
      5
    );

    await setup(db, true);

    assert.equal(
      (await setup(db, false)).length,
      0
    );

    const withIndexes = await measure();

    t.diagnostic(
      `Without indexes: ${without.toFixed(1)} ms (median of 20)`
    );

    t.diagnostic(
      `With indexes:    ${withIndexes.toFixed(1)} ms (median of 20)`
    );

    assert.ok(withIndexes < without);
  });
});
