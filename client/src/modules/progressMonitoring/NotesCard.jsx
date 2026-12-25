import { useState } from 'react';
import useProgressData from './useProgressData';
import { deleteNote, saveNote } from './progressApi';
import { formatDate, formatTime } from './format';

const MAX_LENGTH = 1000;

export default function NotesCard({ studentId, days }) {
  const [version, setVersion] = useState(0); // changes when the list must be loaded again
  const { data, error } = useProgressData(`/students/${studentId}/notes?days=${days}`, version);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const run = async (action, success) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setMessage(success);
      setVersion((value) => value + 1);
      return true;
    } catch (err) {
      const reason = err.response?.status === 400 && err.response.data?.message;
      setMessage(reason || 'Not saved. Check the connection and try again.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (await run(() => saveNote(studentId, text), 'Note saved.')) {
      setText('');
      setOpen(false);
    }
  };

  const handleDelete = (note) => {
    if (window.confirm('Delete this note?')) {
      run(() => deleteNote(studentId, note.note_id), 'Note deleted.');
    }
  };

  return (
    <section className="pm-card">
      <div className="pm-card-head">
        <h2>Teacher&apos;s notes</h2>
        <div className="pm-actions">
          <span className="pm-muted" role="status">{message}</span>
          {!open && <button className="pm-btn" onClick={() => setOpen(true)}>Add note</button>}
        </div>
      </div>

      {open && (
        <form className="pm-note-form" onSubmit={handleSave}>
          <textarea
            aria-label="New note"
            rows={3}
            maxLength={MAX_LENGTH}
            autoFocus
            required
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Example: Asked for help by using the board. Practise feelings next week."
          />
          <div className="pm-actions">
            <button className="pm-btn pm-btn-primary" disabled={busy || !text.trim()}>
              {busy ? 'Saving…' : 'Save note'}
            </button>
            <button type="button" className="pm-btn" onClick={() => { setOpen(false); setText(''); setMessage(''); }}>
              Cancel
            </button>
            <span className="pm-muted">{text.length}/{MAX_LENGTH}</span>
          </div>
        </form>
      )}

      {!data && <p className="pm-muted">{error ? 'Notes could not be loaded.' : 'Loading…'}</p>}
      {data?.notes.length === 0 && <p className="pm-muted">No notes in this period.</p>}
      <ul className="pm-notes">
        {data?.notes.map((note) => (
          <li key={note.note_id}>
            <div>
              <small>{formatDate(note.time)}, {formatTime(note.time)} • {note.author}</small>
              <p>{note.note}</p>
            </div>
            {note.mine && (
              <button
                className="pm-btn"
                disabled={busy}
                aria-label={`Delete note from ${formatDate(note.time)}`}
                onClick={() => handleDelete(note)}
              >
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
