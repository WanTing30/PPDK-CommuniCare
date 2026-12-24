import { useNavigate } from 'react-router-dom';
import { logout } from './progressApi';
import { formatDate, formatTime } from './format';
import './ProgressMonitoring.css';

const PERIODS = [7, 30, 90];

export default function PageLayout({ title, subtitle, back, days, onDaysChange, actions, state, children }) {
  const navigate = useNavigate();

  return (
    <div className="pm-page">
      <div className="pm-container">
        <header className="pm-card pm-header">
          <div>
            <span className="pm-badge">PPDK CommuniCare • Teacher Portal</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className="pm-actions">
            <button className="pm-btn" onClick={() => navigate(back.to)}>← {back.label}</button>
            <button
              className="pm-btn pm-btn-danger"
              onClick={() => { logout(); navigate('/teacher/login'); }}
            >
              Logout
            </button>
          </div>
        </header>

        <div className="pm-toolbar">
          <div className="pm-periods" role="group" aria-label="Period">
            {PERIODS.map((period) => (
              <button
                key={period}
                className="pm-btn"
                aria-pressed={days === period}
                onClick={() => onDaysChange(period)}
              >
                Last {period} days
              </button>
            ))}
          </div>
          {actions}
        </div>

        {state.error === 'offline' && state.data && (
          <p className="pm-notice" role="status">
            <strong>Offline.</strong> Showing the copy saved on {formatDate(state.savedAt)},{' '}
            {formatTime(state.savedAt)}. It will update when the connection returns.
          </p>
        )}

        {state.data ? children : (
          <section className="pm-card pm-empty" role="status">
            {!state.error && 'Loading progress…'}
            {state.error === 'offline' &&
              'Cannot reach the server, and this page has no saved copy yet. Trying again automatically.'}
            {state.error === 'denied' && 'Access denied. This student is not in your class.'}
            {state.error === 'missing' && 'Student not found.'}
          </section>
        )}
      </div>
    </div>
  );
}