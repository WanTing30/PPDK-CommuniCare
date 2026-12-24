const { TIME_ZONE_OFFSET } = require('../dateRange');

module.exports = {
  key: 'participation',
  title: 'Participation',
  order: 10,
  kind: 'stats',

  async compute(db, { studentId, from, to }) {
    const [row] = await db.sql`
      SELECT
        (SELECT COUNT(*)
          FROM communication_session
          WHERE student_id = ${studentId}
            AND date(start_time, ${TIME_ZONE_OFFSET}) BETWEEN ${from} AND ${to}
        ) AS sessions,

        (SELECT COUNT(*) FROM (
          SELECT date(start_time, ${TIME_ZONE_OFFSET}) AS day
            FROM communication_session WHERE student_id = ${studentId}
          UNION
          SELECT date(attempted_at, ${TIME_ZONE_OFFSET})
            FROM activity_attempt WHERE student_id = ${studentId}
          ) WHERE day BETWEEN ${from} AND ${to}
        ) AS active_days,

        (SELECT ROUND(AVG((julianday(end_time) - julianday(start_time)) * 1440), 1)
          FROM communication_session
          WHERE student_id = ${studentId}
            AND end_time IS NOT NULL
            AND date(start_time, ${TIME_ZONE_OFFSET}) BETWEEN ${from} AND ${to}
        ) AS average_minutes,

        (SELECT COUNT(*)
          FROM symbol_selection ss
          JOIN communication_session cs ON cs.session_id = ss.session_id
          WHERE cs.student_id = ${studentId}
            AND date(ss.selected_at, ${TIME_ZONE_OFFSET}) BETWEEN ${from} AND ${to}
        ) AS selections
    `;

    return [
      { id: 'activeDays', label: 'Active days', value: row.active_days },
      { id: 'sessions', label: 'Board sessions', value: row.sessions },
      { id: 'selections', label: 'Symbols selected', value: row.selections },
      {
        id: 'averageMinutes',
        label: 'Average session',
        value: row.average_minutes,
        unit: 'min'
      }
    ];
  }
};