
const express = require('express');
const db = require('../../database');

const bank = require(
  '../../../client/src/modules/feelingsChoices/activityBank.json'
);

const router = express.Router();

const query = (sql, args = []) => db.execute({ sql, args });

router.post('/attempts', async (req, res) => {
  const {
    attempt_id,
    student_id,
    activity_type,
    answers,
    completed_at
  } = req.body;

  const studentId = Number(student_id);

  if (!Number.isInteger(studentId) || studentId < 1) {
    return res.status(400).json({
      message: 'Valid student ID required'
    });
  }

  if (
    activity_type !== 'feelings' &&
    activity_type !== 'choices'
  ) {
    return res.status(400).json({
      message: 'Invalid activity type'
    });
  }

  const questions = bank.activities[activity_type];

  if (
    typeof attempt_id !== 'string' ||
    !attempt_id ||
    !Array.isArray(answers) ||
    answers.length !== questions.length ||
    Number.isNaN(Date.parse(completed_at))
  ) {
    return res.status(400).json({
      message: 'Invalid activity record'
    });
  }

  const usedCodes = new Set();
  const responses = [];

  // Validate all responses before saving
  for (const answer of answers) {
    const question = questions.find(
      q => q.code === answer?.activity_code
    );

    if (
      !question ||
      !question.options.includes(answer.answer) ||
      usedCodes.has(question.code)
    ) {
      return res.status(400).json({
        message: 'Invalid activity answer'
      });
    }

    usedCodes.add(question.code);

    responses.push({
      question,
      selectedAnswer: answer.answer
    });
  }

  try {
    // Verify that the student exists
    const student = await query(
      `SELECT student_id
       FROM student_profile
       WHERE student_id = ?`,
      [studentId]
    );

    if (student.rows.length === 0) {
      return res.status(404).json({
        message: 'Student not found'
      });
    }

    const databaseType = activity_type === 'feelings'
      ? 'EmotionRecognition'
      : 'ChoiceActivity';

    const records = [];

    for (const response of responses) {
      const question = response.question;

      // Retrieve actual activity and symbol IDs
      const result = await query(
        `SELECT
           a.activity_id,
           ps.symbol_id
         FROM activity a
         JOIN activity_option ao
           ON a.activity_id = ao.activity_id
         JOIN picture_symbol ps
           ON ao.symbol_id = ps.symbol_id
         WHERE a.activity_name = ?
           AND a.activity_type = ?
           AND ps.symbol_name = ?
         ORDER BY a.activity_id, ps.symbol_id
         LIMIT 1`,
        [
          question.name,
          databaseType,
          response.selectedAnswer
        ]
      );

      if (result.rows.length === 0) {
        return res.status(409).json({
          message: 'Activity data has not been configured'
        });
      }

      const correct = activity_type === 'feelings'
        ? Number(response.selectedAnswer === question.answer)
        : null;

      records.push({
        activityId: result.rows[0].activity_id,
        symbolId: result.rows[0].symbol_id,
        correct,
        responseId: `${attempt_id}:${question.code}`
      });
    }

    // Save each question response
    for (const record of records) {
      await query(
        `INSERT INTO activity_attempt (
           student_id,
           activity_id,
           selected_symbol_id,
           is_correct,
           score,
           attempted_at,
           client_response_id
         )
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(client_response_id) DO NOTHING`,
        [
          studentId,
          record.activityId,
          record.symbolId,
          record.correct,
          record.correct,
          completed_at,
          record.responseId
        ]
      );
    }

    res.status(201).json({
      message: 'Activity saved successfully'
    });

  } catch (error) {
    console.error('Activity saving failed:', error.message);

    res.status(503).json({
      message: 'Unable to save activity. Please retry later.'
    });
  }
});

module.exports = router;
