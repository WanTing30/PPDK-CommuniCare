const { TIME_ZONE_OFFSET } = require('../dateRange');

// A child earns one star for every question answered. Stars reward taking part,
// so a wrong answer still earns one. Accuracy is shown in its own card.
module.exports = {
    key: 'rewards',
    title: 'Rewards',
    order: 25,
    kind: 'stats',

    async compute(db, { studentId, from, to }) {
        const [row] = await db.sql`
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN a.activity_type = 'EmotionRecognition' THEN 1 END) AS feelings,
                COUNT(CASE WHEN a.activity_type = 'ChoiceActivity' THEN 1 END) AS choices
            FROM activity_attempt t
            JOIN activity a ON a.activity_id = t.activity_id
            WHERE t.student_id = ${studentId}
                AND date(t.attempted_at, ${TIME_ZONE_OFFSET}) BETWEEN ${from} AND ${to}
        `;

        return [
            { id: 'stars', label: 'Stars earned', value: row.total },
            { id: 'feelingsStars', label: 'From Learn Feelings', value: row.feelings },
            { id: 'choicesStars', label: 'From Make a Choice', value: row.choices }
        ];
    }
};