import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { GovAnalyticsAPI } from '../../api/govAnalyticsApi';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, ErrorNote, SampleDataNote } from '../../components/common/PageStates';
import { applicationStatus, documentStatusInfo } from '../../utils/citizenStatus';

export default function GovAudit() {
  const { isDemo } = useAuth();
  const [params, setParams] = useSearchParams();
  const ref = params.get('ref') || '';
  const [query, setQuery] = useState(ref);
  const [state, setState] = useState({ status: 'idle' });

  const search = useCallback(async reference => {
    setState({ status: 'loading' });
    try {
      const result = await GovAnalyticsAPI.findApplication(reference);
      setState(result ? { status: 'found', ...result } : { status: 'missing' });
    } catch (err) {
      setState({ status: 'error', message: err.message });
    }
  }, []);

  useEffect(() => {
    setQuery(ref);
    if (ref) search(ref);
    else setState({ status: 'idle' });
  }, [ref, search]);

  const submit = e => {
    e.preventDefault();
    const next = query.trim();
    if (!next) return;
    if (next === ref) search(next);
    else setParams({ ref: next });
  };
  const { application, applicant, documents } = state;

  return (
    <div>
      <h1 className="gov-page-title">Application lookup</h1>
      <p className="gov-page-subtitle">Find an application by its reference number to see its progress and documents.</p>
      {isDemo && <SampleDataNote>Demo citizens only. Try SAARTHI-2026-004891.</SampleDataNote>}
      <form onSubmit={submit} className="ops-filters" role="search">
        <input className="ops-input" aria-label="Reference number" placeholder="SAARTHI-2026-…" value={query} onChange={e => setQuery(e.target.value)} />
        <button type="submit" className="ops-btn ops-btn-primary" disabled={state.status === 'loading'}><Search size={16} /> {state.status === 'loading' ? 'Searching…' : 'Search'}</button>
      </form>

      {state.status === 'error' && <ErrorNote message={state.message} onRetry={() => search(ref)} />}
      {state.status === 'missing' && <EmptyState title="No application found">Check the reference number and search again.</EmptyState>}
      {state.status === 'found' && (
        <article className="gov-card">
          <div className="gov-head">
            <div>
              <h2 className="gov-card-title" style={{ marginBottom: '2px' }}>{application.schemeName}</h2>
              <div className="gov-muted">{application.refNumber}, applied {application.appliedAt}{applicant && ` by ${applicant}`}</div>
            </div>
            <strong>{applicationStatus(application.status).label}</strong>
          </div>
          <div className="gov-grid-2" style={{ marginBottom: 0 }}>
            <section>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Progress</h3>
              {application.timeline.map(step => (
                <div key={step.label} className="gov-row"><span>{step.label}</span><span className="gov-muted">{step.date}</span></div>
              ))}
            </section>
            <section>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Documents in the locker</h3>
              {documents.length === 0 && <p>No documents uploaded.</p>}
              {documents.map(d => (
                <div key={d.id} className="gov-row"><span>{d.name}</span><span className="gov-muted">{documentStatusInfo(d.status).label}</span></div>
              ))}
            </section>
          </div>
        </article>
      )}
    </div>
  );
}
