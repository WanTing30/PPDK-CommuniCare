const express = require('express');
const { verifyTeacherToken } = require('../authProfile/authMiddleware');
const { readRange } = require('./dateRange');
const service = require('./progressMonitoringService');
const { getTotals, writeSummary, buildPdf } = require('./progressReport');

const router = express.Router();

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Sends every error as JSON so that a database problem never crashes the server
const handle = (action) => async (req, res) => {
  try {
    await action(req, res);
  } catch (error) {
    if (error instanceof RequestError) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error('Progress monitoring error:', error.message);
    res.status(503).json({ message: 'Progress data is unavailable. Please try again later.' });
  }
};

function readId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new RequestError(400, 'Invalid ID');
  return id;
}

function requireRange(query) {
  const range = readRange(query);
  if (!range) throw new RequestError(400, 'Invalid date range');
  return range;
}

// The PDF font has Latin letters only, so other characters are refused instead of printed wrongly
const PRINTABLE = /^[\n\x20-\x7E\u00A0-\u00FF‘’“”–—•…€]*$/;
const MAX_NOTE_LENGTH = 1000;

function readNote(value) {
  if (typeof value !== 'string' || !value.trim()) throw new RequestError(400, 'Write a note first.');
  const note = value.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').trim();
  if (note.length > MAX_NOTE_LENGTH) {
    throw new RequestError(400, `A note can have up to ${MAX_NOTE_LENGTH} characters.`);
  }
  if (!PRINTABLE.test(note)) {
    throw new RequestError(400, 'A note cannot have emoji or non-Latin letters.');
  }
  return note;
}

async function requireStudent(req) {
  const student = await service.findStudent(readId(req.params.id));
  if (!student) throw new RequestError(404, 'Student not found');
  return student;
}

// Security: every route below needs a valid teacher login.
// Teachers share the centre's students, so any teacher can open any student.
router.use(verifyTeacherToken);

// 1. All students of the centre
router.get('/overview', handle(async (req, res) => {
  const range = requireRange(req.query);
  res.json({ range, students: await service.getOverview(range) });
}));

// 2. All progress metrics of one student
router.get('/students/:id/summary', handle(async (req, res) => {
  const range = requireRange(req.query);
  const student = await requireStudent(req);
  res.json(await service.getStudentSummary(student, range));
}));

// 3. Communication and activity history of one student
router.get('/students/:id/history', handle(async (req, res) => {
  const range = requireRange(req.query);
  const type = req.query.type || 'all';
  if (!['all', 'symbol', 'activity'].includes(type)) {
    throw new RequestError(400, 'Invalid history type');
  }
  const page = readId(req.query.page || 1);
  const limit = Math.min(readId(req.query.limit || 15), 100);

  const student = await requireStudent(req);
  res.json(await service.getHistory(student.student_id, range, { type, page, limit }));
}));

// 4. Teacher's notes about one student. Every teacher can read them, only the author can delete.
router.get('/students/:id/notes', handle(async (req, res) => {
  const range = requireRange(req.query);
  const student = await requireStudent(req);
  const notes = await service.getNotes(student.student_id, range);
  res.json({
    notes: notes.map(({ teacher_id, ...note }) => ({
      ...note, mine: teacher_id === req.teacher.teacher_id
    }))
  });
}));

router.post('/students/:id/notes', handle(async (req, res) => {
  const note = readNote(req.body?.note);
  const student = await requireStudent(req);
  const noteId = await service.addNote(student.student_id, req.teacher.teacher_id, note);
  res.status(201).json({ message: 'Note saved', note_id: noteId });
}));

router.delete('/students/:id/notes/:noteId', handle(async (req, res) => {
  const deleted = await service.deleteNote(
    readId(req.params.noteId), readId(req.params.id), req.teacher.teacher_id
  );
  if (!deleted) throw new RequestError(404, 'Note not found');
  res.json({ message: 'Note deleted' });
}));

// 5. Create a progress report. The numbers are saved, so it never changes later.
router.post('/students/:id/reports', handle(async (req, res) => {
  const range = requireRange(req.body);
  const student = await requireStudent(req);
  const { metrics } = await service.getStudentSummary(student, range);

  const reportId = await service.saveReport({
    studentId: student.student_id,
    teacherId: req.teacher.teacher_id,
    totals: getTotals(metrics),
    snapshot: {
      student,
      range,
      metrics,
      text: writeSummary(student, metrics),
      notes: await service.getNotesForReport(student.student_id, range),
      createdAt: readRange({ days: 1 }).to
    }
  });

  res.status(201).json({ message: 'Progress report created', report_id: reportId });
}));

// 6. Download a progress report as PDF
router.get('/reports/:id/pdf', handle(async (req, res) => {
  const report = await service.findReport(readId(req.params.id));
  if (!report) throw new RequestError(404, 'Report not found');

  const pdf = await buildPdf(JSON.parse(report.summary));
  res
    .set('Content-Disposition', `attachment; filename="progress-report-${report.report_id}.pdf"`)
    .type('application/pdf')
    .send(pdf);
}));

module.exports = router;