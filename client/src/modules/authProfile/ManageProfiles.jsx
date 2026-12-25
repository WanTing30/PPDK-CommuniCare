import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function ManageProfiles() {
  const [students, setStudents] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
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

  let teacherName = localStorage.getItem('teacherName') || 'Teacher';
  try {
    const info = JSON.parse(localStorage.getItem('teacherInfo') || 'null');
    if (info?.name) teacherName = info.name;
  } catch (e) {
    // ignore parse error
  }

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const handleAuthError = (err) => {
    const status = err.response?.status;
    if (status === 401 || status === 403) {
      alert('Your session has expired. Please log in again.');
      localStorage.removeItem('teacherToken');
      localStorage.removeItem('teacherName');
      localStorage.removeItem('teacherInfo');
      localStorage.removeItem('progressMonitoringCache');
      navigate('/teacher/login');
      return true;
    }
    return false;
  };

  const fetchStudents = () => {
    axios
      .get('/api/auth-profile/students')
      .then((res) => {
        setStudents(res.data);
        localStorage.setItem('cachedStudents', JSON.stringify(res.data));
        localStorage.setItem(
          'cachedStudentsTime',
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
      })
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
    const cleanName = form.name.trim();
    if (!cleanName) {
      alert('Student name cannot be empty.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        name: cleanName,
        preferred_language: 'English'
      };
      if (editingId) {
        await axios.put(
          `/api/auth-profile/students/${editingId}`,
          payload,
          authHeaders
        );
        try {
          const active = JSON.parse(localStorage.getItem('activeStudent') || 'null');
          if (active && Number(active.student_id) === Number(editingId)) {
            const updatedActive = {
              ...active,
              name: payload.name,
              age: Number(payload.age),
              communication_level: payload.communication_level,
              audio_enabled: payload.audio_enabled ? 1 : 0,
              symbol_size: payload.symbol_size,
              preferred_language: 'English'
            };
            localStorage.setItem('activeStudent', JSON.stringify(updatedActive));
            localStorage.setItem('selectedStudent', JSON.stringify(updatedActive));
          }
        } catch {
          // ignore storage parse error
        }
      } else {
        await axios.post(
          '/api/auth-profile/students',
          payload,
          authHeaders
        );
      }
      resetForm();
      fetchStudents();
    } catch (err) {
      if (!handleAuthError(err)) {
        alert(err.response?.data?.message || 'Action failed');
      }
    } finally {
      setSubmitting(false);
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
      preferred_language: 'English'
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this student profile?')) return;
    try {
      await axios.delete(
        `/api/auth-profile/students/${id}`,
        authHeaders
      );
      try {
        const active = JSON.parse(localStorage.getItem('activeStudent') || 'null');
        if (active && Number(active.student_id) === Number(id)) {
          localStorage.removeItem('activeStudent');
          localStorage.removeItem('selectedStudent');
        }
      } catch {
        // ignore storage parse error
      }
      if (editingId === id) resetForm();
      fetchStudents();
    } catch (err) {
      if (!handleAuthError(err)) {
        alert(err.response?.data?.message || 'Failed to delete student profile');
      }
    }
  };

    const handleLogout = () => {
    localStorage.removeItem('teacherToken');
    localStorage.removeItem('teacherName');
    localStorage.removeItem('teacherInfo');
    localStorage.removeItem('progressMonitoringCache');
    navigate('/teacher/login');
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
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .dash-input:focus {
          border-color: #0f766e !important;
          background-color: #ffffff !important;
          box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.12);
        }
        .dash-btn {
          transition: all 0.2s ease;
        }
        .dash-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.04);
        }
        .student-row {
          transition: background-color 0.18s ease;
        }
        .student-row:hover {
          background-color: #f8fafc;
        }
      `}</style>

      {/* Subtle Warm Beige Glow Orbs */}
      <div style={styles.orbTopLeft} />
      <div style={styles.orbBottomRight} />

      <div style={styles.container}>
        {/* Top Header Card */}
        <div style={styles.headerCard}>
          <div>
            <span style={styles.badge}>PPDK CommuniCare • Teacher Portal</span>
            <h2 style={styles.pageTitle}>Student Profiles & Preferences</h2>
            <p style={styles.welcomeText}>Welcome, {teacherName}!</p>
          </div>

          <div style={styles.headerActions}>
            <button
              type="button"
              onClick={() => navigate('/teacher/progress')}
              className="dash-btn"
              style={styles.progressBtn}
            >
              <span>Progress Monitoring</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/teacher/library')}
              className="dash-btn"
              style={styles.progressBtn}
            >
              <span>Picture &amp; Audio Library</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="dash-btn"
              style={styles.childViewBtn}
            >
              <span>Child View</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="dash-btn"
              style={styles.logoutBtn}
            >
              Logout
            </button>
          </div>
        </div>

        {/* Add / Edit Student Card */}
        <div style={styles.sectionCard}>
          <div style={styles.sectionHeader}>
            <h3 style={styles.sectionTitle}>
              {editingId ? 'Edit Student Profile' : 'Add New Student Profile'}
            </h3>
            <span style={styles.sectionHint}>
              Configure communication level, symbol size, and voice preferences
            </span>
          </div>

          <form onSubmit={handleSubmit} style={styles.formGrid}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Student Name</label>
              <input
                placeholder="e.g. Aiman"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className="dash-input"
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroupSmall}>
              <label style={styles.label}>Age</label>
              <input
                type="number"
                min="1"
                max="30"
                placeholder="Age"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                required
                className="dash-input"
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Communication Level</label>
              <select
                value={form.communication_level}
                onChange={(e) =>
                  setForm({ ...form, communication_level: e.target.value })
                }
                className="dash-input"
                style={styles.select}
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Symbol Size</label>
              <select
                value={form.symbol_size}
                onChange={(e) => setForm({ ...form, symbol_size: e.target.value })}
                className="dash-input"
                style={styles.select}
              >
                <option>Small</option>
                <option>Medium</option>
                <option>Large</option>
              </select>
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Language</label>
              <input
                type="text"
                value="English"
                readOnly
                disabled
                style={{
                  ...styles.input,
                  backgroundColor: '#f1f5f9',
                  color: '#64748b',
                  cursor: 'not-allowed'
                }}
              />
            </div>

            <div style={styles.bottomActionRow}>
              <label style={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={form.audio_enabled}
                  onChange={(e) =>
                    setForm({ ...form, audio_enabled: e.target.checked })
                  }
                  style={styles.checkbox}
                />
                <span>Audio Voice Prompt Enabled</span>
              </label>

              <div style={styles.formButtons}>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="dash-btn"
                    style={styles.cancelBtn}
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="dash-btn"
                  style={{
                    ...(editingId ? styles.updateBtn : styles.addBtn),
                    opacity: submitting ? 0.7 : 1
                  }}
                >
                  {submitting
                    ? 'Saving...'
                    : editingId
                    ? 'Save Changes'
                    : '+ Add Student'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Student List Card */}
        <div style={styles.tableCard}>
          <div style={styles.tableHeaderBar}>
            <h3 style={styles.sectionTitle}>Enrolled Students ({students.length})</h3>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.theadRow}>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Age</th>
                  <th style={styles.th}>Level</th>
                  <th style={styles.th}>Symbol Size</th>
                  <th style={styles.th}>Language</th>
                  <th style={styles.th}>Audio</th>
                  <th style={{ ...styles.th, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={styles.emptyRow}>
                      No students added yet. Use the form above to create a profile.
                    </td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr
                      key={s.student_id}
                      className="student-row"
                      style={{
                        ...styles.tr,
                        backgroundColor:
                          editingId === s.student_id ? '#f0fdfa' : undefined
                      }}
                    >
                      <td style={styles.tdName}>{s.name}</td>
                      <td style={styles.td}>{s.age}</td>
                      <td style={styles.td}>
                        <span style={styles.levelBadge}>{s.communication_level}</span>
                      </td>
                      <td style={styles.td}>{s.symbol_size}</td>
                      <td style={styles.td}>English</td>
                      <td style={styles.td}>
                        <span
                          style={
                            s.audio_enabled ? styles.audioOnBadge : styles.audioOffBadge
                          }
                        >
                          {s.audio_enabled ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td style={styles.tdActions}>
                        <button
                          type="button"
                          onClick={() => handleEditClick(s)}
                          className="dash-btn"
                          style={styles.editBtn}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s.student_id)}
                          className="dash-btn"
                          style={styles.deleteBtn}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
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
    padding: '32px 24px 48px 24px',
    overflowX: 'hidden',
    background: 'linear-gradient(135deg, #fdfbf7 0%, #f7efe2 50%, #f1e6d6 100%)',
    fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif"
  },
  orbTopLeft: {
    position: 'fixed',
    top: '-80px',
    left: '-70px',
    width: '360px',
    height: '360px',
    borderRadius: '50%',
    background:
      'radial-gradient(circle, rgba(245, 215, 175, 0.45) 0%, rgba(245, 215, 175, 0) 70%)',
    animation: 'floatGentle 10s ease-in-out infinite',
    pointerEvents: 'none'
  },
  orbBottomRight: {
    position: 'fixed',
    bottom: '-90px',
    right: '-80px',
    width: '400px',
    height: '400px',
    borderRadius: '50%',
    background:
      'radial-gradient(circle, rgba(232, 198, 160, 0.38) 0%, rgba(232, 198, 160, 0) 70%)',
    animation: 'floatGentle 12s ease-in-out infinite reverse',
    pointerEvents: 'none'
  },
  container: {
    position: 'relative',
    zIndex: 10,
    maxWidth: '960px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '22px',
    animation: 'fadeUp 0.4s ease-out'
  },
  headerCard: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '16px',
    padding: '24px 28px',
    borderRadius: '20px',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.95)',
    boxShadow: '0 12px 30px rgba(120, 95, 65, 0.08)'
  },
  badge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '999px',
    backgroundColor: '#f0fdfa',
    color: '#0f766e',
    border: '1px solid #99f6e4',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.4px',
    textTransform: 'uppercase',
    marginBottom: '8px'
  },
  pageTitle: {
    margin: 0,
    fontSize: '24px',
    fontWeight: '800',
    color: '#1e293b'
  },
  welcomeText: {
    margin: '4px 0 0 0',
    fontSize: '14px',
    color: '#64748b',
    fontWeight: '500'
  },
  headerActions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '10px'
  },
  progressBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 16px',
    borderRadius: '10px',
    border: '1.5px solid #99f6e4',
    backgroundColor: '#f0fdfa',
    color: '#0f766e',
    fontSize: '13.5px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  childViewBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 16px',
    borderRadius: '10px',
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#faf8f5',
    color: '#334155',
    fontSize: '13.5px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  logoutBtn: {
    padding: '10px 18px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#ef4444',
    color: '#ffffff',
    fontSize: '13.5px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.22)'
  },
  sectionCard: {
    padding: '24px 28px',
    borderRadius: '20px',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.95)',
    boxShadow: '0 12px 30px rgba(120, 95, 65, 0.08)'
  },
  sectionHeader: {
    marginBottom: '16px'
  },
  sectionTitle: {
    margin: 0,
    fontSize: '16.5px',
    fontWeight: '700',
    color: '#0f172a'
  },
  sectionHint: {
    fontSize: '13px',
    color: '#64748b'
  },
  formGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '14px',
    alignItems: 'flex-end'
  },
  fieldGroup: {
    flex: '1 1 160px',
    display: 'flex',
    flexDirection: 'column',
    gap: '5px'
  },
  fieldGroupSmall: {
    flex: '0 1 90px',
    display: 'flex',
    flexDirection: 'column',
    gap: '5px'
  },
  label: {
    fontSize: '12.5px',
    fontWeight: '600',
    color: '#475569'
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#faf8f5',
    fontSize: '14px',
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box'
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#faf8f5',
    fontSize: '14px',
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    cursor: 'pointer'
  },
  bottomActionRow: {
    width: '100%',
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    marginTop: '6px',
    paddingTop: '14px',
    borderTop: '1px solid #f1f5f9'
  },
  checkboxLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13.5px',
    fontWeight: '600',
    color: '#334155',
    cursor: 'pointer'
  },
  checkbox: {
    width: '16px',
    height: '16px',
    accentColor: '#0f766e',
    cursor: 'pointer'
  },
  formButtons: {
    display: 'flex',
    gap: '10px'
  },
  addBtn: {
    padding: '10px 20px',
    borderRadius: '10px',
    border: 'none',
    background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(15, 118, 110, 0.22)'
  },
  updateBtn: {
    padding: '10px 20px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(2, 132, 199, 0.22)'
  },
  cancelBtn: {
    padding: '10px 16px',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#475569',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  tableCard: {
    borderRadius: '20px',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.95)',
    boxShadow: '0 12px 30px rgba(120, 95, 65, 0.08)',
    overflow: 'hidden'
  },
  tableHeaderBar: {
    padding: '18px 28px',
    borderBottom: '1px solid #f1f5f9'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left'
  },
  theadRow: {
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0'
  },
  th: {
    padding: '13px 20px',
    fontSize: '12.5px',
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.4px'
  },
  tr: {
    borderBottom: '1px solid #f1f5f9'
  },
  tdName: {
    padding: '14px 20px',
    fontSize: '14.5px',
    fontWeight: '700',
    color: '#0f172a'
  },
  td: {
    padding: '14px 20px',
    fontSize: '14px',
    color: '#334155'
  },
  levelBadge: {
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: '999px',
    backgroundColor: '#f0fdfa',
    color: '#0f766e',
    border: '1px solid #99f6e4',
    fontSize: '12px',
    fontWeight: '600'
  },
  audioOnBadge: {
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: '999px',
    backgroundColor: '#ecfdf5',
    color: '#059669',
    fontSize: '12px',
    fontWeight: '600'
  },
  audioOffBadge: {
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: '999px',
    backgroundColor: '#f1f5f9',
    color: '#64748b',
    fontSize: '12px',
    fontWeight: '600'
  },
  tdActions: {
    padding: '14px 20px',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '8px'
  },
  editBtn: {
    padding: '6px 13px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#f59e0b',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  deleteBtn: {
    padding: '6px 13px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#ef4444',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  emptyRow: {
    padding: '28px',
    textAlign: 'center',
    color: '#64748b',
    fontSize: '14px'
  }
};