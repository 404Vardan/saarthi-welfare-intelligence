import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark, ExternalLink, Layers, Printer, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSchemes } from '../../context/SchemeContext';
import { useToast } from '../../components/common/ToastNotification';
import ApplyModal from '../../components/common/ApplyModal';
import DossierModal from '../../components/common/DossierModal';
import FeedbackWidget from '../../components/common/FeedbackWidget';
import RuleList from '../../components/common/RuleList';
import Tabs from '../../components/common/Tabs';
import { EmptyState } from '../../components/common/PageStates';
import { documentStatusInfo, evaluationStatus } from '../../utils/citizenStatus';
import { formatLabel } from '../../utils/profileUtils';

export default function CitizenSchemeDetail() {
  const { id } = useParams();
  const { schemes, loading } = useSchemes();
  const { profile, evaluations, applications, savedSchemes, toggleSaveScheme } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [applying, setApplying] = useState(false);
  const [printing, setPrinting] = useState(false);

  const scheme = schemes.find(s => s.id === id || s.scheme_code?.toLowerCase() === id?.toLowerCase());
  if (!scheme) {
    return loading
      ? <p>Loading scheme…</p>
      : <EmptyState title="Scheme not found" action={<Link to="/citizen/explorer" className="btn btn-primary btn-sm">Browse schemes</Link>}>It may have been withdrawn, or the link is wrong.</EmptyState>;
  }

  const result = evaluations.find(e => e.schemeId === scheme.id);
  const status = evaluationStatus(result?.status || 'insufficient_data');
  const applied = applications.some(a => a.schemeId === scheme.id);
  const saved = savedSchemes.includes(scheme.id);
  const documents = result?.documents || [];
  const cannotApply = result?.status === 'not_eligible' || result?.alreadyReceiving;

  const save = async () => {
    try {
      await toggleSaveScheme(scheme.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const facts = [
    ['Benefit', scheme.benefit || scheme.benefit_amount || 'Not listed'],
    ['Kind of help', formatLabel(scheme.type)],
    ['Run by', scheme.ministry || 'Not listed'],
    ['Available in', scheme.state === 'All-India' ? 'All India' : scheme.state]
  ];

  return (
    <div>
      <section className="card" style={{ marginBottom: '1.5rem', borderLeft: `6px solid ${status.color}` }}>
        <span className={`badge ${status.badge}`}>{result?.alreadyReceiving ? 'You receive this' : status.label}</span>
        <h1 style={{ fontSize: '1.6rem', margin: '10px 0 6px' }}>{scheme.official_name || scheme.name}</h1>
        <p style={{ maxWidth: '70ch' }}>{scheme.description}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '1.25rem' }}>
          {applied
            ? <Link to="/citizen/applications" className="btn btn-primary btn-sm">Track application</Link>
            : !cannotApply && <button type="button" className="btn btn-primary btn-sm" onClick={() => setApplying(true)}><Send size={14} /> Apply</button>}
          {scheme.official_url && <a href={scheme.official_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"><ExternalLink size={13} /> Official website</a>}
          <button type="button" className="btn btn-secondary btn-sm" aria-pressed={saved} onClick={save}><Bookmark size={14} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}</button>
          <Link to={`/citizen/compare?ids=${scheme.id}`} className="btn btn-secondary btn-sm"><Layers size={14} /> Compare</Link>
          {result && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrinting(true)}><Printer size={14} /> Print summary</button>}
        </div>
      </section>

      <Tabs
        label="Scheme details" active={tab} onChange={setTab}
        tabs={[{ id: 'overview', label: 'Overview' }, { id: 'rules', label: 'Why this result' }, { id: 'documents', label: `Documents (${documents.length})` }, { id: 'steps', label: 'How to apply' }, { id: 'source', label: 'Source' }]}
      />

      <section className="card">
        {tab === 'overview' && (
          <>
            <dl className="detail-grid">
              {facts.map(([k, v]) => <div key={k} className="list-row" style={{ display: 'block' }}><dt className="muted">{k}</dt><dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{v}</dd></div>)}
            </dl>
            {scheme.exclusions?.length > 0 && (
              <>
                <h2 className="section-title" style={{ margin: '1.5rem 0 0.5rem' }}>Who cannot apply</h2>
                <ul style={{ paddingLeft: '1.2rem' }}>{scheme.exclusions.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </>
            )}
          </>
        )}

        {tab === 'rules' && (
          <>
            <RuleList rules={result?.ruleBreakdown} />
            {result?.unencodedConditions?.length > 0 && (
              <>
                <h2 className="section-title" style={{ margin: '1.5rem 0 0.5rem' }}>Conditions Saarthi cannot check</h2>
                <ul style={{ paddingLeft: '1.2rem' }}>{result.unencodedConditions.map((c, i) => <li key={i}>{c}</li>)}</ul>
              </>
            )}
            {result?.status === 'insufficient_data' && <Link to="/citizen/profile" className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }}>Add the missing answers</Link>}
          </>
        )}

        {tab === 'documents' && (
          <div className="stack">
            {documents.map(d => (
              <div key={d.name} className="list-row"><strong>{d.name}</strong><span className={`badge ${documentStatusInfo(d.status).badge}`}>{documentStatusInfo(d.status).label}</span></div>
            ))}
            {documents.length === 0 && <p>No document list is available. Check the official website.</p>}
            <div><Link to="/citizen/documents" className="btn btn-secondary btn-sm">Open document vault</Link></div>
          </div>
        )}

        {tab === 'steps' && (
          <ol style={{ paddingLeft: '1.2rem', display: 'grid', gap: '12px' }}>
            <li><strong>Check your answers.</strong> Your <Link to="/citizen/profile" style={{ textDecoration: 'underline' }}>Welfare Passport</Link> must match your certificates.</li>
            <li><strong>Collect the documents.</strong> The Documents tab shows what is ready and what is missing.</li>
            <li><strong>Apply to the department.</strong> {scheme.official_url ? <>Use the <a href={scheme.official_url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>official website</a> or visit</> : 'Visit'} a Common Service Centre near you.</li>
            <li><strong>Record it in Saarthi.</strong> The Apply button gives you a reference number to track.</li>
          </ol>
        )}

        {tab === 'source' && (
          <>
            <dl className="detail-grid">
              {[
                ['Scheme code', scheme.scheme_code], ['Rule version', result?.ruleVersion || scheme.rule_version || 'Not recorded'],
                ['Last checked', scheme.last_verified_at ? new Date(scheme.last_verified_at).toLocaleDateString('en-IN') : 'Not recorded'],
                ['Rules Saarthi can check', result?.ruleCoveragePercent != null ? `${result.ruleCoveragePercent}%` : 'Not recorded']
              ].map(([k, v]) => <div key={k} className="list-row" style={{ display: 'block' }}><dt className="muted">{k}</dt><dd style={{ margin: '2px 0 0', fontWeight: 600, overflowWrap: 'anywhere' }}>{v}</dd></div>)}
            </dl>
            {scheme.official_url && <p style={{ marginTop: '1rem', overflowWrap: 'anywhere' }}>Official source: <a href={scheme.official_url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>{scheme.official_url}</a></p>}
          </>
        )}
      </section>

      <div style={{ marginTop: '1.25rem' }}><FeedbackWidget contextType="scheme" contextId={scheme.id} contextTitle={scheme.official_name || scheme.name} /></div>

      {applying && <ApplyModal scheme={{ id: scheme.id, name: scheme.official_name || scheme.name, officialUrl: scheme.official_url, documents }} onClose={() => setApplying(false)} />}
      {printing && <DossierModal scheme={scheme} evaluation={result} profile={profile} onClose={() => setPrinting(false)} />}
    </div>
  );
}
