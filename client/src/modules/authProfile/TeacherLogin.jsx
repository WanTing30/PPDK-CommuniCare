import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

export default function TeacherLogin() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isRegister) {
        await axios.post('http://localhost:5000/api/auth-profile/register', {
          name,
          email,
          password,
        });
        setSuccessMsg('Account created! You can now log in.');
        setIsRegister(false);
        setPassword('');
      } else {
        const res = await axios.post('http://localhost:5000/api/auth-profile/login', {
          email,
          password,
        });
        localStorage.setItem('teacherToken', res.data.token);
        localStorage.setItem('teacherInfo', JSON.stringify(res.data.teacher));
        navigate('/teacher/profiles');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.pageWrapper}>
      <style>{`
        html, body {
          margin: 0;
          padding: 0;
          height: 100%;
          overflow: hidden;
        }
        @keyframes floatGentle {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(18px, -20px) scale(1.04); }
        }
        @keyframes cardFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .back-pill-btn {
          transition: all 0.2s ease;
        }
        .back-pill-btn:hover {
          transform: translateY(-2px);
          background-color: #ffffff !important;
          box-shadow: 0 8px 20px rgba(120, 95, 65, 0.12) !important;
          color: #0f766e !important;
        }
        .login-input:focus {
          border-color: #0f766e !important;
          background-color: #ffffff !important;
          box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.12);
        }
        .primary-submit-btn {
          transition: all 0.2s ease;
        }
        .primary-submit-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(15, 118, 110, 0.28) !important;
          filter: brightness(1.04);
        }
      `}</style>

      {/* Subtle Warm Beige Glow Orbs */}
      <div style={styles.orbTopLeft} />
      <div style={styles.orbBottomRight} />

      {/* Top-Left Floating Back Button (Outside Card) */}
      <div style={styles.topLeftOutside}>
        <Link to="/" className="back-pill-btn" style={styles.backPill}>
          <span>←</span>
          <span>Back to Child Profile Screen</span>
        </Link>
      </div>

      {/* Centered Login Card */}
      <div style={styles.formCard}>
        <div style={styles.formHeader}>
          <span style={styles.badge}>PPDK CommuniCare</span>
          <div style={styles.iconCircle}>{isRegister ? '✨' : '👩‍🏫'}</div>
          <h2 style={styles.formTitle}>
            {isRegister ? 'Create Teacher Account' : 'Teacher Portal Login'}
          </h2>
          <p style={styles.formSubtitle}>
            {isRegister
              ? 'Register your educator credentials to manage student profiles.'
              : 'Sign in to access student communication settings and profiles.'}
          </p>
        </div>

        {error && (
          <div style={styles.alertError}>
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div style={styles.alertSuccess}>
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          {isRegister && (
            <div style={styles.inputGroup}>
              <label style={styles.label}>Full Name</label>
              <input
                type="text"
                placeholder="e.g. Cikgu Sarah"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="login-input"
                style={styles.input}
              />
            </div>
          )}

          <div style={styles.inputGroup}>
            <label style={styles.label}>Teacher Email</label>
            <input
              type="email"
              placeholder="name@ppdk.usm.my"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="login-input"
              style={styles.input}
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Password</label>
            <div style={styles.passwordWrapper}>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="login-input"
                style={styles.passwordInput}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={styles.toggleBtn}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="primary-submit-btn"
            style={{
              ...styles.submitBtn,
              opacity: loading ? 0.75 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading
              ? 'Please wait...'
              : isRegister
              ? 'Create Account'
              : 'Sign In to Portal'}
          </button>
        </form>

        <div style={styles.footerLinks}>
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
              setSuccessMsg('');
            }}
            style={styles.switchModeBtn}
          >
            {isRegister
              ? 'Already have an account? Sign in'
              : 'Need an account? Register here'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: {
    position: 'relative',
    width: '100vw',
    height: '100vh',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    overflow: 'hidden',
    background: 'linear-gradient(135deg, #fdfbf7 0%, #f7efe2 50%, #f1e6d6 100%)',
    fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
  },
  orbTopLeft: {
    position: 'absolute',
    top: '-80px',
    left: '-70px',
    width: '340px',
    height: '340px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(245, 215, 175, 0.45) 0%, rgba(245, 215, 175, 0) 70%)',
    animation: 'floatGentle 10s ease-in-out infinite',
    pointerEvents: 'none',
  },
  orbBottomRight: {
    position: 'absolute',
    bottom: '-90px',
    right: '-80px',
    width: '380px',
    height: '380px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(232, 198, 160, 0.38) 0%, rgba(232, 198, 160, 0) 70%)',
    animation: 'floatGentle 12s ease-in-out infinite reverse',
    pointerEvents: 'none',
  },
  topLeftOutside: {
    position: 'fixed',
    top: '22px',
    left: '24px',
    zIndex: 20,
  },
  backPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 18px',
    borderRadius: '999px',
    backgroundColor: 'rgba(255, 253, 249, 0.88)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: '1px solid rgba(226, 214, 197, 0.9)',
    boxShadow: '0 4px 14px rgba(120, 95, 65, 0.08)',
    color: '#475569',
    fontSize: '13.5px',
    fontWeight: '600',
    textDecoration: 'none',
  },
  formCard: {
    position: 'relative',
    zIndex: 10,
    width: '100%',
    maxWidth: '430px',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    borderRadius: '22px',
    padding: '32px 34px',
    boxShadow: '0 18px 42px rgba(120, 95, 65, 0.1), 0 4px 12px rgba(120, 95, 65, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.95)',
    animation: 'cardFadeUp 0.4s ease-out',
  },
  formHeader: {
    textAlign: 'center',
    marginBottom: '20px',
  },
  badge: {
    display: 'inline-block',
    padding: '4px 13px',
    borderRadius: '999px',
    backgroundColor: '#f0fdfa',
    color: '#0f766e',
    border: '1px solid #99f6e4',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    marginBottom: '12px',
  },
  iconCircle: {
    width: '48px',
    height: '48px',
    borderRadius: '14px',
    background: 'linear-gradient(135deg, #fef3c7 0%, #f5ebe0 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px',
    margin: '0 auto 12px auto',
    boxShadow: '0 4px 10px rgba(180, 140, 90, 0.12)',
  },
  formTitle: {
    fontSize: '23px',
    fontWeight: '700',
    color: '#1e293b',
    margin: '0 0 6px 0',
  },
  formSubtitle: {
    fontSize: '13.5px',
    color: '#64748b',
    margin: 0,
    lineHeight: '1.45',
  },
  alertError: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 13px',
    borderRadius: '10px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#b91c1c',
    fontSize: '13px',
    marginBottom: '14px',
  },
  alertSuccess: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 13px',
    borderRadius: '10px',
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    color: '#15803d',
    fontSize: '13px',
    marginBottom: '14px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
  },
  label: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#334155',
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    fontSize: '14px',
    borderRadius: '10px',
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#faf8f5',
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'all 0.2s ease',
  },
  passwordWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  passwordInput: {
    width: '100%',
    padding: '10px 60px 10px 14px',
    fontSize: '14px',
    borderRadius: '10px',
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#faf8f5',
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'all 0.2s ease',
  },
  toggleBtn: {
    position: 'absolute',
    right: '12px',
    background: 'none',
    border: 'none',
    color: '#0f766e',
    fontSize: '12.5px',
    fontWeight: '600',
    cursor: 'pointer',
    padding: '4px 6px',
  },
  submitBtn: {
    marginTop: '4px',
    width: '100%',
    padding: '11px 16px',
    borderRadius: '10px',
    border: 'none',
    background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
    color: '#ffffff',
    fontSize: '14.5px',
    fontWeight: '600',
    boxShadow: '0 6px 16px rgba(15, 118, 110, 0.22)',
  },
  footerLinks: {
    marginTop: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  switchModeBtn: {
    background: 'none',
    border: 'none',
    color: '#0f766e',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
};