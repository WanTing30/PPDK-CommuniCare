import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function TeacherLogin() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      if (isRegister) {
        await axios.post('http://localhost:5000/api/auth-profile/register', { name, email, password });
        setMessage('Account created! You can now log in.');
        setIsRegister(false);
        setPassword('');
      } else {
        const res = await axios.post('http://localhost:5000/api/auth-profile/login', { email, password });
        localStorage.setItem('teacherToken', res.data.token);
        localStorage.setItem('teacherName', res.data.teacher.name);
        navigate('/teacher/profiles');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '4rem auto', padding: '2rem', fontFamily: 'sans-serif', border: '1px solid #cbd5e1', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
      <h2 style={{ marginTop: 0 }}>{isRegister ? 'Register Teacher Account' : 'Teacher Portal Login'}</h2>

      {message && <p style={{ color: '#16a34a', background: '#f0fdf4', padding: '0.6rem', borderRadius: '6px' }}>{message}</p>}
      {error && <p style={{ color: '#dc2626', background: '#fef2f2', padding: '0.6rem', borderRadius: '6px' }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {isRegister && (
          <input
            type="text"
            placeholder="Full Name (e.g., Cikgu Sarah)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
          />
        )}
        <input
          type="email"
          placeholder="Teacher Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
        />
        <button type="submit" style={{ padding: '0.8rem', background: '#2563eb', color: 'white', fontWeight: 'bold', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
          {isRegister ? 'Create Account' : 'Login'}
        </button>
      </form>

      <div style={{ marginTop: '1.2rem', textAlign: 'center', fontSize: '0.9rem' }}>
        <button
          onClick={() => { setIsRegister(!isRegister); setError(''); setMessage(''); }}
          style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', textDecoration: 'underline' }}
        >
          {isRegister ? 'Already have an account? Login' : 'Need an account? Register here'}
        </button>
      </div>

      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <Link to="/" style={{ color: '#64748b', fontSize: '0.85rem' }}>← Back to Child Profile Screen</Link>
      </div>
    </div>
  );
}