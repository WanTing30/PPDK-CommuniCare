
const db = require('../../database');

const bank = require(
  '../../../client/src/modules/feelingsChoices/activityBank.json'
);

const query = (sql, args = []) =>
  db.execute({ sql, args });

async function setup() {
  // Check that the existing attempt table is available
  const columnsResult = await query(`
    PRAGMA table_info(activity_attempt)
  `);

  const columns = columnsResult.rows;

  if (!columns.some(column => column.name === 'selected_symbol_id')) {
    throw new Error('Activity attempt schema does not match');
  }

  // Retrieve existing symbols from Module 4
  const symbolsResult = await query(`
    SELECT symbol_id, symbol_name, image_path
    FROM picture_symbol
    ORDER BY symbol_id
  `);

  const symbols = symbolsResult.rows;
  const symbolMap = {};

  for (const [name, asset] of Object.entries(bank.symbols)) {
    const symbol = symbols.find(
      s => s.symbol_name === name &&
           s.image_path === asset.image
    ) || symbols.find(s => s.symbol_name === name);

    if (!symbol) {
      throw new Error(`Missing picture symbol: ${name}`);
    }

    symbolMap[name] = symbol.symbol_id;
  }

  console.log('All required picture symbols found.');

  // Stop here unless database changes are explicitly requested
  if (!process.argv.includes('--apply')) {
    console.log('Database checks passed. No changes made.');
    return;
  }

  // Add a unique identifier for offline synchronisation
  if (!columns.some(c => c.name === 'client_response_id')) {
    await query(`
      ALTER TABLE activity_attempt
      ADD COLUMN client_response_id TEXT
    `);
  }

  await query(`
    CREATE UNIQUE INDEX IF NOT EXISTS
      idx_activity_attempt_client_response_id
    ON activity_attempt(client_response_id)
  `);

  // Insert activities and their options
  for (const [mode, questions] of Object.entries(bank.activities)) {
    const type = mode === 'feelings'
      ? 'EmotionRecognition'
      : 'ChoiceActivity';

    for (const question of questions) {

      let existingResult = await query(
        `
          SELECT activity_id
          FROM activity
          WHERE activity_name = ?
            AND activity_type = ?
          ORDER BY activity_id
          LIMIT 1
        `,
        [question.name, type]
      );

      let activityId;

      if (existingResult.rows.length === 0) {
        const insertResult = await query(
          `
            INSERT INTO activity (
              activity_name,
              activity_type,
              instructions,
              difficulty_level,
              target_emotion,
              question_text
            )
            VALUES (?, ?, 'Tap a picture', 'Easy', ?, ?)
            RETURNING activity_id
          `,
          [
            question.name,
            type,
            question.answer || null,
            question.question
          ]
        );

        activityId = insertResult.rows[0].activity_id;
      } else {
        activityId = existingResult.rows[0].activity_id;
      }

      for (const label of question.options) {
        const symbolId = symbolMap[label];

        const correct = mode === 'feelings'
          ? Number(label === question.answer)
          : 0;

        await query(
          `
            INSERT INTO activity_option (
              activity_id,
              symbol_id,
              is_correct
            )
            SELECT ?, ?, ?
            WHERE NOT EXISTS (
              SELECT 1
              FROM activity_option
              WHERE activity_id = ?
                AND symbol_id = ?
            )
          `,
          [
            activityId,
            symbolId,
            correct,
            activityId,
            symbolId
          ]
        );
      }

      console.log(`Ready: ${question.name}`);
    }
  }

  console.log('Feelings & Choices setup completed!');
}

setup()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Setup failed:', error.message);
    process.exit(1);
  });
