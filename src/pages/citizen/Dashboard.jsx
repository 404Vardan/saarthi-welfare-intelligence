import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DocumentsAPI } from '../../api/documentsApi';
import { EmptyState } from '../../components/common/PageStates';
import { calculatePassportCompleteness } from '../../utils/welfarePassportUtils';
import { cashBenefit, formatINR, formatLabel } from '../../utils/profileUtils';
import { expiringDocuments, expiryText, isOpenApplication, missingDocuments, schemesToApplyFor } from '../../utils/citizenStatus';

export default function CitizenDashboard() {
  const { profile, evaluations, documents, applications, dataLoading } = useAuth();

  const eligible = evaluations.filter(e => e.status === 'eligible');
  const toApply = schemesToApplyFor(evaluations, applications);
  const missing = missingDocuments(evaluations);
  const expiring = expiringDocuments(documents);
  const open = applications.filter(isOpenApplication);
  const completeness = calculatePassportCompleteness(profile).percentage;
  const cash = eligible.map(cashBenefit).reduce((a, b) => ({ annual: a.annual + b.annual, oneTime: a.oneTime + b.oneTime }), { annual: 0, oneTime: 0 });
  const place = [profile?.occupation && formatLabel(profile.occupation), profile?.state].filter(Boolean).join(', ');

  const stats = [
    { value: eligible.length, label: 'Schemes you meet the rules for', to: '/citizen/recommendations', link: 'See matches', color: 'var(--ledger-green)' },
    { value: `${DocumentsAPI.calculateReadinessScore(documents)}%`, label: 'Document readiness', to: '/citizen/documents', link: 'Open vault', color: 'var(--brass-gold)' },
    { value: open.length, label: 'Applications in progress', to: '/citizen/applications', link: 'Track', color: 'var(--seal-vermillion)' },
    { value: formatINR(cash.annual), label: 'Possible cash support a year', note: cash.oneTime > 0 && `Plus ${formatINR(cash.oneTime)} in one-time payments`, to: '/citizen/benefits', link: 'See breakdown', color: 'var(--ink-navy)' }
  ];

  const steps = [
    completeness < 100 && { icon: UserCheck, title: 'Complete your Welfare Passport', text: `${completeness}% done. Each answer lets Saarthi check more schemes.`, to: '/citizen/profile', link: 'Continue' },
    missing[0] && { icon: AlertCircle, title: `Add ${missing[0].name}`, text: `${missing[0].schemes.length} of your matching schemes ask${missing[0].schemes.length === 1 ? 's' : ''} for it.`, to: '/citizen/documents', link: 'Upload' },
    toApply[0] && { icon: CheckCircle2, title: `Apply for ${toApply[0].schemeName}`, text: toApply[0].benefit, to: `/citizen/scheme/${toApply[0].schemeId}`, link: 'Open' },
    open[0] && { icon: Clock, title: `Follow up on ${open[0].schemeName}`, text: `Reference ${open[0].refNumber}`, to: '/citizen/applications', link: 'Track' }
  ].filter(Boolean);

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">{profile?.full_name ? `Namaste, ${profile.full_name.split(' ')[0]}` : 'Namaste'}</h1>
          <p className="page-description">{place || 'Answer a few questions to see which schemes fit you.'}</p>
        </div>
        <Link to="/citizen/onboarding" className="btn btn-secondary btn-sm">Check my answers again</Link>
      </header>

      {expiring.length > 0 && (
        <div className="sample-note">
          <AlertTriangle size={18} />
          <span><strong>{expiring[0].name}</strong> {expiryText(expiring[0])}. <Link to="/citizen/documents" style={{ textDecoration: 'underline' }}>Replace it in your vault</Link></span>
        </div>
      )}

      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        {stats.map(s => (
          <div key={s.label} className="stat-card" style={{ borderTopColor: s.color }}>
            <div className="stat-value" style={{ color: s.color }}>{dataLoading ? '…' : s.value}</div>
            <div className="stat-label">{s.label}</div>
            {s.note && <div className="muted" style={{ fontSize: '0.75rem' }}>{s.note}</div>}
            <Link to={s.to} style={{ display: 'inline-block', padding: '6px 0', fontSize: '0.8rem', fontWeight: 600, textDecoration: 'underline' }}>{s.link}</Link>
          </div>
        ))}
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <h2 className="section-title" style={{ margin: 0 }}>What to do next</h2>
            <Link to="/citizen/action-plan" className="muted" style={{ textDecoration: 'underline' }}>Full plan</Link>
          </div>
          <div className="stack">
            {steps.map(s => (
              <div key={s.title} className="list-row">
                <div style={{ display: 'flex', gap: '10px' }}>
                  <s.icon size={18} color="var(--seal-vermillion)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div><strong style={{ fontSize: '0.92rem' }}>{s.title}</strong><div className="muted">{s.text}</div></div>
                </div>
                <Link to={s.to} className="btn btn-secondary btn-sm">{s.link}</Link>
              </div>
            ))}
            {steps.length === 0 && !dataLoading && <p className="muted">Nothing is waiting for you right now.</p>}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="section-title" style={{ margin: 0 }}>Top matches</h2>
            <Link to="/citizen/recommendations" className="muted" style={{ textDecoration: 'underline' }}>All matches</Link>
          </div>
          <div className="stack">
            {eligible.slice(0, 4).map(e => (
              <div key={e.schemeId} className="list-row">
                <div><strong style={{ fontSize: '0.92rem' }}>{e.schemeName}</strong><div className="muted">{e.benefit}</div></div>
                <Link to={`/citizen/scheme/${e.schemeId}`} className="btn btn-secondary btn-sm">View</Link>
              </div>
            ))}
            {eligible.length === 0 && !dataLoading && (
              <EmptyState title="No matches yet" action={<Link to="/citizen/onboarding" className="btn btn-primary btn-sm">Answer the questions</Link>}>
                Saarthi needs your age, income, occupation and state to find schemes.
              </EmptyState>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
