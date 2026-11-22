import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function ManageProfiles() {
  const [students, setStudents] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    age: '',
    communication_level: 'Beginner',
    audio_enabled: true,
    symbol_size: 'Large',
    preferred_language: 'English'
  });

  const navigate = useNavigate();
  const token = localStorage.getItem('teacherToken');
  const teacherName = localStorage.getItem('teacherName') || 'Teacher';

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const fetchStudents = () => {
    axios.get('http://localhost:5000/api/auth-profile/students')
      .then((res) => setStudents(res.data))
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      age: '',
      communication_level: 'Beginner',
      audio_enabled: true,
      symbol_size: 'Large',
      preferred_language: 'English'
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await axios.put(`http://localhost:5000/api/auth-profile/students/${editingId}`, form, authHeaders);
      } else {
        await axios.post('http://localhost:5000/api/auth-profile/students', form, authHeaders);
      }
      resetForm();
      fetchStudents();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  const handleEditClick = (student) => {
    setEditingId(student.student_id);
    setForm({
      name: student.name,
      age: student.age || '',
      communication_level: student.communication_level || 'Beginner',
      audio_enabled: Boolean(student.audio_enabled),
      symbol_size: student.symbol_size || 'Large',
      preferred_language: student.preferred_language || 'English'
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this student profile?')) return;
    await axios.delete(`http://localhost:5000/api/auth-profile/students/${id}`, authHeaders);
    fetchStudents();
  };

  const handleLogout = () => {
    localStorage.removeItem('teacherToken');
    localStorage.removeItem('teacherName');
    navigate('/teacher/login');
  };

  return (
    <div style={{ maxWidth: '900px', margin: '2rem auto', padding: '1.5rem', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Student Profiles & Preferences</h2>
          <p style={{ margin: '0.25rem 0 0', color: '#64748b' }}>Welcome, {teacherName}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={() => navigate('/')} style={{ padding: '0.5rem 1rem', background: '#e2e8f0', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
            Child View
          </button>
          <button onClick={handleLogout} style={{ padding: '0.5rem 1rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      </div>

      {/* Add / Edit Student Form */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center', margin: '1.5rem 0', padding: '1.2rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
        <input
          placeholder="Student Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
          style={{ padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
        />
        <input
          type="number"
          placeholder="Age"
          value={form.age}
          onChange={(e) => setForm({ ...form, age: e.target.value })}
          required
          style={{ width: '75px', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
        />
        <select value={form.communication_level} onChange={(e) => setForm({ ...form, communication_level: e.target.value })} style={{ padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
          <option>Beginner</option>
          <option>Intermediate</option>
          <option>Advanced</option>
        </select>
        <select value={form.symbol_size} onChange={(e) => setForm({ ...form, symbol_size: e.target.value })} style={{ padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
          <option>Small</option>
          <option>Medium</option>
          <option>Large</option>
        </select>
        <select value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value })} style={{ padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
          <option>English</option>
          <option>Malay</option>
          <option>Bilingual</option>
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.9rem' }}>
          <input
            type="checkbox"
            checked={form.audio_enabled}
            onChange={(e) => setForm({ ...form, audio_enabled: e.target.checked })}
          />
          Audio On
        </label>
        <button type="submit" style={{ padding: '0.55rem 1.1rem', background: editingId ? '#2563eb' : '#16a34a', color: 'white', fontWeight: 'bold', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
          {editingId ? 'Update Student' : '+ Add Student'}
        </button>
        {editingId && (
          <button type="button" onClick={resetForm} style={{ padding: '0.55rem 0.9rem', background: '#94a3b8', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
            Cancel
          </button>
        )}
      </form>

      {/* Student List Table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ background: '#e2e8f0' }}>
            <th style={{ padding: '0.75rem' }}>Name</th>
            <th style={{ padding: '0.75rem' }}>Age</th>
            <th style={{ padding: '0.75rem' }}>Level</th>
            <th style={{ padding: '0.75rem' }}>Symbol Size</th>
            <th style={{ padding: '0.75rem' }}>Language</th>
            <th style={{ padding: '0.75rem' }}>Audio</th>
            <th style={{ padding: '0.75rem' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.student_id} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={{ padding: '0.75rem', fontWeight: 'bold' }}>{s.name}</td>
              <td style={{ padding: '0.75rem' }}>{s.age}</td>
              <td style={{ padding: '0.75rem' }}>{s.communication_level}</td>
              <td style={{ padding: '0.75rem' }}>{s.symbol_size}</td>
              <td style={{ padding: '0.75rem' }}>{s.preferred_language}</td>
              <td style={{ padding: '0.75rem' }}>{s.audio_enabled ? 'Yes' : 'No'}</td>
              <td style={{ padding: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                <button onClick={() => handleEditClick(s)} style={{ padding: '0.3rem 0.7rem', background: '#eab308', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                  Edit
                </button>
                <button onClick={() => handleDelete(s.student_id)} style={{ padding: '0.3rem 0.7rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}