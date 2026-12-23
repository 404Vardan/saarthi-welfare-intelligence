import React, { useState } from 'react';
import { EmptyState, SampleDataNote } from '../../components/common/PageStates';

const SIGNALS = [
  { id: 'SIG-8812', risk: 'critical', type: 'Two housing claims from one household', district: 'Jodhpur, Rajasthan', date: '28 Aug 2026', description: 'Two applications for PMAY-Gramin arrived within 48 hours of each other.', evidence: 'Both applications give the same ration card number.' },
  { id: 'SIG-7703', risk: 'high', type: 'Declared income does not match', district: 'Varanasi, Uttar Pradesh', date: '27 Aug 2026', description: 'The applicant declared ₹1,20,000 a year for a scheme with an income limit.', evidence: 'An income certificate in the same file shows ₹4,80,000.' },
  { id: 'SIG-6519', risk: 'high', type: 'Pension paid after a recorded death', district: 'Gwalior, Madhya Pradesh', date: '24 Aug 2026', description: 'A pension credit was made in July 2026.', evidence: 'The civil register records the death on 12 May 2026.' }
];

export default function GovFraud() {
  const [filter, setFilter] = useState('all');
  const [decisions, setDecisions] = useState({});
  const decide = (id, decision) => setDecisions(prev => ({ ...prev, [id]: decision }));

  const matches = {
    all: s => decisions[s.id] !== 'dismissed',
    critical: s => s.risk === 'critical' && decisions[s.id] !== 'dismissed',
    high: s => s.risk === 'high' && decisions[s.id] !== 'dismissed',
    dismissed: s => decisions[s.id] === 'dismissed'
  };
  const shown = SIGNALS.filter(matches[filter]);

  return (
    <div>
      <h1 className="gov-page-title">Risk signals</h1>
      <p className="gov-page-subtitle">Claims that need a second look. A signal is a reason to check, not proof of fraud.</p>
      <SampleDataNote>Invented cases. Your decisions stay on this page and are not sent to anyone.</SampleDataNote>

      <div className="chip-row" role="group" aria-label="Filter signals">
        {[['all', 'Open'], ['critical', 'Critical'], ['high', 'High'], ['dismissed', 'Dismissed']].map(([key, label]) => (
          <button key={key} type="button" className={`ops-btn ops-btn-sm ${filter === key ? 'ops-btn-primary' : 'ops-btn-ghost'}`} aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {label} ({SIGNALS.filter(matches[key]).length})
          </button>
        ))}
      </div>

      {shown.length === 0 && <EmptyState title="No signals here">Choose another filter to see the rest.</EmptyState>}
      <div className="stack">
        {shown.map(s => (
          <article key={s.id} className="gov-card">
            <div className="gov-head" style={{ marginBottom: '10px' }}>
              <div>
                <h2 className="gov-card-title" style={{ marginBottom: '2px' }}>{s.type}</h2>
                <div className="gov-muted">{s.id}, {s.district}, {s.date}</div>
              </div>
              <span className={s.risk === 'critical' ? 'gov-bad' : 'gov-warn'}>{s.risk === 'critical' ? 'Critical' : 'High'} risk</span>
            </div>
            <p>{s.description}</p>
            <p style={{ margin: '6px 0 1rem' }}>{s.evidence}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {decisions[s.id] ? (
                <>
                  <span>{decisions[s.id] === 'dismissed' ? 'Dismissed' : 'Marked for a field check'}</span>
                  <button type="button" className="ops-btn ops-btn-ghost ops-btn-sm" onClick={() => decide(s.id, null)}>Undo</button>
                </>
              ) : (
                <>
                  <button type="button" className="ops-btn ops-btn-primary ops-btn-sm" onClick={() => decide(s.id, 'check')}>Mark for a field check</button>
                  <button type="button" className="ops-btn ops-btn-ghost ops-btn-sm" onClick={() => decide(s.id, 'dismissed')}>Dismiss</button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
