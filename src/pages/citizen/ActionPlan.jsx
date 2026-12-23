import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { applicationStatus, expiringDocuments, expiryText, isOpenApplication, missingDocuments, schemesToApplyFor } from '../../utils/citizenStatus';

function Stage({ number, title, color, done, rows }) {
  return (
    <section className="card" style={{ borderLeft: `4px solid ${color}` }}>
      <h2 className="section-title">{number}. {title}</h2>
      <div className="stack">
        {rows.map(r => (
          <div key={r.key} className="list-row">
            <div><strong>{r.title}</strong><div className="muted">{r.text}</div></div>
            <Link to={r.to} className="btn btn-secondary btn-sm">{r.link}</Link>
          </div>
        ))}
        {rows.length === 0 && <p style={{ display: 'flex', gap: '8px', alignItems: 'center' }}><CheckCircle2 size={18} color="var(--ledger-green)" /> {done}</p>}
      </div>
    </section>
  );
}

export default function CitizenActionPlan() {
  const { documents, applications, evaluations } = useAuth();
  const hasMatches = evaluations.some(e => e.status === 'eligible');
  const toApply = schemesToApplyFor(evaluations, applications);

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Action Plan</h1>
          <p className="page-description">What to prepare, apply for and follow up on, in order.</p>
        </div>
      </header>

      <div className="stack">
        <Stage
          number={1} title="Get your documents ready" color="var(--seal-vermillion)"
          done={hasMatches ? 'Your vault has a document for every proof your schemes ask for.' : 'Nothing to prepare until a scheme matches your profile.'}
          rows={[
            ...expiringDocuments(documents).map(d => ({ key: d.id, title: `Renew ${d.name}`, text: `It ${expiryText(d)}.`, to: '/citizen/documents', link: 'Replace' })),
            ...missingDocuments(evaluations).slice(0, 6).map(d => ({ key: d.name, title: `Add ${d.name}`, text: `Needed for ${d.schemes.slice(0, 2).join(', ')}${d.schemes.length > 2 ? ` and ${d.schemes.length - 2} more` : ''}.`, to: '/citizen/documents', link: 'Upload' }))
          ]}
        />
        <Stage
          number={2} title="Apply" color="var(--brass-gold)"
          done={hasMatches ? 'You have applied for or already receive every matching scheme.' : 'No scheme matches yet. Complete your Welfare Passport to check more.'}
          rows={toApply.slice(0, 5).map(e => ({ key: e.schemeId, title: e.schemeName, text: e.benefit, to: `/citizen/scheme/${e.schemeId}`, link: 'Open scheme' }))}
        />
        {toApply.length > 5 && <Link to="/citizen/recommendations" style={{ textDecoration: 'underline' }}>See all {toApply.length} schemes you can apply for</Link>}
        <Stage
          number={3} title="Follow up" color="var(--ledger-green)" done="No applications in progress."
          rows={applications.filter(isOpenApplication).map(a => ({ key: a.id, title: a.schemeName, text: `${applicationStatus(a.status).label}. Reference ${a.refNumber}`, to: '/citizen/applications', link: 'Track' }))}
        />
      </div>
    </div>
  );
}
