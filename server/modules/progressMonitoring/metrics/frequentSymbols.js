
const { TIME_ZONE_OFFSET } = require('../dateRange');

module.exports = {
  key: 'frequentSymbols',
  title: 'Most selected symbols',
  order: 40,
  kind: 'bars',

  async compute(db, { studentId, from, to }) {
    const result = await db.execute({
      sql: `SELECT
        ps.symbol_name,
        ps.image_path,
        ps.emoji,
        COUNT(*) AS total

      FROM symbol_selection ss
      JOIN communication_session cs
        ON cs.session_id = ss.session_id
      JOIN picture_symbol ps
        ON ps.symbol_id = ss.symbol_id

      WHERE cs.student_id = ?
        AND date(ss.selected_at, ?) BETWEEN ? AND ?

      GROUP BY ps.symbol_id
      ORDER BY total DESC, ps.symbol_name
      LIMIT 5`,

      args: [
        studentId,
        TIME_ZONE_OFFSET,
        from,
        to
      ]
    });

    return result.rows.map((row) => ({
      label: row.symbol_name,
      value: row.total,
      image: row.image_path,
      emoji: row.emoji
    }));
  }
};
