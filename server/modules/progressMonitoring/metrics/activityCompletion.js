
const { TIME_ZONE_OFFSET } = require('../dateRange');

module.exports = {
  key: 'activityCompletion',
  title: 'Feelings & Choices activities',
  order: 20,
  kind: 'stats',

  async compute(db, { studentId, from, to }) {
    const result = await db.execute({
      sql: `SELECT
        COUNT(DISTINCT a.activity_type || t.attempted_at) AS total,

        COUNT(DISTINCT CASE
          WHEN a.activity_type = 'EmotionRecognition'
          THEN t.attempted_at
        END) AS feelings,

        COUNT(DISTINCT CASE
          WHEN a.activity_type = 'ChoiceActivity'
          THEN t.attempted_at
        END) AS choices,

        ROUND(100.0 * AVG(CASE
          WHEN a.activity_type = 'EmotionRecognition'
          THEN t.is_correct
        END)) AS accuracy

      FROM activity_attempt t
      JOIN activity a
        ON a.activity_id = t.activity_id

      WHERE t.student_id = ?
        AND date(t.attempted_at, ?) BETWEEN ? AND ?`,

      args: [
        studentId,
        TIME_ZONE_OFFSET,
        from,
        to
      ]
    });

    const row = result.rows[0];

    return [
      {
        id: 'completed',
        label: 'Activities completed',
        value: row.total
      },
      {
        id: 'feelings',
        label: 'Learn Feelings',
        value: row.feelings
      },
      {
        id: 'choices',
        label: 'Make a Choice',
        value: row.choices
      },
      {
        id: 'accuracy',
        label: 'Feelings correct',
        value: row.accuracy,
        unit: '%'
      }
    ];
  }
};
