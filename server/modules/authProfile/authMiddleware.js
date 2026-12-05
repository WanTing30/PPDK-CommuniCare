const jwt = require('jsonwebtoken');

function verifyTeacherToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ message: 'Access Denied: Teacher login required.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'communicare_secret_key_2026');
    if (decoded.role !== 'teacher') {
      return res.status(403).json({ message: 'Forbidden: Teacher role required.' });
    }
    req.teacher = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Invalid or expired token.' });
  }
}

module.exports = { verifyTeacherToken };