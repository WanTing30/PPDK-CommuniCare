
const REPORT_TABLE = `
  CREATE TABLE IF NOT EXISTS progress_report (
    report_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    teacher_id INTEGER NOT NULL,
    report_date DATE DEFAULT (DATE('now')),
    total_sessions INTEGER DEFAULT 0,
    total_activities INTEGER DEFAULT 0,
    summary TEXT,
    FOREIGN KEY (student_id) REFERENCES student_profile(student_id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teacher(teacher_id) ON DELETE CASCADE
  )`;

const NOTE_TABLE = `
  CREATE TABLE IF NOT EXISTS teacher_note (
    note_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    teacher_id INTEGER NOT NULL,
    note TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES student_profile(student_id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teacher(teacher_id) ON DELETE CASCADE
  )`;

// Performance: find one student's rows without reading the whole table
const INDEXES = {
  idx_session_student: 'communication_session(student_id, start_time)',
  idx_selection_session: 'symbol_selection(session_id, selected_at)',
  idx_attempt_student: 'activity_attempt(student_id, attempted_at)',
  idx_note_student: 'teacher_note(student_id, created_at)'
};

async function setup(db, apply) {
  const result = await db.execute({
    sql: `
      SELECT name
      FROM sqlite_master
      WHERE type IN ('table', 'index')
    `,
    args: []
  });

  const existing = new Set(result.rows.map((row) => row.name));
  const changes = [];

  if (!existing.has('progress_report')) {
    changes.push(['progress_report', REPORT_TABLE]);
  }

  if (!existing.has('teacher_note')) {
    changes.push(['teacher_note', NOTE_TABLE]);
  }

  for (const [name, target] of Object.entries(INDEXES)) {
    if (!existing.has(name)) {
      changes.push([
        name,
        `CREATE INDEX IF NOT EXISTS ${name} ON ${target}`
      ]);
    }
  }

  if (apply) {
    for (const [, statement] of changes) {
      await db.execute(statement);
    }
  }

  return changes.map(([name]) => name);
}

module.exports = { setup, NOTE_TABLE };

if (require.main === module) {
  const apply = process.argv.includes('--apply');
  const db = require('../../database');

  setup(db, apply)
    .then(async (names) => {
      if (names.length === 0) {
        console.log('Everything is ready. No changes needed.');
      } else if (apply) {
        console.log('Added:', names.join(', '));
      } else {
        console.log(
          'Missing:',
          names.join(', '),
          '\nRun again with --apply to add them.'
        );
      }
    })
    .catch((error) => {
      console.error('Setup failed:', error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await db.close();
    });
}
