import React, { useEffect, useState} from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { prepareAllBoards  } from '../communicationBoard/offlineBoard';

// Apple-inspired curated soft-gradient avatar palette (unique per student)
const AVATAR_THEMES = [
  {
    bg: 'linear-gradient(135deg, #34d399 0%, #0d9488 100%)',
    shadow: '0 14px 28px -6px rgba(13, 148, 136, 0.35)'
  },
  {
    bg: 'linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)',
    shadow: '0 14px 28px -6px rgba(37, 99, 235, 0.35)'
  },
  {
    bg: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
    shadow: '0 14px 28px -6px rgba(245, 158, 11, 0.35)'
  },
  {
    bg: 'linear-gradient(135deg, #f472b6 0%, #db2777 100%)',
    shadow: '0 14px 28px -6px rgba(219, 39, 119, 0.35)'
  },
  {
    bg: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)',
    shadow: '0 14px 28px -6px rgba(124, 58, 237, 0.35)'
  }
];

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

export default function ProfileSelect() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [lastSynced, setLastSynced] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // Pre-warm browser speech synthesis engine to prevent cold-start audio delay
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    const fetchStudents = async () => {
      const savedStudents = localStorage.getItem('cachedStudents');
      if (savedStudents) {
        setStudents(JSON.parse(savedStudents));
        setLoading(false);
      }

      try {
        const res = await axios.get('/api/auth-profile/students', { timeout: 8000 });
        setStudents(res.data);
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        localStorage.setItem('cachedStudents', JSON.stringify(res.data));
        localStorage.setItem('cachedStudentsTime', nowStr);
        setLastSynced(nowStr);
        setIsOffline(false);
        prepareAllBoards(res.data);
      } catch (err) {
        console.warn('Backend unreachable, loading cached student profiles.');
        const cached = localStorage.getItem('cachedStudents');
        const savedTime = localStorage.getItem('cachedStudentsTime');
        if (cached) {
          setStudents(JSON.parse(cached));
          if (savedTime) setLastSynced(savedTime);
          setIsOffline(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      fetchStudents();
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleSelectStudent = (student) => {
    const normalizedStudent = {
      ...student,
      preferred_language: 'English'
    };
    localStorage.setItem('activeStudent', JSON.stringify(normalizedStudent));
    localStorage.setItem('selectedStudent', JSON.stringify(normalizedStudent));

    if (student.audio_enabled !== 0 && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(`Hello ${student.name}`);
      utterance.lang = 'en-US';
      utterance.rate = 0.95;

      // Prefer local offline English voice to avoid network TTS latency
      const voices = window.speechSynthesis.getVoices();
      const localEnVoice =
        voices.find((v) => v.lang.startsWith('en') && v.localService) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (localEnVoice) {
        utterance.voice = localEnVoice;
      }

      window.speechSynthesis.speak(utterance);
    }

    navigate('/child/board');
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
        @keyframes appleFadeIn {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes auroraDrift {
          0%, 100% {
            transform: translate(0px, 0px) scale(1);
          }
          50% {
            transform: translate(24px, -18px) scale(1.06);
          }
        }
        .apple-nav-link {
          transition: all 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .apple-nav-link:hover {
          background-color: rgba(255, 255, 255, 0.85) !important;
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08) !important;
          color: #1d1d1f !important;
        }
        .apple-nav-link:hover .nav-arrow {
          transform: translateX(3px);
        }
        .nav-arrow {
          display: inline-block;
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .apple-student-card {
          transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.32s cubic-bezier(0.22, 1, 0.36, 1),
                      background-color 0.32s ease,
                      border-color 0.32s ease;
        }
        .apple-student-card:hover {
          transform: translateY(-7px) scale(1.02);
          background-color: rgba(255, 255, 255, 0.96) !important;
          border-color: rgba(255, 255, 255, 1) !important;
          box-shadow: 0 28px 54px -12px rgba(15, 118, 110, 0.14),
                      0 10px 20px -6px rgba(15, 23, 42, 0.05) !important;
        }
        .apple-student-card:active {
          transform: translateY(-1px) scale(0.985);
          transition-duration: 0.1s;
        }
        .apple-student-card:focus-visible {
          outline: 3px solid #0d9488 !important;
          outline-offset: 4px;
        }
      `}</style>

      {/* Apple Sonoma-Style Soft Aurora Mesh Orbs */}
      <div style={styles.auroraMint} />
      <div style={styles.auroraPeach} />
      <div style={styles.auroraSky} />

      {/* Top Navigation Bar */}
      <header style={styles.topBar}>
        <div style={styles.brandBadge}>PPDK CommuniCare</div>
        <Link to="/teacher/login" className="apple-nav-link" style={styles.teacherLink}>
          <span>Teacher Portal</span>
          <span className="nav-arrow">→</span>
        </Link>
      </header>

      {/* Main Content */}
      <main style={styles.mainStage}>
        <div style={styles.heroHeader}>
          <h1 style={styles.heroTitle}>Who is learning today?</h1>
          <p style={styles.heroSubtitle}>Tap a profile to begin.</p>

          {isOffline && (
            <div style={styles.offlinePill} role="status">
              <span style={styles.offlineDot} />
              <span>
                Offline Mode{lastSynced ? ` • Synced ${lastSynced}` : ''}
              </span>
            </div>
          )}
        </div>

        {loading ? (
          <div style={styles.stateText}>Loading profiles…</div>
        ) : students.length === 0 ? (
          <div style={styles.emptyStateCard}>
            <div style={styles.emptyTitle}>No Profiles Yet</div>
            <div style={styles.emptyDesc}>
              Sign in to the Teacher Portal to create a student profile.
            </div>
          </div>
        ) : (
          <div style={styles.cardsGrid}>
            {students.map((student, index) => {
              const theme = AVATAR_THEMES[(student.student_id || index) % AVATAR_THEMES.length];
              const hasPhoto = student.avatar_path && student.avatar_path.startsWith('http');

              return (
                <button
                  key={student.student_id}
                  type="button"
                  onClick={() => handleSelectStudent(student)}
                  aria-label={`Select ${student.name}, ${student.communication_level || 'Beginner'}`}
                  className="apple-student-card"
                  style={styles.studentCard}
                >
                  {/* Monogram or Photo Avatar */}
                  <div
                    style={{
                      ...styles.avatarCircle,
                      background: hasPhoto ? '#f5f5f7' : theme.bg,
                      boxShadow: hasPhoto ? 'none' : theme.shadow
                    }}
                  >
                    {hasPhoto ? (
                      <img
                        src={student.avatar_path}
                        alt={student.name}
                        style={styles.avatarImg}
                      />
                    ) : (
                      <span style={styles.avatarInitials}>
                        {getInitials(student.name)}
                      </span>
                    )}
                  </div>

                  {/* Clean Two-Line Typography */}
                  <div style={styles.studentName}>{student.name}</div>
                  <div style={styles.studentLevel}>
                    {student.communication_level || 'Beginner'}
                  </div>
                </button>
              );
            })}
          </div>
        )}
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
    overflow: 'hidden',
    background: 'linear-gradient(135deg, #f3f7f6 0%, #f8f5f0 50%, #eef4fa 100%)',
    color: '#1d1d1f',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Inter', 'Segoe UI', sans-serif",
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: '0 24px 64px 24px'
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
    pointerEvents: 'none'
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
    pointerEvents: 'none'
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
    pointerEvents: 'none'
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
    justifyContent: 'space-between'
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
    color: '#0f766e'
  },
  teacherLink: {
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
    textDecoration: 'none'
  },
  mainStage: {
    position: 'relative',
    zIndex: 10,
    flex: 1,
    width: '100%',
    maxWidth: '920px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    animation: 'appleFadeIn 0.55s cubic-bezier(0.22, 1, 0.36, 1)'
  },
  heroHeader: {
    textAlign: 'center',
    marginBottom: '48px'
  },
  heroTitle: {
    margin: '0 0 10px 0',
    fontSize: 'clamp(32px, 5vw, 46px)',
    fontWeight: '700',
    letterSpacing: '-0.025em',
    lineHeight: 1.1,
    color: '#1d1d1f'
  },
  heroSubtitle: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '400',
    letterSpacing: '-0.01em',
    color: '#52525b'
  },
  offlinePill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '18px',
    padding: '6px 14px',
    borderRadius: '999px',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    color: '#52525b',
    fontSize: '13px',
    fontWeight: '500'
  },
  offlineDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: '#f59e0b'
  },
  stateText: {
    fontSize: '16px',
    color: '#52525b',
    padding: '40px 0'
  },
  emptyStateCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderRadius: '28px',
    padding: '44px 48px',
    textAlign: 'center',
    border: '1px solid rgba(255, 255, 255, 0.9)',
    boxShadow: '0 16px 36px -10px rgba(15, 23, 42, 0.08)'
  },
  emptyTitle: {
    fontSize: '19px',
    fontWeight: '600',
    color: '#1d1d1f',
    marginBottom: '6px'
  },
  emptyDesc: {
    fontSize: '15px',
    color: '#6e6e73'
  },
  cardsGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '28px',
    width: '100%'
  },
  studentCard: {
    width: '236px',
    padding: '40px 24px 36px 24px',
    borderRadius: '28px',
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.92)',
    boxShadow: '0 18px 40px -12px rgba(15, 23, 42, 0.08), 0 4px 12px -2px rgba(15, 23, 42, 0.03)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    cursor: 'pointer',
    outline: 'none'
  },
  avatarCircle: {
    width: '96px',
    height: '96px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '22px',
    overflow: 'hidden'
  },
  avatarInitials: {
    fontSize: '34px',
    fontWeight: '600',
    color: '#ffffff',
    letterSpacing: '-0.02em',
    userSelect: 'none'
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  studentName: {
    fontSize: '22px',
    fontWeight: '600',
    letterSpacing: '-0.015em',
    color: '#1d1d1f',
    marginBottom: '6px'
  },
  studentLevel: {
    fontSize: '14.5px',
    fontWeight: '500',
    color: '#6e6e73',
    letterSpacing: '-0.005em'
  }
};