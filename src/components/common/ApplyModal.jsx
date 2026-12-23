import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import Modal from './Modal';
import { useAuth } from '../../context/AuthContext';

/** `scheme` is { id, name, officialUrl, documents } where documents come from the evaluation. */
export default function ApplyModal({ scheme, onClose }) {
  const { applyForScheme } = useAuth();
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [application, setApplication] = useState(null);
  const missing = (scheme.documents || []).filter(d => !d.available);

  const submit = async e => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError('');
    try {
      setApplication(await applyForScheme(scheme.id, scheme.name, notes.trim()));
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const portal = scheme.officialUrl && (
    <a href={scheme.officialUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
      <ExternalLink size={13} /> Official website
    </a>
  );

  if (application) {
    return (
      <Modal title="Application recorded" onClose={onClose} maxWidth={500}>
        <p style={{ display: 'flex', gap: '8px', alignItems: 'center' }}><CheckCircle2 size={18} color="var(--ledger-green)" /> {scheme.name}</p>
        <div style={{ background: 'var(--paper)', border: '1px solid var(--border)', padding: '12px', borderRadius: '4px', margin: '1rem 0', textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>Saarthi reference number</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 700, color: 'var(--ink-navy)' }}>{application.refNumber}</div>
        </div>
        <p style={{ fontSize: '0.85rem' }}>This number tracks your application inside Saarthi. The department also needs your application on its own website or at a service centre.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '1.25rem' }}>
          <Link to="/citizen/applications" className="btn btn-primary btn-sm" onClick={onClose}>Track application</Link>
          {portal}
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={`Apply for ${scheme.name}`} onClose={onClose} maxWidth={500}>
      <form onSubmit={submit}>
        <p style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>Saarthi saves this application and gives you a reference number to track it.</p>
        {missing.length > 0 && (
          <div className="sample-note" style={{ marginBottom: '1rem' }}>
            <span>Still missing from your vault: {missing.map(d => d.name).join(', ')}. You can apply now and add them later.</span>
          </div>
        )}
        <div className="form-group">
          <label className="form-label" htmlFor="apply-notes">Notes (optional)</label>
          <textarea id="apply-notes" className="form-input" rows={3} maxLength={1000} value={notes} onChange={e => setNotes(e.target.value)} />
        </div>
        {error && <div className="error-note" role="alert">{error}</div>}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '8px' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={sending}>{sending ? 'Saving…' : 'Submit application'}</button>
        </div>
      </form>
    </Modal>
  );
}
