const { TIME_ZONE_OFFSET } = require('../dateRange');

// Module 3 saves one row per question. All questions of one finished activity
// share the same type and attempted_at, so that pair counts as one activity.
module.exports = {
  key: 'activityCompletion',
  title: 'Feelings & Choices activities',
  order: 20,
  kind: 'stats',

  async compute(db, { studentId, from, to }) {
    const [row] = await db.sql`
      SELECT
        COUNT(DISTINCT a.activity_type || t.attempted_at) AS total,
        COUNT(DISTINCT CASE WHEN a.activity_type = 'EmotionRecognition'
          THEN t.attempted_at END) AS feelings,
        COUNT(DISTINCT CASE WHEN a.activity_type = 'ChoiceActivity'
          THEN t.attempted_at END) AS choices,
        ROUND(100.0 * AVG(CASE WHEN a.activity_type = 'EmotionRecognition'
          THEN t.is_correct END)) AS accuracy
      FROM activity_attempt t
      JOIN activity a ON a.activity_id = t.activity_id
      WHERE t.student_id = ${studentId}
        AND date(t.attempted_at, ${TIME_ZONE_OFFSET}) BETWEEN ${from} AND ${to}
    `;

    return [
      { id: 'completed', label: 'Activities completed', value: row.total },
      { id: 'feelings', label: 'Learn Feelings', value: row.feelings },
      { id: 'choices', label: 'Make a Choice', value: row.choices },
      // Choices have no right answer, so accuracy covers feelings only
      { id: 'accuracy', label: 'Feelings correct', value: row.accuracy, unit: '%' }
    ];
  }
};