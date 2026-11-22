import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function ProfileSelect() {
  const [students, setStudents] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    axios.get('http://localhost:5000/api/auth-profile/students')
      .then((res) => setStudents(res.data))
      .catch((err) => console.error('Error loading students:', err));
  }, []);

  const handleSelectStudent = (student) => {
    localStorage.setItem('activeStudent', JSON.stringify(student));
    navigate('/child/board');
  };

  return (
    <div style={{ padding: '3rem 1.5rem', textAlign: 'center', fontFamily: 'sans-serif', maxWidth: '900px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2.2rem', color: '#1e293b' }}>Who is learning today?</h1>
      <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Tap your picture to start</p>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', flexWrap: 'wrap', marginTop: '2.5rem' }}>
        {students.map((student) => (
          <button
            key={student.student_id}
            onClick={() => handleSelectStudent(student)}
            style={{
              width: '210px',
              height: '230px',
              fontSize: '1.4rem',
              fontWeight: 'bold',
              borderRadius: '24px',
              border: '3px solid #2563eb',
              background: '#eff6ff',
              color: '#1e3a8a',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.8rem',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.12)'
            }}
          >
            <div style={{ fontSize: '4rem' }}>🧒</div>
            <span>{student.name}</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 'normal', color: '#475569' }}>
              {student.communication_level}
            </span>
          </button>
        ))}
      </div>

      <div style={{ marginTop: '4.5rem' }}>
        <Link to="/teacher/login" style={{ color: '#2563eb', fontWeight: '600', textDecoration: 'none' }}>
          Teacher Portal Login →
        </Link>
      </div>
    </div>
  );
}