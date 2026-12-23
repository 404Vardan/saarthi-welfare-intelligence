import React, { useCallback, useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { AuditAPI } from '../../api/auditApi';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, ErrorNote } from '../../components/common/PageStates';

export const formatAuditDetails = details => Object.entries(details || {})
  .filter(([, v]) => v !== null && v !== '' && v !== undefined)
  .map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').toLowerCase()}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : v}`)
  .join(' · ');

export default function OpsAuditLogs() {
  const { isDemo } = useAuth();
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('ALL');

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents(await AuditAPI.fetch());
    } catch (err) {
      setEvents([]);
      setError(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const actions = [...new Set((events || []).map(e => e.action))].sort();
  const q = search.toLowerCase().trim();
  const visible = (events || []).filter(e =>
    (action === 'ALL' || e.action === action) &&
    (!q || `${e.action} ${e.actor} ${e.entityType} ${e.entityId} ${JSON.stringify(e.details)}`.toLowerCase().includes(q)));

  return (
    <div>
      <header className="ops-page-header">
        <h1 className="ops-page-title">Audit Log</h1>
        <p className="ops-page-subtitle">
          {isDemo
            ? 'Actions you take in this demo are recorded in this browser: publishing, reviews and role changes.'
            : 'Privileged actions recorded by the database. Entries cannot be edited or deleted.'}
        </p>
      </header>

      <ErrorNote message={error} onRetry={load} />

      <div className="ops-filters">
        <input type="search" className="form-input" aria-label="Search events" placeholder="Search by actor, action or record" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select" aria-label="Event type" value={action} onChange={e => setAction(e.target.value)}>
          <option value="ALL">All events</option>
          {actions.map(a => <option key={a} value={a}>{a.replace(/_/g, ' ').toLowerCase()}</option>)}
        </select>
      </div>

      {events === null && <p className="ops-page-subtitle">Loading events…</p>}
      {events !== null && !error && visible.length === 0 && (
        <EmptyState title={events.length === 0 ? 'No events recorded yet' : 'No events match'}>
          {events.length === 0 ? 'Publish a scheme or review a proposal and it will be listed here.' : 'Clear the search or choose another event type.'}
        </EmptyState>
      )}

      <div style={{ display: 'grid', gap: '12px' }}>
        {visible.map(e => (
          <div key={e.id} className="card" style={{ padding: '1rem 1.25rem' }}>
            <div className="ops-row">
              <span className="badge badge-pending" style={{ fontFamily: 'var(--font-mono)' }}>{e.action.replace(/_/g, ' ')}</span>
              <time dateTime={e.createdAt} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--slate)' }}>
                <Clock size={13} /> {new Date(e.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </time>
            </div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', margin: '8px 0 2px', overflowWrap: 'anywhere' }}>{e.entityType}: {e.entityId}</div>
            <p style={{ fontSize: '0.85rem', margin: 0, overflowWrap: 'anywhere' }}>{formatAuditDetails(e.details)}</p>
            <p style={{ fontSize: '0.75rem', margin: '4px 0 0', overflowWrap: 'anywhere' }}>By {e.actor || 'unknown'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
