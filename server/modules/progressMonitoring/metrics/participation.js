
const { TIME_ZONE_OFFSET } = require('../dateRange');

module.exports = {
  key: 'participation',
  title: 'Participation',
  order: 10,
  kind: 'stats',

  async compute(db, { studentId, from, to }) {
    const result = await db.execute({
      sql: `SELECT

        (SELECT COUNT(*)
          FROM communication_session
          WHERE student_id = ?
            AND date(start_time, ?) BETWEEN ? AND ?
        ) AS sessions,

        (SELECT COUNT(*) FROM (
          SELECT date(start_time, ?) AS day
            FROM communication_session
            WHERE student_id = ?

          UNION

          SELECT date(attempted_at, ?)
            FROM activity_attempt
            WHERE student_id = ?
        ) WHERE day BETWEEN ? AND ?
        ) AS active_days,

        (SELECT ROUND(
          AVG((julianday(end_time) - julianday(start_time)) * 1440),
          1
        )
          FROM communication_session
          WHERE student_id = ?
            AND end_time IS NOT NULL
            AND date(start_time, ?) BETWEEN ? AND ?
        ) AS average_minutes,

        (SELECT COUNT(*)
          FROM symbol_selection ss
          JOIN communication_session cs
            ON cs.session_id = ss.session_id
          WHERE cs.student_id = ?
            AND date(ss.selected_at, ?) BETWEEN ? AND ?
        ) AS selections`,

      args: [
        // Sessions
        studentId,
        TIME_ZONE_OFFSET,
        from,
        to,

        // Active days
        TIME_ZONE_OFFSET,
        studentId,
        TIME_ZONE_OFFSET,
        studentId,
        from,
        to,

        // Average session duration
        studentId,
        TIME_ZONE_OFFSET,
        from,
        to,

        // Symbol selections
        studentId,
        TIME_ZONE_OFFSET,
        from,
        to
      ]
    });

    const row = result.rows[0];

    return [
      {
        id: 'activeDays',
        label: 'Active days',
        value: row.active_days
      },
      {
        id: 'sessions',
        label: 'Board sessions',
        value: row.sessions
      },
      {
        id: 'selections',
        label: 'Symbols selected',
        value: row.selections
      },
      {
        id: 'averageMinutes',
        label: 'Average session',
        value: row.average_minutes,
        unit: 'min'
      }
    ];
  }
};
