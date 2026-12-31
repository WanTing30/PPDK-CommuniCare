import React, { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import axios from 'axios';
import { hasValidTeacherToken } from './ProtectedRoute';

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
  if (hasValidTeacherToken()) return <Navigate to="/teacher/profiles" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isRegister) {
        await axios.post('/api/auth-profile/register', {
          name,
          email,
          password,
        });
        setSuccessMsg('Account created! You can now log in.');
        setIsRegister(false);
        setPassword('');
      } else {
        const res = await axios.post('/api/auth-profile/login', {
          email,
          password,
        });
        sessionStorage.setItem('teacherToken', res.data.token);
        sessionStorage.setItem('teacherInfo', JSON.stringify(res.data.teacher));
        if (res.data.teacher?.name) {
          sessionStorage.setItem('teacherName', res.data.teacher.name);
        }
        navigate('/teacher/profiles');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to connect to server. Please check your internet connection to sign in');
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
          min-height: 100%;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        @keyframes auroraDrift {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(24px, -18px) scale(1.06); }
        }
        @keyframes appleFadeIn {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .apple-back-pill {
          transition: all 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .apple-back-pill:hover {
          background-color: rgba(255, 255, 255, 0.9) !important;
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08) !important;
          color: #1d1d1f !important;
        }
        .apple-back-pill:hover .back-arrow {
          transform: translateX(-3px);
        }
        .back-arrow {
          display: inline-block;
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .apple-input:focus {
          border-color: #0d9488 !important;
          background-color: #ffffff !important;
          box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.14);
        }
        .apple-submit-btn {
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .apple-submit-btn:hover:not(:disabled) {
          transform: translateY(-1.5px);
          box-shadow: 0 12px 24px -4px rgba(13, 148, 136, 0.38) !important;
          filter: brightness(1.03);
        }
        .apple-submit-btn:active:not(:disabled) {
          transform: scale(0.985);
        }
        .apple-switch-link:hover {
          color: #0f766e !important;
          opacity: 0.85;
        }
      `}</style>

      {/* Background decoration */}
      <div style={styles.auroraMint} />
      <div style={styles.auroraPeach} />
      <div style={styles.auroraSky} />

      {/* Top Navigation Bar */}
      <header style={styles.topBar}>
        <Link to="/" className="apple-back-pill" style={styles.backPill}>
          <span className="back-arrow">←</span>
          <span>Child Profiles</span>
        </Link>
        <div style={styles.brandBadge}>PPDK CommuniCare</div>
      </header>

      {/* Main Centered Glass Card */}
      <main style={styles.mainStage}>
        <div style={styles.formCard}>
          <div style={styles.formHeader}>
            {/* logo badge */}
            <div style={styles.emblemCircle}>
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {isRegister ? (
                  <>
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <line x1="19" y1="8" x2="19" y2="14" />
                    <line x1="22" y1="11" x2="16" y2="11" />
                  </>
                ) : (
                  <>
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </>
                )}
              </svg>
            </div>

            <h1 style={styles.formTitle}>
              {isRegister ? 'Create Teacher Account' : 'Teacher Portal'}
            </h1>
            <p style={styles.formSubtitle}>
              {isRegister
                ? 'Set up your educator credentials to manage student profiles.'
                : 'Sign in to manage student communication profiles.'}
            </p>
          </div>

          {error && (
            <div style={styles.alertError} role="alert">
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div style={styles.alertSuccess} role="status">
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
                  className="apple-input"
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
                className="apple-input"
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
                  className="apple-input"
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
              className="apple-submit-btn"
              style={{
                ...styles.submitBtn,
                opacity: loading ? 0.72 : 1,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading
                ? 'Please wait…'
                : isRegister
                ? 'Create Account'
                : 'Sign In'}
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
              className="apple-switch-link"
              style={styles.switchModeBtn}
            >
              {isRegister
                ? 'Already have an account? Sign in'
                : 'New educator? Create an account'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

const styles = {
  pageWrapper: {
    position: 'relative',
    minHeight: '100vh',
    width: '100%',
    boxSizing: 'border-box',
    overflowX: 'hidden',
    background: 'linear-gradient(135deg, #f3f7f6 0%, #f8f5f0 50%, #eef4fa 100%)',
    color: '#1d1d1f',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Inter', 'Segoe UI', sans-serif",
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: '0 24px 48px 24px',
  },
  auroraMint: {
    position: 'fixed',
    top: '-12%',
    left: '-8%',
    width: '540px',
    height: '540px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(94, 234, 212, 0.34) 0%, rgba(94, 234, 212, 0) 70%)',
    filter: 'blur(30px)',
    animation: 'auroraDrift 14s ease-in-out infinite',
    pointerEvents: 'none',
  },
  auroraPeach: {
    position: 'fixed',
    bottom: '-14%',
    right: '-6%',
    width: '580px',
    height: '580px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(253, 186, 116, 0.32) 0%, rgba(253, 186, 116, 0) 70%)',
    filter: 'blur(32px)',
    animation: 'auroraDrift 16s ease-in-out infinite reverse',
    pointerEvents: 'none',
  },
  auroraSky: {
    position: 'fixed',
    top: '28%',
    right: '18%',
    width: '420px',
    height: '420px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(147, 197, 253, 0.28) 0%, rgba(147, 197, 253, 0) 70%)',
    filter: 'blur(35px)',
    pointerEvents: 'none',
  },
  topBar: {
    position: 'relative',
    zIndex: 10,
    width: '100%',
    maxWidth: '1080px',
    margin: '0 auto',
    height: '76px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    borderRadius: '999px',
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.85)',
    fontSize: '13.5px',
    fontWeight: '500',
    color: '#334155',
    textDecoration: 'none',
  },
  brandBadge: {
    padding: '6px 14px',
    borderRadius: '999px',
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.85)',
    fontSize: '13.5px',
    fontWeight: '600',
    letterSpacing: '-0.01em',
    color: '#0f766e',
  },
  mainStage: {
    position: 'relative',
    zIndex: 10,
    flex: 1,
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    animation: 'appleFadeIn 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
  },
  formCard: {
    width: '100%',
    maxWidth: '420px',
    backgroundColor: 'rgba(255, 255, 255, 0.84)',
    backdropFilter: 'blur(22px)',
    WebkitBackdropFilter: 'blur(22px)',
    borderRadius: '28px',
    padding: '38px 36px 34px 36px',
    boxShadow: '0 20px 44px -12px rgba(15, 23, 42, 0.09), 0 4px 12px -2px rgba(15, 23, 42, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.94)',
  },
  formHeader: {
    textAlign: 'center',
    marginBottom: '24px',
  },
  emblemCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '18px',
    background: 'linear-gradient(135deg, #34d399 0%, #0d9488 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px auto',
    boxShadow: '0 12px 24px -6px rgba(13, 148, 136, 0.35)',
  },
  formTitle: {
    fontSize: '26px',
    fontWeight: '700',
    letterSpacing: '-0.02em',
    color: '#1d1d1f',
    margin: '0 0 8px 0',
  },
  formSubtitle: {
    fontSize: '14.5px',
    color: '#6e6e73',
    margin: 0,
    lineHeight: '1.45',
  },
  alertError: {
    padding: '11px 14px',
    borderRadius: '14px',
    backgroundColor: 'rgba(254, 242, 242, 0.9)',
    border: '1px solid rgba(254, 202, 202, 0.9)',
    color: '#dc2626',
    fontSize: '13.5px',
    fontWeight: '500',
    marginBottom: '16px',
    textAlign: 'center',
  },
  alertSuccess: {
    padding: '11px 14px',
    borderRadius: '14px',
    backgroundColor: 'rgba(240, 253, 244, 0.9)',
    border: '1px solid rgba(187, 247, 208, 0.9)',
    color: '#15803d',
    fontSize: '13.5px',
    fontWeight: '500',
    marginBottom: '16px',
    textAlign: 'center',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#424245',
  },
  input: {
    width: '100%',
    padding: '12px 15px',
    fontSize: '14.5px',
    borderRadius: '14px',
    border: '1px solid rgba(0, 0, 0, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    color: '#1d1d1f',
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
    padding: '12px 62px 12px 15px',
    fontSize: '14.5px',
    borderRadius: '14px',
    border: '1px solid rgba(0, 0, 0, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    color: '#1d1d1f',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'all 0.2s ease',
  },
  toggleBtn: {
    position: 'absolute',
    right: '12px',
    background: 'none',
    border: 'none',
    color: '#0d9488',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    padding: '4px 6px',
  },
  submitBtn: {
    marginTop: '6px',
    width: '100%',
    padding: '13px 18px',
    borderRadius: '999px',
    border: 'none',
    background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: '600',
    letterSpacing: '-0.01em',
    boxShadow: '0 8px 20px -4px rgba(13, 148, 136, 0.32)',
  },
  footerLinks: {
    marginTop: '20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  switchModeBtn: {
    background: 'none',
    border: 'none',
    color: '#0d9488',
    fontSize: '13.5px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'opacity 0.2s ease',
  },
};