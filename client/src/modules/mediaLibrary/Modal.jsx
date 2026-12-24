import { useState } from 'react';

export default function Modal({ eyebrow, title, saveLabel, saveDisabled, onSave,onClose, children }) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');

        try {
            await onSave();
        } catch (err) {
            setError(err.message);
            setSaving(false);
        }
    };

    return (
        <div className="ml-modal-backdrop">
      <section className="ml-modal" role="dialog" aria-modal="true" aria-labelledby="ml-modal-title">
        <div className="ml-modal-header">
          <div>
            <span className="ml-eyebrow">{eyebrow}</span>
            <h2 id="ml-modal-title">{title}</h2>
          </div>
          <button type="button" className="ml-modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <form onSubmit={handleSubmit} className="ml-symbol-form">
          {children}
          {error && <p className="ml-error-message" role="alert">{error}</p>}
          <div className="ml-modal-actions">
            <button type="button" className="ml-btn ml-btn-light" onClick={onClose}>Cancel</button>
            <button type="submit" className="ml-btn ml-btn-primary" disabled={saving || saveDisabled}>
              {saving ? 'Saving...' : saveLabel}
            </button>
          </div>
        </form>
      </section>
    </div>
    );
}