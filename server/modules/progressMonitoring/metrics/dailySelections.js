const { TIME_ZONE_OFFSET, listDays } = require('../dateRange');

module.exports = {
  key: 'dailySelections',
  title: 'Symbols selected each day',
  order: 30,
  kind: 'series',

  async compute(db, { studentId, from, to }) {
    const rows = await db.sql`
      SELECT date(ss.selected_at, ${TIME_ZONE_OFFSET}) AS day, COUNT(*) AS total
      FROM symbol_selection ss
      JOIN communication_session cs ON cs.session_id = ss.session_id
      WHERE cs.student_id = ${studentId}
        AND date(ss.selected_at, ${TIME_ZONE_OFFSET}) BETWEEN ${from} AND ${to}
      GROUP BY day
    `;

    // Days without any selection are shown as 0
    const totals = new Map(rows.map((row) => [row.day, row.total]));
    return listDays({ from, to }).map((day) => ({
      label: day,
      value: totals.get(day) || 0
    }));
  }
};