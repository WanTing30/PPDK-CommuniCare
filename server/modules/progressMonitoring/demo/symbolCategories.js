// MODULARITY DEMO: copy this file into ../metrics and restart the server.
// The new card appears on the dashboard and in the PDF without editing any code.
const { TIME_ZONE_OFFSET } = require('../dateRange');

module.exports = {
  key: 'symbolCategories',
  title: 'Selections by category',
  order: 50,
  kind: 'bars',

  async compute(db, { studentId, from, to }) {
    const rows = await db.sql`
      SELECT sc.category_name, COUNT(*) AS total
      FROM symbol_selection ss
      JOIN communication_session cs ON cs.session_id = ss.session_id
      JOIN picture_symbol ps ON ps.symbol_id = ss.symbol_id
      JOIN symbol_category sc ON sc.category_id = ps.category_id
      WHERE cs.student_id = ${studentId}
        AND date(ss.selected_at, ${TIME_ZONE_OFFSET}) BETWEEN ${from} AND ${to}
      GROUP BY sc.category_id
      ORDER BY total DESC, sc.category_name
    `;

    return rows.map((row) => ({ label: row.category_name, value: row.total }));
  }
};