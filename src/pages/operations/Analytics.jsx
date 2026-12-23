import React, { useCallback, useEffect, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { supabase } from '../../api/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, ErrorNote, SampleDataNote } from '../../components/common/PageStates';

const SAMPLE = {
  stats: { accounts: 240, completedProfiles: 186, withDocuments: 121, withApplications: 74, applications: 112, feedbackPositive: 31, feedbackTotal: 38 },
  feedback: [
    { id: 's1', context_title: 'PM-KISAN', sentiment: 'positive', comment: 'The reasons were easy to follow.' },
    { id: 's2', context_title: 'Post-Matric Scholarship', sentiment: 'negative', comment: 'I was not sure which certificate was needed.' }
  ]
};

const percent = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '—');

export default function OpsAnalytics() {
  const { isDemo } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    if (isDemo) return setData(SAMPLE);
    const [stats, feedback] = await Promise.all([
      supabase.rpc('platform_stats'),
      supabase.from('feedbacks').select('id, context_title, sentiment, reason, comment, created_at').order('created_at', { ascending: false }).limit(10)
    ]);
    const failure = stats.error || feedback.error;
    if (failure) return setError(`Analytics could not be loaded: ${failure.message}`);
    return setData({ stats: stats.data, feedback: feedback.data || [] });
  }, [isDemo]);

  useEffect(() => { load(); }, [load]);

  const s = data?.stats;
  const funnel = s && [
    { label: 'Created an account', count: s.accounts },
    { label: 'Completed the core profile', count: s.completedProfiles },
    { label: 'Added a document', count: s.withDocuments },
    { label: 'Applied for a scheme', count: s.withApplications }
  ];

  return (
    <div>
      <header className="ops-page-header">
        <h1 className="ops-page-title">Usage Analytics</h1>
        <p className="ops-page-subtitle">How far citizens get, from creating an account to applying.</p>
      </header>

      {isDemo && <SampleDataNote />}
      <ErrorNote message={error} onRetry={load} />
      {!data && !error && <p className="ops-page-subtitle">Loading analytics…</p>}

      {s && (
        <>
          <div className="stats-grid">
            {[
              ['Profile completion', percent(s.completedProfiles, s.accounts), 'of accounts'],
              ['Reached an application', percent(s.withApplications, s.accounts), 'of accounts'],
              ['Applications', s.applications.toLocaleString('en-IN'), 'submitted in total'],
              ['Helpful feedback', percent(s.feedbackPositive, s.feedbackTotal), `of ${s.feedbackTotal} responses`]
            ].map(([label, value, hint]) => (
              <div key={label} className="stat-card">
                <span className="stat-label">{label}</span>
                <span className="stat-value">{value}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>{hint}</span>
              </div>
            ))}
          </div>

          <section className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>From account to application</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              {funnel.map(step => (
                <div key={step.label}>
                  <div className="ops-row" style={{ fontSize: '0.9rem', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 600 }}>{step.label}</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{step.count.toLocaleString('en-IN')} ({percent(step.count, s.accounts)})</span>
                  </div>
                  <div style={{ height: '8px', background: 'var(--paper-dark)', borderRadius: '4px' }}>
                    <div style={{ height: '100%', borderRadius: '4px', width: s.accounts ? `${(step.count / s.accounts) * 100}%` : 0, background: 'var(--ink-navy)' }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <h3 style={{ marginBottom: '1rem' }}>Latest feedback</h3>
            {data.feedback.length === 0 && <EmptyState title="No feedback yet">Citizens can rate recommendations and answers.</EmptyState>}
            <div style={{ display: 'grid', gap: '10px' }}>
              {data.feedback.map(f => (
                <div key={f.id} style={{ display: 'flex', gap: '12px', padding: '10px 14px', background: 'var(--paper)', border: '1px solid var(--border)', borderRadius: '4px' }}>
                  {f.sentiment === 'positive'
                    ? <ThumbsUp size={16} color="var(--ledger-green)" aria-label="Helpful" style={{ flexShrink: 0, marginTop: '3px' }} />
                    : <ThumbsDown size={16} color="var(--seal-vermillion)" aria-label="Not helpful" style={{ flexShrink: 0, marginTop: '3px' }} />}
                  <div>
                    <strong style={{ fontSize: '0.88rem' }}>{f.context_title || 'General'}</strong>
                    <p style={{ margin: 0, fontSize: '0.85rem' }}>{f.comment || f.reason || 'No comment'}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
