
const fs = require('fs');
const path = require('path');
const db = require('../../database');

const { TIME_ZONE_OFFSET, previousRange } =
  require('./dateRange');

const METRICS_DIR = path.join(__dirname, 'metrics');
const KINDS = ['stats', 'series', 'bars'];

const query = (sql, args = []) => db.execute({ sql, args });

// Every .js file in metrics/ is loaded.
function loadMetrics(directory = METRICS_DIR) {
  return fs
    .readdirSync(directory)
    .filter((file) => file.endsWith('.js'))
    .map((file) => {
      const metric = require(path.join(directory, file));

      if (
        !metric.key ||
        !metric.title ||
        !KINDS.includes(metric.kind) ||
        typeof metric.compute !== 'function'
      ) {
        throw new Error(`Invalid progress metric: ${file}`);
      }

      return metric;
    })
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

const metrics = loadMetrics();

async function findStudent(studentId) {
  const result = await query(
    `SELECT student_id, name, age, communication_level
     FROM student_profile
     WHERE student_id = ?`,
    [studentId]
  );

  return result.rows[0];
}

async function computeMetric(metric, studentId, range) {
  const { key, title, kind } = metric;

  try {
    const data = await metric.compute(db, { studentId, ...range });

    if (kind === 'stats') {
      const before = await metric.compute(
        db,
        { studentId, ...previousRange(range) }
      );

      const previous = new Map(
        before.map((stat) => [stat.id, stat.value])
      );

      data.forEach((stat) => {
        stat.previous = previous.get(stat.id) ?? null;
      });
    }

    return { key, title, kind, data };

  } catch (error) {
    console.error(`Progress metric "${key}" failed:`, error.message);

    return { key, title, kind, data: null, failed: true };
  }
}

async function getStudentSummary(student, range) {
  const results = await Promise.all(
    metrics.map((metric) =>
      computeMetric(metric, student.student_id, range)
    )
  );

  if (
    results.length > 0 &&
    results.every((metric) => metric.failed)
  ) {
    throw new Error('No progress metric could be calculated');
  }

  return { student, range, metrics: results };
}

async function getOverview({ from, to }) {
  const result = await query(
    `SELECT
      s.student_id,
      s.name,
      s.communication_level,

      (SELECT COUNT(*) FROM (
        SELECT date(start_time, ?) AS day
          FROM communication_session
          WHERE student_id = s.student_id

        UNION

        SELECT date(attempted_at, ?)
          FROM activity_attempt
          WHERE student_id = s.student_id
      ) WHERE day BETWEEN ? AND ?) AS active_days,

      (SELECT COUNT(*)
        FROM communication_session cs
        JOIN symbol_selection ss
          ON ss.session_id = cs.session_id
        WHERE cs.student_id = s.student_id
          AND date(ss.selected_at, ?) BETWEEN ? AND ?
      ) AS selections,

      (SELECT COUNT(DISTINCT a.activity_type || t.attempted_at)
        FROM activity_attempt t
        JOIN activity a
          ON a.activity_id = t.activity_id
        WHERE t.student_id = s.student_id
          AND date(t.attempted_at, ?) BETWEEN ? AND ?
      ) AS activities,

      (SELECT ps.symbol_name
        FROM communication_session cs
        JOIN symbol_selection ss
          ON ss.session_id = cs.session_id
        JOIN picture_symbol ps
          ON ps.symbol_id = ss.symbol_id
        WHERE cs.student_id = s.student_id
          AND date(ss.selected_at, ?) BETWEEN ? AND ?
        GROUP BY ps.symbol_id
        ORDER BY COUNT(*) DESC, ps.symbol_name
        LIMIT 1
      ) AS top_symbol,

      (SELECT strftime('%Y-%m-%dT%H:%M:%SZ', MAX(moment))
        FROM (
          SELECT julianday(start_time) AS moment
            FROM communication_session
            WHERE student_id = s.student_id

          UNION ALL

          SELECT julianday(attempted_at)
            FROM activity_attempt
            WHERE student_id = s.student_id
        )
      ) AS last_active

    FROM student_profile s
    ORDER BY s.name`,
    [
      TIME_ZONE_OFFSET,
      TIME_ZONE_OFFSET,
      from,
      to,
      TIME_ZONE_OFFSET,
      from,
      to,
      TIME_ZONE_OFFSET,
      from,
      to,
      TIME_ZONE_OFFSET,
      from,
      to
    ]
  );

  return result.rows;
}

// type: 'all', 'symbol' or 'activity'
async function getHistory(
  studentId,
  { from, to },
  { type, page, limit }
) {
  const result = await query(
    `SELECT * FROM (
      SELECT
        'symbol' AS type,
        ss.selection_id AS id,
        strftime('%Y-%m-%dT%H:%M:%SZ', ss.selected_at) AS time,
        ps.symbol_name AS label,
        ps.image_path AS image,
        ps.emoji AS emoji,
        'Communication Board' AS source,
        NULL AS is_correct

      FROM communication_session cs
      JOIN symbol_selection ss
        ON ss.session_id = cs.session_id
      JOIN picture_symbol ps
        ON ps.symbol_id = ss.symbol_id
      WHERE cs.student_id = ?
        AND date(ss.selected_at, ?) BETWEEN ? AND ?

      UNION ALL

      SELECT
        'activity',
        t.attempt_id,
        strftime('%Y-%m-%dT%H:%M:%SZ', t.attempted_at),
        ps.symbol_name,
        ps.image_path,
        ps.emoji,
        a.activity_name,
        t.is_correct

      FROM activity_attempt t
      JOIN activity a
        ON a.activity_id = t.activity_id
      LEFT JOIN picture_symbol ps
        ON ps.symbol_id = t.selected_symbol_id
      WHERE t.student_id = ?
        AND date(t.attempted_at, ?) BETWEEN ? AND ?
    )

    WHERE ? = 'all' OR type = ?
    ORDER BY time DESC, type, id DESC
    LIMIT ? OFFSET ?`,
    [
      studentId,
      TIME_ZONE_OFFSET,
      from,
      to,
      studentId,
      TIME_ZONE_OFFSET,
      from,
      to,
      type,
      type,
      limit + 1,
      (page - 1) * limit
    ]
  );

  const rows = result.rows;

  return {
    items: rows.slice(0, limit),
    page,
    hasMore: rows.length > limit
  };
}

async function getNotes(studentId, { from, to }) {
  const result = await query(
    `SELECT
      n.note_id,
      n.note,
      n.teacher_id,
      t.name AS author,
      strftime('%Y-%m-%dT%H:%M:%SZ', n.created_at) AS time,
      date(n.created_at, ?) AS day

    FROM teacher_note n
    JOIN teacher t
      ON t.teacher_id = n.teacher_id

    WHERE n.student_id = ?
      AND date(n.created_at, ?) BETWEEN ? AND ?

    ORDER BY n.note_id DESC
    LIMIT 50`,
    [
      TIME_ZONE_OFFSET,
      studentId,
      TIME_ZONE_OFFSET,
      from,
      to
    ]
  );

  return result.rows;
}

// A problem with the notes must not stop the report.
async function getNotesForReport(studentId, range) {
  try {
    const notes = await getNotes(studentId, range);

    return notes.map(({ note, author, day }) => ({
      note,
      author,
      day
    }));

  } catch (error) {
    console.error('Notes for the report failed:', error.message);
    return null;
  }
}

async function addNote(studentId, teacherId, note) {
  const result = await query(
    `INSERT INTO teacher_note (
      student_id,
      teacher_id,
      note
    )
    VALUES (?, ?, ?)
    RETURNING note_id`,
    [studentId, teacherId, note]
  );

  return result.rows[0].note_id;
}

async function deleteNote(noteId, studentId, teacherId) {
  const result = await query(
    `DELETE FROM teacher_note
     WHERE note_id = ?
       AND student_id = ?
       AND teacher_id = ?
     RETURNING note_id`,
    [noteId, studentId, teacherId]
  );

  return result.rows.length > 0;
}

async function saveReport({
  studentId,
  teacherId,
  totals,
  snapshot
}) {
  const result = await query(
    `INSERT INTO progress_report (
      student_id,
      teacher_id,
      total_sessions,
      total_activities,
      summary
    )
    VALUES (?, ?, ?, ?, ?)
    RETURNING report_id`,
    [
      studentId,
      teacherId,
      totals.sessions,
      totals.activities,
      JSON.stringify(snapshot)
    ]
  );

  return result.rows[0].report_id;
}

async function findReport(reportId) {
  const result = await query(
    `SELECT report_id, summary
     FROM progress_report
     WHERE report_id = ?`,
    [reportId]
  );

  return result.rows[0];
}

module.exports = {
  loadMetrics,
  findStudent,
  getStudentSummary,
  getOverview,
  getHistory,
  getNotes,
  getNotesForReport,
  addNote,
  deleteNote,
  saveReport,
  findReport
};
