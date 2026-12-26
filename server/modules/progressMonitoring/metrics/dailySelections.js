
const { TIME_ZONE_OFFSET, listDays } = require('../dateRange');

module.exports = {
  key: 'dailySelections',
  title: 'Symbols selected each day',
  order: 30,
  kind: 'series',

  async compute(db, { studentId, from, to }) {
    const result = await db.execute({
      sql: `SELECT
        date(ss.selected_at, ?) AS day,
        COUNT(*) AS total

      FROM symbol_selection ss
      JOIN communication_session cs
        ON cs.session_id = ss.session_id

      WHERE cs.student_id = ?
        AND date(ss.selected_at, ?) BETWEEN ? AND ?

      GROUP BY day`,

      args: [
        TIME_ZONE_OFFSET,
        studentId,
        TIME_ZONE_OFFSET,
        from,
        to
      ]
    });

    const rows = result.rows;

    // Days without any selection are shown as 0
    const totals = new Map(
      rows.map((row) => [row.day, row.total])
    );

    return listDays({ from, to }).map((day) => ({
      label: day,
      value: totals.get(day) || 0
    }));
  }
};
