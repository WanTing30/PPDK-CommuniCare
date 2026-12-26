
const { TIME_ZONE_OFFSET } = require('../dateRange');

// A child earns one star for every question answered.
// A wrong answer still earns one star.
module.exports = {
  key: 'rewards',
  title: 'Rewards',
  order: 25,
  kind: 'stats',

  async compute(db, { studentId, from, to }) {
    const result = await db.execute({
      sql: `SELECT
        COUNT(*) AS total,

        COUNT(
          CASE WHEN a.activity_type = 'EmotionRecognition'
          THEN 1 END
        ) AS feelings,

        COUNT(
          CASE WHEN a.activity_type = 'ChoiceActivity'
          THEN 1 END
        ) AS choices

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
        id: 'stars',
        label: 'Stars earned',
        value: row.total
      },
      {
        id: 'feelingsStars',
        label: 'From Learn Feelings',
        value: row.feelings
      },
      {
        id: 'choicesStars',
        label: 'From Make a Choice',
        value: row.choices
      }
    ];
  }
};
