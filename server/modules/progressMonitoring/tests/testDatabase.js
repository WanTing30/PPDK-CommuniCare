// A temporary in-memory database with the same db.sql`...` interface as SQLite Cloud,
// so the tests never touch the group's shared data. Needs Node.js 22.13 or newer.
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

function createTestDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  const schema = path.join(__dirname, '../../../config/database/schema.sql');
  sqlite.exec(fs.readFileSync(schema, 'utf8'));
  // Columns added later by migrate-emoji.js and migrate-symbols.js
  sqlite.exec(`
    ALTER TABLE picture_symbol ADD COLUMN emoji TEXT;
    ALTER TABLE picture_symbol ADD COLUMN level TEXT DEFAULT 'Beginner';
  `);

  const db = {
    offline: false,
    sqlite,
    async sql(strings, ...values) {
      if (db.offline) throw new Error('Database connection lost');
      const query = typeof strings === 'string' ? strings : strings.join('?');
      return sqlite.prepare(query).all(...values);
    }
  };

  // Make require('server/database') return this database instead of the cloud one
  const target = require.resolve('../../../database');
  require.cache[target] = { id: target, filename: target, loaded: true, exports: db };
  return db;
}

const at = (daysAgo, time = '02:00:00') =>
  `${new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10)} ${time}`;

function seed({ sqlite }) {
  sqlite.exec(`
    INSERT INTO teacher (teacher_id, name, email, password_hash) VALUES
      (1, 'Teacher One', 'one@test.my', 'x'), (2, 'Teacher Two', 'two@test.my', 'x');
    INSERT INTO student_profile (student_id, teacher_id, name, age, communication_level) VALUES
      (1, 1, 'Aiman', 7, 'Beginner'), (2, 1, 'Mei Ling', 8, 'Intermediate'),
      (3, 2, 'Other Class', 9, 'Beginner');
    INSERT INTO symbol_category (category_id, category_name) VALUES (1, 'Needs'), (2, 'Emotions');
    INSERT INTO picture_symbol (symbol_id, category_id, symbol_name, image_path, emoji) VALUES
      (1, 1, 'Water', '/symbols/water.png', '💧'), (2, 1, 'Help', '/symbols/help.png', '🙋'),
      (3, 2, 'Happy', '/symbols/happy.png', '😊'), (4, 2, 'Sad', '/symbols/sad.png', '😢');
    INSERT INTO activity (activity_id, activity_name, activity_type) VALUES
      (1, 'Identify Happy Face', 'EmotionRecognition'), (2, 'Identify Sad Face', 'EmotionRecognition'),
      (3, 'Choose a Drink', 'ChoiceActivity');
  `);

  const session = sqlite.prepare(
    'INSERT INTO communication_session (session_id, student_id, start_time, end_time) VALUES (?, ?, ?, ?)'
  );
  const selection = sqlite.prepare(
    'INSERT INTO symbol_selection (session_id, symbol_id, selected_at) VALUES (?, ?, ?)'
  );
  const attempt = sqlite.prepare(
    `INSERT INTO activity_attempt (student_id, activity_id, selected_symbol_id, is_correct, attempted_at)
     VALUES (?, ?, ?, ?, ?)`
  );

  // Aiman: 2 sessions this period (10 min, still open) and 1 in the period before
  session.run(1, 1, at(1), at(1, '02:10:00'));
  session.run(2, 1, at(3), null);
  session.run(3, 1, at(35), at(35, '02:04:00'));
  [[1, 1, 1], [1, 1, 1], [1, 2, 1], [2, 1, 3], [3, 2, 35]].forEach(([id, symbol, day]) =>
    selection.run(id, symbol, at(day))
  );
  // One feelings activity (2 questions, 1 correct) and one choice activity, saved like Module 3
  const feelings = `${at(2).slice(0, 10)}T03:00:00.000Z`;
  attempt.run(1, 1, 3, 1, feelings);
  attempt.run(1, 2, 3, 0, feelings);
  attempt.run(1, 3, 1, null, `${at(2).slice(0, 10)}T03:05:00.000Z`);

  session.run(4, 3, at(1), null);
  selection.run(4, 4, at(1));
}

module.exports = { createTestDatabase, seed };
