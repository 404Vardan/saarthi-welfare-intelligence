import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Eye, Printer, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import { EmptyState } from '../../components/common/PageStates';
import { applicationStatus, documentStatusInfo } from '../../utils/citizenStatus';

const NEXT = {
  submitted: 'Your application is recorded. File it on the official website too if you have not done so.',
  under_review: 'An official is checking your details and documents. Keep the originals ready.',
  under_verification: 'An official is checking your details and documents. Keep the originals ready.',
  approved: 'Approved. Payment or delivery is the next stage.',
  disbursed: 'The benefit has been paid or delivered.',
  rejected: 'This application was rejected. Check the scheme rules and your documents before applying again.'
};

export default function CitizenApplications() {
  const { applications, profile, evaluations } = useAuth();
  const [selected, setSelected] = useState(null);
  const selectedEvaluation = evaluations.find(e => e.schemeId === selected?.schemeId);

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">My Applications</h1>
          <p className="page-description">Every application you recorded in Saarthi and where it stands.</p>
        </div>
        <Link to="/citizen/recommendations" className="btn btn-primary btn-sm"><Send size={14} /> Apply for a scheme</Link>
      </header>

      {applications.length === 0 && (
        <EmptyState title="No applications yet" action={<Link to="/citizen/recommendations" className="btn btn-primary btn-sm">See my matches</Link>}>
          Pick a scheme you match and apply. You can follow its progress here.
        </EmptyState>
      )}

      <div className="stack">
        {applications.map(app => {
          const status = applicationStatus(app.status);
          return (
            <article key={app.id} className="card">
              <div className="list-row" style={{ background: 'none', border: 0, padding: 0, marginBottom: '1.25rem', alignItems: 'flex-start' }}>
                <div>
                  <h2 className="section-title" style={{ marginBottom: '2px' }}>{app.schemeName}</h2>
                  <div className="muted">Reference {app.refNumber}. Applied {app.appliedAt}.</div>
                </div>
                <span className={`badge ${status.badge}`}>{status.label}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(app)}><Eye size={13} /> Details</button>
              </div>
              <div className="timeline">
                {(app.timeline || []).map(step => (
                  <div key={step.label} className="timeline-item">
                    <div className={`timeline-dot ${step.done ? 'active' : step.active ? 'pending' : ''}`} />
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{step.label}</div>
                    <div className="timeline-ref" style={{ fontSize: '0.78rem' }}>{step.date}</div>
                  </div>
                ))}
              </div>
              {NEXT[app.status] && <p className="muted" style={{ marginTop: '1rem' }}>{NEXT[app.status]}</p>}
            </article>
          );
        })}
      </div>

      {selected && (
        <Modal title={selected.schemeName} onClose={() => setSelected(null)}>
          <div className="dossier-printable">
            <dl className="detail-grid" style={{ marginBottom: '1.25rem' }}>
              {[
                ['Reference', selected.refNumber], ['Applicant', profile?.full_name || 'Not provided'], ['Applied', selected.appliedAt],
                ['Status', applicationStatus(selected.status).label], ['District', [profile?.district, profile?.state].filter(Boolean).join(', ') || 'Not provided'],
                ['Notes', selected.notes || 'None']
              ].map(([k, v]) => <div key={k}><dt className="muted">{k}</dt><dd style={{ margin: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{v}</dd></div>)}
            </dl>
            <h4 style={{ marginBottom: '8px' }}>Documents this scheme asks for</h4>
            <div className="stack" style={{ gap: '8px', marginBottom: '1.25rem' }}>
              {(selectedEvaluation?.documents || []).map(d => (
                <div key={d.name} className="list-row"><span>{d.name}</span><span className={`badge ${documentStatusInfo(d.status).badge}`}>{documentStatusInfo(d.status).label}</span></div>
              ))}
              {!selectedEvaluation?.documents?.length && <p className="muted">No document list is available for this scheme.</p>}
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}><Printer size={14} /> Print</button>
            {selectedEvaluation?.officialUrl && <a className="btn btn-secondary btn-sm" href={selectedEvaluation.officialUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Official website</a>}
          </div>
        </Modal>
      )}
    </div>
  );
}
