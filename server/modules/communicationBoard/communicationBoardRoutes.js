
const express = require('express');
const db = require('../../database');

const router = express.Router();

// Helper for executing Turso queries
const query = (sql, args = []) => {
  return db.execute({ sql, args });
};


// 1. Get all communication board symbols
router.get('/symbols', async (req, res) => {
  const studentId = Number(req.query.student_id) || 0;

  try {
    const result = await query(`
      SELECT
        ps.symbol_id,
        COALESCE(p.custom_label, ps.symbol_name) AS symbol_name,
        ps.image_path,
        ps.emoji,
        ps.level,
        sc.category_name,
        CASE
          WHEN pa.file_path IS NOT NULL THEN pa.file_path
          WHEN p.custom_label IS NOT NULL THEN NULL
          ELSE aa.file_path
        END AS audio_path
      FROM picture_symbol ps
      LEFT JOIN symbol_category sc
        ON ps.category_id = sc.category_id
      LEFT JOIN audio_asset aa
        ON ps.audio_id = aa.audio_id
      LEFT JOIN personalised_symbol p
        ON p.symbol_id = ps.symbol_id
        AND p.student_id = ?
      LEFT JOIN audio_asset pa
        ON p.custom_audio_id = pa.audio_id
      ORDER BY ps.symbol_id
    `, [studentId]);

    res.json(result.rows.map(row => ({ ...row })));

  } catch (err) {
    console.error('Failed to fetch symbols:', err);

    res.status(500).json({
      message: 'Failed to retrieve communication symbols',
      error: err.message
    });
  }
});


// 2. Create a communication session
router.post('/sessions', async (req, res) => {
  const studentId = Number(req.body.student_id);

  if (!Number.isInteger(studentId) || studentId < 1) {
    return res.status(400).json({
      message: 'Valid student ID is required'
    });
  }

  try {
    const student = await query(`
      SELECT student_id
      FROM student_profile
      WHERE student_id = ?
    `, [studentId]);

    if (student.rows.length === 0) {
      return res.status(404).json({
        message: 'Student not found'
      });
    }

    const result = await query(`
      INSERT INTO communication_session
        (student_id, start_time)
      VALUES
        (?, CURRENT_TIMESTAMP)
      RETURNING session_id
    `, [studentId]);

    res.status(201).json({
      message: 'Communication session started',
      session_id: result.rows[0].session_id
    });

  } catch (err) {
    console.error('Failed to create session:', err);
    res.status(500).json({ error: err.message });
  }
});


// 3. Save a symbol selection
router.post('/sessions/:id/selections', async (req, res) => {
  const sessionId = Number(req.params.id);
  const symbolId = Number(req.body.symbol_id);

  if (
    !Number.isInteger(sessionId) || sessionId < 1 ||
    !Number.isInteger(symbolId) || symbolId < 1
  ) {
    return res.status(400).json({
      message: 'Valid session ID and symbol ID are required'
    });
  }

  try {
    const session = await query(`
      SELECT session_id
      FROM communication_session
      WHERE session_id = ?
        AND end_time IS NULL
    `, [sessionId]);

    if (session.rows.length === 0) {
      return res.status(404).json({
        message: 'Active session not found'
      });
    }

    const symbol = await query(`
      SELECT symbol_id
      FROM picture_symbol
      WHERE symbol_id = ?
    `, [symbolId]);

    if (symbol.rows.length === 0) {
      return res.status(404).json({
        message: 'Symbol not found'
      });
    }

    const result = await query(`
      INSERT INTO symbol_selection
        (session_id, symbol_id, is_sentence_builder)
      VALUES
        (?, ?, 1)
      RETURNING selection_id
    `, [sessionId, symbolId]);

    res.status(201).json({
      message: 'Symbol selection saved',
      selection_id: result.rows[0].selection_id
    });

  } catch (err) {
    console.error('Failed to save symbol selection:', err);
    res.status(500).json({ error: err.message });
  }
});


// 4. End a communication session
router.patch('/sessions/:id/end', async (req, res) => {
  const sessionId = Number(req.params.id);
  const requestedEndTime = req.body?.end_time;

  if (!Number.isInteger(sessionId) || sessionId < 1) {
    return res.status(400).json({
      message: 'Invalid session ID'
    });
  }

  if (
    requestedEndTime &&
    Number.isNaN(Date.parse(requestedEndTime))
  ) {
    return res.status(400).json({
      message: 'Invalid session end time'
    });
  }

  try {
    if (requestedEndTime) {
      const endTime = new Date(requestedEndTime).toISOString();

      await query(`
        UPDATE communication_session
        SET end_time = ?
        WHERE session_id = ?
          AND end_time IS NULL
      `, [endTime, sessionId]);

    } else {
      await query(`
        UPDATE communication_session
        SET end_time = CURRENT_TIMESTAMP
        WHERE session_id = ?
          AND end_time IS NULL
      `, [sessionId]);
    }

    const session = await query(`
      SELECT session_id, end_time
      FROM communication_session
      WHERE session_id = ?
    `, [sessionId]);

    if (session.rows.length === 0) {
      return res.status(404).json({
        message: 'Session not found'
      });
    }

    res.json({
      message: 'Communication session ended',
      session_id: session.rows[0].session_id,
      end_time: session.rows[0].end_time
    });

  } catch (err) {
    console.error('Failed to end session:', err);

    res.status(500).json({
      message: 'Failed to end communication session',
      error: err.message
    });
  }
});


// 5. Get favourites for a student
router.get('/favourites/:studentId', async (req, res) => {
  const studentId = Number(req.params.studentId);

  if (!Number.isInteger(studentId) || studentId < 1) {
    return res.status(400).json({
      message: 'Invalid student ID'
    });
  }

  try {
    const result = await query(`
      SELECT symbol_id
      FROM favourite_symbol
      WHERE student_id = ?
    `, [studentId]);

    res.json(result.rows.map(row => ({ ...row })));

  } catch (err) {
    console.error('Failed to retrieve favourites:', err);
    res.status(500).json({ error: err.message });
  }
});


// 6. Add a favourite (safe to retry)
router.put('/favourites', async (req, res) => {
  const studentId = Number(req.body.student_id);
  const symbolId = Number(req.body.symbol_id);

  if (
    !Number.isInteger(studentId) || studentId < 1 ||
    !Number.isInteger(symbolId) || symbolId < 1
  ) {
    return res.status(400).json({
      message: 'Valid student ID and symbol ID are required'
    });
  }

  try {
    await query(`
      INSERT INTO favourite_symbol (student_id, symbol_id)
      VALUES (?, ?)
      ON CONFLICT (student_id, symbol_id) DO NOTHING
    `, [studentId, symbolId]);

    res.json({
      message: 'Favourite saved'
    });

  } catch (err) {
    console.error('Failed to save favourite:', err);
    res.status(500).json({ error: err.message });
  }
});


// 7. Remove a favourite
router.delete('/favourites/:studentId/:symbolId', async (req, res) => {
  const studentId = Number(req.params.studentId);
  const symbolId = Number(req.params.symbolId);

  if (
    !Number.isInteger(studentId) || studentId < 1 ||
    !Number.isInteger(symbolId) || symbolId < 1
  ) {
    return res.status(400).json({
      message: 'Valid student ID and symbol ID are required'
    });
  }

  try {
    await query(`
      DELETE FROM favourite_symbol
      WHERE student_id = ?
        AND symbol_id = ?
    `, [studentId, symbolId]);

    res.json({
      message: 'Favourite removed'
    });

  } catch (err) {
    console.error('Failed to remove favourite:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
