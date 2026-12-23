import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common/PageStates';
import { cashBenefit, formatINR } from '../../utils/profileUtils';
import { applicationStatus, isOpenApplication, schemesToApplyFor } from '../../utils/citizenStatus';

export default function CitizenBenefits() {
  const { applications, evaluations } = useAuth();
  const received = evaluations.filter(e => e.alreadyReceiving);
  const granted = applications.filter(a => ['approved', 'disbursed'].includes(a.status));
  const open = applications.filter(a => isOpenApplication(a) && a.status !== 'approved');
  const available = schemesToApplyFor(evaluations, applications);
  const annual = list => list.reduce((sum, e) => sum + cashBenefit(e).annual, 0);
  const withCash = available.filter(e => cashBenefit(e).annual > 0 || cashBenefit(e).oneTime > 0);

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">My Benefits</h1>
          <p className="page-description">What you receive now, what is in progress, and what you could still claim.</p>
        </div>
      </header>

      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card"><div className="stat-value">{formatINR(annual(received))}</div><div className="stat-label">Cash support you receive a year</div></div>
        <div className="stat-card"><div className="stat-value">{open.length}</div><div className="stat-label">Applications in progress</div></div>
        <div className="stat-card"><div className="stat-value">{formatINR(annual(available))}</div><div className="stat-label">Possible yearly cash you have not claimed</div></div>
      </div>

      <div className="stack">
        <section className="card">
          <div className="card-header">
            <h2 className="section-title" style={{ margin: 0 }}>Benefits you receive</h2>
            <Link to="/citizen/profile" className="muted" style={{ textDecoration: 'underline' }}>Edit list</Link>
          </div>
          <div className="stack">
            {received.map(e => (
              <div key={e.schemeId} className="list-row">
                <div><strong>{e.schemeName}</strong><div className="muted">{e.benefit}</div></div>
                <Link to={`/citizen/scheme/${e.schemeId}`} className="btn btn-secondary btn-sm">View scheme</Link>
              </div>
            ))}
            {granted.map(a => (
              <div key={a.id} className="list-row">
                <div><strong>{a.schemeName}</strong><div className="muted">Reference {a.refNumber}</div></div>
                <span className={`badge ${applicationStatus(a.status).badge}`}>{applicationStatus(a.status).label}</span>
              </div>
            ))}
            {received.length + granted.length === 0 && <p className="muted">None recorded. Add the benefits you already get in your Welfare Passport so Saarthi stops suggesting them.</p>}
          </div>
        </section>

        {open.length > 0 && (
          <section className="card">
            <h2 className="section-title">In progress</h2>
            <div className="stack">
              {open.map(a => (
                <div key={a.id} className="list-row">
                  <div><strong>{a.schemeName}</strong><div className="muted">Applied {a.appliedAt}</div></div>
                  <span className={`badge ${applicationStatus(a.status).badge}`}>{applicationStatus(a.status).label}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="card">
          <h2 className="section-title">Cash support you could claim</h2>
          <div className="stack">
            {withCash.map(e => {
              const cash = cashBenefit(e);
              return (
                <div key={e.schemeId} className="list-row">
                  <div><strong>{e.schemeName}</strong><div className="muted">{cash.annual > 0 ? `${formatINR(cash.annual)} a year` : `${formatINR(cash.oneTime)} once`}</div></div>
                  <Link to={`/citizen/scheme/${e.schemeId}`} className="btn btn-secondary btn-sm">View scheme</Link>
                </div>
              );
            })}
            {withCash.length === 0 && <EmptyState title="Nothing to claim right now">Insurance, loans and services appear under Recommendations.</EmptyState>}
          </div>
          <p className="muted" style={{ marginTop: '1rem' }}>Amounts come from each scheme's published benefit. The department decides what is paid.</p>
        </section>
      </div>
    </div>
  );
}
