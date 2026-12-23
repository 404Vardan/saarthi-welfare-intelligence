import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common/PageStates';
import { applicationStatus, expiringDocuments, expiryText, missingDocuments, schemesToApplyFor } from '../../utils/citizenStatus';

const KINDS = {
  warning: [AlertTriangle, 'var(--seal-vermillion)'],
  success: [CheckCircle2, 'var(--ledger-green)'],
  info: [Bell, 'var(--brass-gold)']
};

export default function CitizenNotifications() {
  const { documents, applications, evaluations } = useAuth();
  const toApply = schemesToApplyFor(evaluations, applications);

  const items = [
    ...documents.filter(d => d.status === 'rejected').map(d => ({ key: `r-${d.id}`, kind: 'warning', title: `${d.name} was rejected`, text: 'Upload a clearer or newer copy.', to: '/citizen/documents', link: 'Replace' })),
    ...expiringDocuments(documents).map(d => ({ key: `e-${d.id}`, kind: 'warning', title: `${d.name} ${expiryText(d)}`, text: 'Renew it so your applications are not held up.', to: '/citizen/documents', link: 'Replace' })),
    ...missingDocuments(evaluations).slice(0, 3).map(d => ({ key: `m-${d.name}`, kind: 'warning', title: `${d.name} is missing`, text: `Needed for ${d.schemes.length} matching scheme${d.schemes.length === 1 ? '' : 's'}.`, to: '/citizen/documents', link: 'Upload' })),
    ...applications.map(a => ({ key: a.id, kind: 'info', title: a.schemeName, text: `${applicationStatus(a.status).label}. Applied ${a.appliedAt}, reference ${a.refNumber}.`, to: '/citizen/applications', link: 'Track' })),
    ...(toApply.length ? [{ key: 'matches', kind: 'success', title: `You can apply for ${toApply.length} scheme${toApply.length === 1 ? '' : 's'}`, text: toApply.slice(0, 3).map(e => e.schemeName).join(', '), to: '/citizen/recommendations', link: 'See matches' }] : [])
  ];

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-description">Things that need your attention, from your documents, applications and matches.</p>
        </div>
      </header>
      <div className="stack">
        {items.map(n => {
          const [Icon, color] = KINDS[n.kind];
          return (
            <div key={n.key} className="list-row" style={{ background: '#FFFDF8', borderLeft: `4px solid ${color}` }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <Icon size={20} color={color} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div><strong>{n.title}</strong><div className="muted">{n.text}</div></div>
              </div>
              <Link to={n.to} className="btn btn-secondary btn-sm">{n.link}</Link>
            </div>
          );
        })}
        {items.length === 0 && <EmptyState title="You are all caught up">New matches, document reminders and application updates appear here.</EmptyState>}
      </div>
    </div>
  );
}
