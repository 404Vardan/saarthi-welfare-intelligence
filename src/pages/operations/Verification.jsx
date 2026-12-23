import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { SchemeRegistryAPI } from '../../api/registryApi';
import { useAuth } from '../../context/AuthContext';
import { useSchemes } from '../../context/SchemeContext';
import { useToast } from '../../components/common/ToastNotification';
import { EmptyState, ErrorNote, SampleDataNote } from '../../components/common/PageStates';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' }
];

const format = value => (typeof value === 'string' ? value : JSON.stringify(value ?? null, null, 2));

export default function OpsVerification() {
  const { user, isDemo } = useAuth();
  const { refreshSchemes } = useSchemes();
  const { showToast } = useToast();
  const [queue, setQueue] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('PENDING');
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      setQueue(await SchemeRegistryAPI.fetchVerificationQueue());
    } catch (err) {
      setQueue([]);
      setError(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const review = async (item, status, reviewNotes) => {
    setBusyId(item.id);
    try {
      const { published } = await SchemeRegistryAPI.review(item, status, reviewNotes, user?.full_name || user?.email);
      if (published) await refreshSchemes();
      showToast(
        status === 'REJECTED' ? 'Proposal rejected.'
          : published ? `Approved. ${published.scheme_code} is now on rule ${published.rule_version}.`
            : 'Approved. It holds no publishable rule change, so the scheme itself is unchanged.',
        'success'
      );
      setRejecting(null);
      setNotes('');
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const count = status => (queue || []).filter(i => !status || i.status === status).length;
  const visible = (queue || []).filter(i => !filter || i.status === filter);

  return (
    <div>
      <header className="ops-page-header">
        <h1 className="ops-page-title">Verification Queue</h1>
        <p className="ops-page-subtitle">Compare each proposed change with the rules in force. Approving publishes it to citizens.</p>
      </header>

      {isDemo && <SampleDataNote>These proposals are illustrative, not real notifications. Approving one changes the rules in this browser only.</SampleDataNote>}
      <ErrorNote message={error} onRetry={load} />

      <div className="ops-tabs">
        {FILTERS.map(f => (
          <button key={f.value} type="button" className={`ops-tab ${filter === f.value ? 'active' : ''}`} aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
            {f.label} ({count(f.value)})
          </button>
        ))}
      </div>

      {queue === null && <p className="ops-page-subtitle">Loading proposals…</p>}
      {queue !== null && !error && visible.length === 0 && (
        <EmptyState title={filter === 'PENDING' ? 'Nothing left to review' : 'No proposals here'}>
          {filter === 'PENDING' ? 'New proposals will appear here.' : 'Choose another tab to see other proposals.'}
        </EmptyState>
      )}

      <div style={{ display: 'grid', gap: '20px' }}>
        {visible.map(item => (
          <article key={item.id} className="ops-card" style={{ marginBottom: 0 }}>
            <div className="ops-row">
              <div>
                <h3 style={{ border: 0, margin: 0, padding: 0 }}>{item.title}</h3>
                <p className="ops-page-subtitle" style={{ marginTop: '4px' }}>
                  {item.scheme ? `${item.scheme.scheme_code} · ${item.scheme.official_name}` : `${item.schemeLabel || 'Unknown scheme'} (not in the catalogue)`}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <span className={`ops-badge ops-priority-${String(item.priority).toLowerCase()}`}>{item.priority}</span>
                <span className={`ops-badge ops-badge-${String(item.status).toLowerCase()}`}>{item.status}</span>
              </div>
            </div>

            <p className="ops-page-subtitle" style={{ margin: '12px 0' }}>
              Source: {item.source || 'not recorded'}
              {/^https?:\/\//.test(item.url || '') && <> · <a href={item.url} target="_blank" rel="noreferrer" style={{ color: '#60a5fa' }}>Open source</a></>}
            </p>

            {Object.entries(item.changes).map(([field, value]) => (
              <div key={field} className="ops-diff-grid">
                <div>
                  <div className="ops-field-label">Now: {field.replace(/_/g, ' ')}</div>
                  <pre className="ops-json">{item.scheme ? format(item.scheme[field]) : 'Not available'}</pre>
                </div>
                <div>
                  <div className="ops-field-label" style={{ color: '#4ade80' }}>Proposed</div>
                  <pre className="ops-json proposed">{format(value)}</pre>
                </div>
              </div>
            ))}

            {item.reviewNotes && <p className="ops-page-subtitle">Review notes: {item.reviewNotes}</p>}

            {['PENDING', 'IN_REVIEW'].includes(item.status) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '16px' }}>
                <button type="button" disabled={busyId === item.id} onClick={() => review(item, 'APPROVED', 'Approved')} className="ops-btn ops-btn-success ops-btn-icon">
                  <CheckCircle2 size={14} /> {item.publishable ? 'Approve and publish' : 'Approve'}
                </button>
                <button type="button" disabled={busyId === item.id} onClick={() => setRejecting(item)} className="ops-btn ops-btn-danger ops-btn-icon">
                  <XCircle size={14} /> Reject
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      {rejecting && (
        <div className="ops-modal" role="dialog" aria-modal="true" aria-labelledby="reject-title" onKeyDown={e => e.key === 'Escape' && setRejecting(null)}>
          <form className="ops-card" onSubmit={e => { e.preventDefault(); review(rejecting, 'REJECTED', notes.trim()); }}>
            <h3 id="reject-title">Reject this proposal?</h3>
            <div className="ops-form-group">
              <label htmlFor="reject-notes">Reason</label>
              <textarea id="reject-notes" className="ops-textarea" autoFocus required rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setRejecting(null)} className="ops-btn ops-btn-ghost">Cancel</button>
              <button type="submit" disabled={busyId === rejecting.id || !notes.trim()} className="ops-btn ops-btn-danger">Reject proposal</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
