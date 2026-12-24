const express = require('express');
const { verifyTeacherToken } = require('../authProfile/authMiddleware');
const { readRange } = require('./dateRange');
const service = require('./progressMonitoringService');
const { getTotals, writeSummary, buildPdf } = require('./progressReport');

const router = express.Router();

class RequestError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Sends every error as JSON so that a database problem never crashes the server
const handle = (action) => async (req, res) => {
  try {
    await action(req, res);
  } catch (error) {
    if (error instanceof RequestError) {
      return res.status(error.status).json({ message: error.message, code: error.code });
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

function checkOwner(record, req, label) {
  if (!record) throw new RequestError(404, `${label} not found`);
  if (record.teacher_id !== req.teacher.teacher_id) {
    throw new RequestError(403, 'This student is not in your class.', 'NOT_YOUR_STUDENT');
  }
}

async function requireOwnStudent(req) {
  const student = await service.findStudent(readId(req.params.id));
  checkOwner(student, req, 'Student');

  const { teacher_id, ...details } = student;
  return details;
}

// Security: every route below needs a valid teacher login
router.use(verifyTeacherToken);

// 1. All students of the logged-in teacher
router.get('/overview', handle(async (req, res) => {
  const range = requireRange(req.query);
  res.json({ range, students: await service.getOverview(req.teacher.teacher_id, range) });
}));

// 2. All progress metrics of one student
router.get('/students/:id/summary', handle(async (req, res) => {
  const range = requireRange(req.query);
  const student = await requireOwnStudent(req);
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

  const student = await requireOwnStudent(req);
  res.json(await service.getHistory(student.student_id, range, { type, page, limit }));
}));

// 4. Create a progress report. The numbers are saved, so it never changes later.
router.post('/students/:id/reports', handle(async (req, res) => {
  const range = requireRange(req.body);
  const student = await requireOwnStudent(req);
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
      createdAt: readRange({ days: 1 }).to
    }
  });

  res.status(201).json({ message: 'Progress report created', report_id: reportId });
}));

// 5. Download a progress report as PDF
router.get('/reports/:id/pdf', handle(async (req, res) => {
  const report = await service.findReport(readId(req.params.id));
  checkOwner(report, req, 'Report');

  const pdf = await buildPdf(JSON.parse(report.summary));
  res
    .set('Content-Disposition', `attachment; filename="progress-report-${report.report_id}.pdf"`)
    .type('application/pdf')
    .send(pdf);
}));

module.exports = router;