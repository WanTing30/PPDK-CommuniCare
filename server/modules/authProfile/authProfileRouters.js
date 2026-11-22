const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../config/db');
const { verifyTeacherToken } = require('./authMiddleware');

const router = express.Router();

// 1. Register a New Teacher Account
router.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  try {
    const hash = bcrypt.hashSync(password, 10);
    const stmt = db.prepare('INSERT INTO teacher (name, email, password_hash) VALUES (?, ?, ?)');
    const info = stmt.run(name, email, hash);
    res.status(201).json({ message: 'Teacher registered successfully', teacher_id: info.lastInsertRowid });
  } catch (err) {
    res.status(400).json({ message: 'Email already exists or invalid data', error: err.message });
  }
});

// 2. Teacher Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  try {
    const teacher = db.prepare('SELECT * FROM teacher WHERE email = ?').get(email);
    if (!teacher) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = bcrypt.compareSync(password, teacher.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { teacher_id: teacher.teacher_id, email: teacher.email, role: 'teacher' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      teacher: { teacher_id: teacher.teacher_id, name: teacher.name, email: teacher.email }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Get All Student Profiles + Preferences (Used by Child Profile Select & Teacher List)
router.get('/students', (req, res) => {
  try {
    const students = db.prepare(`
      SELECT s.*, c.audio_enabled, c.symbol_size, c.preferred_language
      FROM student_profile s
      LEFT JOIN communication_preference c ON s.student_id = c.student_id
    `).all();
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Create Student Profile + Preferences (Protected - Teacher Only)
router.post('/students', verifyTeacherToken, (req, res) => {
  const { name, age, communication_level, avatar_path, audio_enabled, symbol_size, preferred_language } = req.body;
  try {
    const createStudentTransaction = db.transaction(() => {
      const insertStudent = db.prepare(
        'INSERT INTO student_profile (teacher_id, name, age, communication_level, avatar_path) VALUES (?, ?, ?, ?, ?)'
      );
      const studentInfo = insertStudent.run(
        req.teacher.teacher_id,
        name,
        age,
        communication_level || 'Beginner',
        avatar_path || null
      );
      const studentId = studentInfo.lastInsertRowid;

      const insertPref = db.prepare(
        'INSERT INTO communication_preference (student_id, audio_enabled, symbol_size, preferred_language) VALUES (?, ?, ?, ?)'
      );
      insertPref.run(
        studentId,
        audio_enabled === false ? 0 : 1,
        symbol_size || 'Large',
        preferred_language || 'English'
      );

      return studentId;
    });

    const newStudentId = createStudentTransaction();
    res.status(201).json({ message: 'Student profile created', student_id: newStudentId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Update Student Profile & Preferences (Protected - Teacher Only)
router.put('/students/:id', verifyTeacherToken, (req, res) => {
  const { id } = req.params;
  const { name, age, communication_level, audio_enabled, symbol_size, preferred_language } = req.body;
  try {
    db.prepare(
      'UPDATE student_profile SET name = ?, age = ?, communication_level = ? WHERE student_id = ?'
    ).run(name, age, communication_level, id);

    db.prepare(
      'UPDATE communication_preference SET audio_enabled = ?, symbol_size = ?, preferred_language = ? WHERE student_id = ?'
    ).run(audio_enabled ? 1 : 0, symbol_size, preferred_language, id);

    res.json({ message: 'Student profile and preferences updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Delete Student Profile (Protected - Teacher Only)
router.delete('/students/:id', verifyTeacherToken, (req, res) => {
  try {
    db.prepare('DELETE FROM student_profile WHERE student_id = ?').run(req.params.id);
    res.json({ message: 'Student profile deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;