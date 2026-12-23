import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, ExternalLink, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ApplyModal from '../../components/common/ApplyModal';
import FeedbackWidget from '../../components/common/FeedbackWidget';
import RuleList from '../../components/common/RuleList';
import Tabs from '../../components/common/Tabs';
import { EmptyState } from '../../components/common/PageStates';
import { documentStatusInfo, evaluationStatus } from '../../utils/citizenStatus';
import { analyzeMissingSchemeAttributes } from '../../utils/welfarePassportUtils';

const PAGE = 15;
const NOTES = {
  eligible: 'Your answers meet every rule Saarthi can check for these schemes. The department makes the final decision.',
  partial: 'Your answers meet the rules Saarthi can check, but each scheme has further conditions that an official or the scheme website must confirm.',
  nearly: 'You miss these by one narrow margin, such as an income slightly over the limit. You do not qualify today.',
  missing: 'Saarthi needs a few more answers before it can decide on these.',
  informational: 'Saarthi has no checkable rules for these. Read the conditions on the official website.',
  received: 'You told Saarthi you already receive these, so they are left out of your new matches.'
};

function SchemeCard({ item, applied, onApply }) {
  const [open, setOpen] = useState(false);
  const status = evaluationStatus(item.status);
  const canApply = !item.alreadyReceiving && ['eligible', 'partially_verified'].includes(item.status);

  return (
    <article className="card" style={{ borderLeft: `4px solid ${status.color}` }}>
      <div className="list-row" style={{ background: 'none', border: 0, padding: 0, alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ fontSize: '1.15rem' }}><Link to={`/citizen/scheme/${item.schemeId}`}>{item.schemeName}</Link></h2>
          <div className="muted">{item.ministry}</div>
          <div style={{ marginTop: '6px', fontWeight: 600, color: 'var(--ledger-green)' }}>{item.benefit}</div>
        </div>
        <span className={`badge ${status.badge}`}>{item.alreadyReceiving ? 'You receive this' : status.label}</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginTop: '1rem' }}>
        {canApply && (applied
          ? <Link to="/citizen/applications" className="badge badge-eligible">Applied</Link>
          : <button type="button" className="btn btn-primary btn-sm" onClick={() => onApply(item)}><Send size={14} /> Apply</button>)}
        <button type="button" className="btn btn-secondary btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {open ? 'Hide reasons' : 'See why'}
        </button>
        {item.officialUrl && <a href={item.officialUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"><ExternalLink size={13} /> Official website</a>}
      </div>

      {open && (
        <div style={{ marginTop: '1rem' }}>
          <RuleList rules={item.ruleBreakdown} />
          {item.unencodedConditions?.length > 0 && (
            <div className="muted" style={{ marginTop: '1rem' }}>
              <strong>Conditions to confirm yourself</strong>
              <ul style={{ paddingLeft: '1.2rem', marginTop: '4px' }}>{item.unencodedConditions.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </div>
          )}
          {item.documents?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '1rem' }}>
              {item.documents.map(d => <span key={d.name} className={`badge ${documentStatusInfo(d.status).badge}`}>{d.name}: {documentStatusInfo(d.status).label}</span>)}
            </div>
          )}
          <div style={{ marginTop: '1rem' }}><FeedbackWidget contextType="recommendation" contextId={item.schemeId} contextTitle={item.schemeName} /></div>
        </div>
      )}
    </article>
  );
}

export default function CitizenRecommendations() {
  const { evaluations, profile, applications, dataLoading } = useAuth();
  const [tab, setTab] = useState('eligible');
  const [limit, setLimit] = useState(PAGE);
  const [applying, setApplying] = useState(null);

  const open = evaluations.filter(e => !e.alreadyReceiving);
  const groups = {
    eligible: open.filter(e => e.status === 'eligible'),
    partial: open.filter(e => e.status === 'partially_verified'),
    nearly: open.filter(e => e.status === 'nearly_eligible'),
    missing: open.filter(e => e.status === 'insufficient_data'),
    informational: open.filter(e => e.status === 'informational_only'),
    received: evaluations.filter(e => e.alreadyReceiving)
  };
  const labels = { eligible: 'Matches', partial: 'To confirm', nearly: 'Near misses', missing: 'Need answers', informational: 'Check yourself', received: 'Already receiving' };
  const applied = new Set(applications.map(a => a.schemeId));
  const list = groups[tab];
  const questions = tab === 'missing' ? analyzeMissingSchemeAttributes(evaluations, profile).slice(0, 4) : [];

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">My Recommendations</h1>
          <p className="page-description">{evaluations.length} schemes checked against your Welfare Passport, with the reason for each result.</p>
        </div>
      </header>

      <Tabs
        label="Results" active={tab} onChange={id => { setTab(id); setLimit(PAGE); }}
        tabs={Object.keys(groups).filter(id => id === 'eligible' || id === tab || groups[id].length > 0).map(id => ({ id, label: `${labels[id]} (${groups[id].length})` }))}
      />

      <p className="muted" style={{ marginBottom: '1.25rem' }}>{NOTES[tab]}</p>

      {questions.length > 0 && (
        <section className="card" style={{ marginBottom: '1.25rem' }}>
          <h2 className="section-title">Answers that settle the most schemes</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {questions.map(q => <Link key={q.ruleLabel} to="/citizen/profile" className="btn btn-secondary btn-sm">{q.ruleLabel} ({q.schemesCount})</Link>)}
          </div>
        </section>
      )}

      <div className="stack">
        {list.slice(0, limit).map(item => <SchemeCard key={item.schemeId} item={item} applied={applied.has(item.schemeId)} onApply={setApplying} />)}
        {list.length > limit && <button type="button" className="btn btn-secondary" onClick={() => setLimit(limit + PAGE)}>Show more ({list.length - limit} left)</button>}
        {list.length === 0 && !dataLoading && (
          <EmptyState title="No matches yet" action={<Link to="/citizen/profile" className="btn btn-primary btn-sm">Complete my passport</Link>}>
            More answers in your Welfare Passport let Saarthi check more schemes.
          </EmptyState>
        )}
      </div>

      {applying && <ApplyModal scheme={{ id: applying.schemeId, name: applying.schemeName, officialUrl: applying.officialUrl, documents: applying.documents }} onClose={() => setApplying(null)} />}
    </div>
  );
}
