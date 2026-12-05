import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

export default function ProfileSelect() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [lastSynced, setLastSynced] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/auth-profile/students');
        setStudents(res.data);
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        localStorage.setItem('cachedStudents', JSON.stringify(res.data));
        localStorage.setItem('cachedStudentsTime', nowStr);
        setLastSynced(nowStr);
        setIsOffline(false);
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
  }, []);

  const handleSelectStudent = (student) => {
    localStorage.setItem('activeStudent', JSON.stringify(student));
    localStorage.setItem('selectedStudent', JSON.stringify(student));

    if (student.audio_enabled !== 0 && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const lang = student.preferred_language || 'English';
      
      const malayVoice = voices.find(
        (v) =>
          v.lang.toLowerCase().includes('ms') ||
          v.lang.toLowerCase().includes('id')
      );

      if (lang === 'Malay') {
        const utterance = new SpeechSynthesisUtterance(
          `Hai ${student.name}, selamat belajar`
        );
        utterance.lang = 'ms-MY';
        if (malayVoice) utterance.voice = malayVoice;
        utterance.rate = 0.92;
        window.speechSynthesis.speak(utterance);
      } else if (lang === 'Bilingual') {
        const enUtterance = new SpeechSynthesisUtterance(`Hello ${student.name}`);
        enUtterance.lang = 'en-US';
        enUtterance.rate = 0.95;

        const msUtterance = new SpeechSynthesisUtterance(
          `Selamat datang ${student.name}`
        );
        msUtterance.lang = 'ms-MY';
        if (malayVoice) msUtterance.voice = malayVoice;
        msUtterance.rate = 0.92;

        window.speechSynthesis.speak(enUtterance);
        window.speechSynthesis.speak(msUtterance);
      } else {
        const utterance = new SpeechSynthesisUtterance(`Hello ${student.name}`);
        utterance.lang = 'en-US';
        utterance.rate = 0.95;
        window.speechSynthesis.speak(utterance);
      }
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
          overflow-y: auto;
        }
        @keyframes floatGentle {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(18px, -20px) scale(1.04); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .teacher-portal-pill {
          transition: all 0.22s ease;
        }
        .teacher-portal-pill:hover {
          transform: translateY(-2px);
          background-color: #ffffff !important;
          box-shadow: 0 10px 22px rgba(15, 118, 110, 0.16) !important;
          border-color: #0f766e !important;
          color: #0f766e !important;
        }
        .student-card {
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .student-card:hover {
          transform: translateY(-6px) scale(1.02);
          background-color: #ffffff !important;
          border-color: #0d9488 !important;
          box-shadow: 0 20px 38px rgba(15, 118, 110, 0.14), 0 6px 14px rgba(120, 95, 65, 0.06) !important;
        }
        .student-card:focus-visible {
          outline: 3px solid #0f766e !important;
          outline-offset: 4px;
        }
        .student-card:active {
          transform: translateY(-2px) scale(0.99);
        }
      `}</style>

      {/* Subtle Warm Beige Glow Orbs */}
      <div style={styles.orbTopLeft} />
      <div style={styles.orbBottomRight} />

      {/* Top-Right Floating Teacher Portal Button */}
      <div style={styles.topRightOutside}>
        <Link to="/teacher/login" className="teacher-portal-pill" style={styles.teacherPill}>
          <span>Teacher Portal Login</span>
          <span>→</span>
        </Link>
      </div>

      {/* Main Content Container */}
      <div style={styles.contentContainer}>
        <div style={styles.headerBlock}>
          <span style={styles.badge}>PPDK CommuniCare</span>
          <h1 style={styles.mainTitle}>Who is learning today?</h1>
          <p style={styles.subTitle}>Tap your picture to start communicating</p>

          {isOffline && (
            <div style={styles.offlineBanner} role="status">
              <span>
                Offline Mode — Showing saved profiles
                {lastSynced ? ` (Last synced: ${lastSynced})` : ''}
              </span>
            </div>
          )}
        </div>

        {loading ? (
          <div style={styles.loadingText}>Loading student profiles...</div>
        ) : students.length === 0 ? (
          <div style={styles.emptyCard}>
            <div style={{ fontSize: '36px', marginBottom: '10px' }}>🌱</div>
            <div style={{ fontWeight: '700', color: '#1e293b', marginBottom: '4px' }}>
              No Student Profiles Yet
            </div>
            <div style={{ fontSize: '14px', color: '#64748b' }}>
              Ask a teacher to log in via the top-right portal and add student profiles.
            </div>
          </div>
        ) : (
          <div style={styles.cardsGrid}>
            {students.map((student) => (
              <button
                key={student.student_id}
                type="button"
                onClick={() => handleSelectStudent(student)}
                aria-label={`Select ${student.name}, ${student.communication_level || 'Beginner'} level, ${student.preferred_language || 'English'}`}
                className="student-card"
                style={styles.studentCard}
              >
                <div style={styles.avatarRing}>
                  <span style={styles.avatarEmoji}>
                    {student.avatar_path && student.avatar_path.startsWith('http') ? (
                      <img
                        src={student.avatar_path}
                        alt={student.name}
                        style={styles.avatarImg}
                      />
                    ) : (
                      '🧒'
                    )}
                  </span>
                </div>

                <div style={styles.studentName}>{student.name}</div>

                <span style={styles.levelBadge}>
                  {student.communication_level || 'Beginner'}
                </span>

                {student.preferred_language && (
                  <div style={styles.langHint}>
                    {student.preferred_language} • {student.symbol_size || 'Large'} icons
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: {
    position: 'relative',
    minHeight: '100vh',
    width: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '84px 24px 40px 24px',
    overflowX: 'hidden',
    background: 'linear-gradient(135deg, #fdfbf7 0%, #f7efe2 50%, #f1e6d6 100%)',
    fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
  },
  orbTopLeft: {
    position: 'fixed',
    top: '-80px',
    left: '-70px',
    width: '360px',
    height: '360px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(245, 215, 175, 0.45) 0%, rgba(245, 215, 175, 0) 70%)',
    animation: 'floatGentle 10s ease-in-out infinite',
    pointerEvents: 'none',
  },
  orbBottomRight: {
    position: 'fixed',
    bottom: '-90px',
    right: '-80px',
    width: '400px',
    height: '400px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(232, 198, 160, 0.38) 0%, rgba(232, 198, 160, 0) 70%)',
    animation: 'floatGentle 12s ease-in-out infinite reverse',
    pointerEvents: 'none',
  },
  topRightOutside: {
    position: 'fixed',
    top: '22px',
    right: '24px',
    zIndex: 20,
  },
  teacherPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 18px',
    borderRadius: '999px',
    backgroundColor: 'rgba(255, 253, 249, 0.9)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: '1.5px solid rgba(203, 213, 225, 0.9)',
    boxShadow: '0 4px 14px rgba(120, 95, 65, 0.08)',
    color: '#334155',
    fontSize: '13.5px',
    fontWeight: '600',
    textDecoration: 'none',
  },
  contentContainer: {
    position: 'relative',
    zIndex: 10,
    width: '100%',
    maxWidth: '880px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    animation: 'fadeUp 0.45s ease-out',
  },
  headerBlock: {
    textAlign: 'center',
    marginBottom: '36px',
  },
  badge: {
    display: 'inline-block',
    padding: '5px 14px',
    borderRadius: '999px',
    backgroundColor: '#f0fdfa',
    color: '#0f766e',
    border: '1px solid #99f6e4',
    fontSize: '11.5px',
    fontWeight: '700',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    marginBottom: '14px',
  },
  mainTitle: {
    fontSize: '34px',
    fontWeight: '800',
    color: '#1e293b',
    margin: '0 0 8px 0',
    letterSpacing: '-0.4px',
  },
  subTitle: {
    fontSize: '16px',
    color: '#64748b',
    margin: 0,
    fontWeight: '500',
  },
  offlineBanner: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '16px',
    padding: '8px 16px',
    borderRadius: '999px',
    backgroundColor: '#fef3c7',
    border: '1px solid #fcd34d',
    color: '#92400e',
    fontSize: '13px',
    fontWeight: '600',
  },
  loadingText: {
    fontSize: '15px',
    color: '#64748b',
    padding: '32px',
  },
  emptyCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: '20px',
    padding: '32px 36px',
    textAlign: 'center',
    border: '1px solid rgba(255, 255, 255, 0.95)',
    boxShadow: '0 14px 32px rgba(120, 95, 65, 0.08)',
  },
  cardsGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '26px',
    width: '100%',
  },
  studentCard: {
    width: '230px',
    padding: '30px 22px',
    borderRadius: '24px',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '2px solid rgba(255, 255, 255, 0.98)',
    boxShadow: '0 14px 32px rgba(120, 95, 65, 0.09), 0 4px 10px rgba(120, 95, 65, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    cursor: 'pointer',
    outline: 'none',
  },
  avatarRing: {
    width: '88px',
    height: '88px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #fef3c7 0%, #ccfbf1 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '18px',
    boxShadow: '0 8px 18px rgba(15, 118, 110, 0.12)',
  },
  avatarEmoji: {
    fontSize: '46px',
    lineHeight: 1,
  },
  avatarImg: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    objectFit: 'cover',
  },
  studentName: {
    fontSize: '21px',
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: '8px',
  },
  levelBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '999px',
    backgroundColor: '#f0fdfa',
    color: '#0f766e',
    border: '1px solid #99f6e4',
    fontSize: '12.5px',
    fontWeight: '600',
  },
  langHint: {
    marginTop: '10px',
    fontSize: '12px',
    color: '#64748b',
    fontWeight: '500',
  },
};