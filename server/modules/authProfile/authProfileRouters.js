
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../database');
const { verifyTeacherToken } = require('./authMiddleware');

const router = express.Router();
const VALID_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const VALID_SIZES = ['Small', 'Medium', 'Large'];

//Register a New Teacher Account
router.post('/register', async (req, res) => {
  const cleanName = (req.body.name || '').trim();
  const cleanEmail = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  if (!cleanName || !cleanEmail || !password) {
    return res.status(400).json({
      message: 'Name, email, and password are required'
    });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({
      message: 'Please enter a valid email address'
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      message: 'Password must be at least 6 characters long'
    });
  }

  try {
    const existingTeacher = await db.sql`
      SELECT teacher_id
      FROM teacher
      WHERE LOWER(email) = ${cleanEmail}
    `;

    if (existingTeacher.length > 0) {
      return res.status(409).json({
        message: 'An account with this email already exists'
      });
    }
    const hash = await bcrypt.hash(password, 10);

    const result = await db.sql`
      INSERT INTO teacher (name, email, password_hash)
      VALUES (${cleanName}, ${cleanEmail}, ${hash})
      RETURNING teacher_id
    `;

    res.status(201).json({
      message: 'Teacher registered successfully',
      teacher_id: result[0].teacher_id
    });

  } catch (err) {
    console.error('Teacher registration failed:', err);
    res.status(500).json({
      message: 'Unable to register teacher account'
    });
  }
});


//Teacher Login
router.post('/login', async (req, res) => {
  const cleanEmail = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  if (!cleanEmail || !password) {
    return res.status(400).json({
      message: 'Email and password are required'
    });
  }

  try {
    const result = await db.sql`
      SELECT *
      FROM teacher
      WHERE LOWER(email) = ${cleanEmail}
    `;

    const teacher = result[0];

    if (!teacher) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      teacher.password_hash
    );

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is missing from .env');
      return res.status(500).json({
        message: 'Server authentication configuration error'
      });
    }

    const token = jwt.sign(
      {
        teacher_id: teacher.teacher_id,
        email: teacher.email,
        role: 'teacher'
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      teacher: {
        teacher_id: teacher.teacher_id,
        name: teacher.name,
        email: teacher.email
      }
    });

  } catch (err) {
    console.error('Teacher login failed:', err);
    res.status(500).json({ message: 'Unable to log in right now' });
  }
});


//Get All Student Profiles + Preferences
router.get('/students', async (req, res) => {
  try {
    const students = await db.sql`
      SELECT
        s.*,
        c.audio_enabled,
        c.symbol_size,
        c.preferred_language
      FROM student_profile s
      LEFT JOIN communication_preference c
        ON s.student_id = c.student_id
    `;

    res.json(students);

  } catch (err) {
    console.error('Failed to fetch students:', err);
    res.status(500).json({ message: 'Unable to load student profiles' });
  }
});

//Create Student Profile + Preferences
router.post('/students', verifyTeacherToken, async (req, res) => {
  const cleanName = (req.body.name || '').trim();
  const parsedAge = Number(req.body.age);

  const {
    communication_level,
    avatar_path,
    audio_enabled,
    symbol_size,
    preferred_language
  } = req.body;

  if (!cleanName) {
    return res.status(400).json({
      message: 'Student name is required'
    });
  }

  if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 30) {
    return res.status(400).json({
      message: 'Age must be a valid number between 1 and 30'
    });
  }

  const level = communication_level || 'Beginner';
  const size = symbol_size || 'Large';

  if (!VALID_LEVELS.includes(level)) {
    return res.status(400).json({
      message: 'Communication level must be Beginner, Intermediate, or Advanced'
    });
  }

  if (!VALID_SIZES.includes(size)) {
    return res.status(400).json({
      message: 'Symbol size must be Small, Medium, or Large'
    });
  }

  let studentId;

  try {
    const result = await db.sql`
      INSERT INTO student_profile
        (teacher_id, name, age, communication_level, avatar_path)
      VALUES (
        ${req.teacher.teacher_id},
        ${cleanName},
        ${parsedAge},
        ${communication_level || 'Beginner'},
        ${avatar_path || null}
      )
      RETURNING student_id
    `;

    studentId = result[0].student_id;

    await db.sql`
      INSERT INTO communication_preference
        (student_id, audio_enabled, symbol_size, preferred_language)
      VALUES (
        ${studentId},
        ${audio_enabled === false ? 0 : 1},
        ${symbol_size || 'Large'},
        ${preferred_language || 'English'}
      )
    `;

    res.status(201).json({
      message: 'Student profile created',
      student_id: studentId
    });

  } catch (err) {
    // Compensate if preference creation fails
    if (studentId !== undefined) {
      try {
        await db.sql`
          DELETE FROM student_profile
          WHERE student_id = ${studentId}
        `;
      } catch (cleanupError) {
        console.error('Student cleanup failed:', cleanupError);
      }
    }

    console.error('Create student failed:', err);
    res.status(500).json({ message: 'Unable to create student profile' });
  }
});


//Update Student Profile + Preferences
router.put('/students/:id', verifyTeacherToken, async (req, res) => {
  const studentId = Number(req.params.id);
  const cleanName = (req.body.name || '').trim();
  const parsedAge = Number(req.body.age);

  const {
    communication_level,
    audio_enabled,
    symbol_size,
    preferred_language
  } = req.body;

  if (!Number.isInteger(studentId) || studentId < 1) {
    return res.status(400).json({
      message: 'Invalid student ID'
    });
  }

  if (!cleanName) {
    return res.status(400).json({
      message: 'Student name is required'
    });
  }

  if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 30) {
    return res.status(400).json({
      message: 'Age must be a valid number between 1 and 30'
    });
  }

  const level = communication_level || 'Beginner';
  const size = symbol_size || 'Large';

  if (!VALID_LEVELS.includes(level)) {
    return res.status(400).json({
      message: 'Communication level must be Beginner, Intermediate, or Advanced'
    });
  }

  if (!VALID_SIZES.includes(size)) {
    return res.status(400).json({
      message: 'Symbol size must be Small, Medium, or Large'
    });
  }

  try {
    const existing = await db.sql`
      SELECT student_id
      FROM student_profile
      WHERE student_id = ${studentId}
    `;

    if (existing.length === 0) {
      return res.status(404).json({
        message: 'Student profile not found'
      });
    }

    await db.sql`
      UPDATE student_profile
      SET
        name = ${cleanName},
        age = ${parsedAge},
        communication_level = ${level}
      WHERE student_id = ${studentId}
    `;

    await db.sql`
      UPDATE communication_preference
      SET
        audio_enabled = ${audio_enabled ? 1 : 0},
        symbol_size = ${size},
        preferred_language = ${preferred_language}
      WHERE student_id = ${studentId}
    `;

    res.json({
      message: 'Student profile and preferences updated'
    });

  } catch (err) {
    console.error('Update student failed:', err);
    res.status(500).json({ message: 'Unable to update student profile' });
  }
});


//Delete Student Profile
router.delete('/students/:id', verifyTeacherToken, async (req, res) => {
  const studentId = Number(req.params.id);

  if (!Number.isInteger(studentId) || studentId < 1) {
    return res.status(400).json({
      message: 'Invalid student ID'
    });
  }

  try {
    const existing = await db.sql`
      SELECT student_id
      FROM student_profile
      WHERE student_id = ${studentId}
    `;

    if (existing.length === 0) {
      return res.status(404).json({
        message: 'Student profile not found'
      });
    }

    await db.sql`
      DELETE FROM communication_preference
      WHERE student_id = ${studentId}
    `;

    await db.sql`
      DELETE FROM student_profile
      WHERE student_id = ${studentId}
    `;

    res.json({
      message: 'Student profile deleted'
    });

  } catch (err) {
    console.error('Delete student failed:', err);
    res.status(500).json({ message: 'Unable to delete student profile' });
  }
});

module.exports = router;
