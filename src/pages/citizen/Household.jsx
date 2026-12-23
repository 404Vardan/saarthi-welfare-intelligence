import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSchemes } from '../../context/SchemeContext';
import { useToast } from '../../components/common/ToastNotification';
import EligibilityEngine from '../../engine/eligibilityEngine';
import MemberForm from '../../components/common/MemberForm';
import Tabs from '../../components/common/Tabs';
import { EmptyState } from '../../components/common/PageStates';
import { formatINR, formatLabel, householdIncome } from '../../utils/profileUtils';

const describe = p => [
  p?.age != null && `${p.age} years`, p?.gender && formatLabel(p.gender), p?.occupation && formatLabel(p.occupation),
  `income ${p?.income_annual == null ? 'not provided' : formatINR(p.income_annual)}`
].filter(Boolean).join(', ');

export default function CitizenHousehold() {
  const { household, removeHouseholdMember, profile, documents, applications } = useAuth();
  const { schemes } = useSchemes();
  const { showToast } = useToast();
  const [tab, setTab] = useState('schemes');
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);

  const portfolio = useMemo(
    () => EligibilityEngine.evaluateHouseholdPortfolio(profile || {}, household, schemes, documents),
    [profile, household, schemes, documents]
  );
  const applied = new Set(applications.map(a => a.schemeId));

  const remove = async member => {
    if (!window.confirm(`Remove ${member.name} from your household?`)) return;
    setRemoving(member.id);
    try {
      await removeHouseholdMember(member.id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">My Household</h1>
          <p className="page-description">Add the people you live with to see what each of them may qualify for.</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => { setTab('members'); setAdding(true); }}><Plus size={14} /> Add member</button>
      </header>

      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card"><div className="stat-value">{household.length + 1}</div><div className="stat-label">People</div></div>
        <div className="stat-card"><div className="stat-value">{formatINR(householdIncome(profile, household))}</div><div className="stat-label">Household income a year</div></div>
        <div className="stat-card"><div className="stat-value">{portfolio.totalHouseholdEligible}</div><div className="stat-label">Schemes someone here matches</div></div>
      </div>

      <Tabs label="Household" active={tab} onChange={setTab} tabs={[{ id: 'schemes', label: `Schemes (${portfolio.portfolioSchemes.length})` }, { id: 'members', label: `Members (${household.length + 1})` }]} />

      {tab === 'schemes' && (
        <div className="stack">
          {portfolio.portfolioSchemes.map(s => (
            <article key={s.schemeId} className="card">
              <div className="list-row" style={{ background: 'none', border: 0, padding: 0 }}>
                <div>
                  <h2 style={{ fontSize: '1.1rem' }}>{s.schemeName}</h2>
                  <div style={{ color: 'var(--ledger-green)', fontWeight: 600, fontSize: '0.9rem' }}>{s.benefit}</div>
                  <div className="muted" style={{ marginTop: '4px' }}>
                    For {s.beneficiaries.join(', ')}. {s.allDocumentsReady ? 'Documents ready.' : `${s.missingDocumentsCount} document${s.missingDocumentsCount === 1 ? '' : 's'} missing.`}
                  </div>
                </div>
                {applied.has(s.schemeId) && <span className="badge badge-eligible">Applied</span>}
                <Link to={`/citizen/scheme/${s.schemeId}`} className="btn btn-secondary btn-sm">View scheme</Link>
              </div>
            </article>
          ))}
          {portfolio.portfolioSchemes.length === 0 && <EmptyState title="No matches yet" action={<Link to="/citizen/onboarding" className="btn btn-primary btn-sm">Answer the questions</Link>}>Complete your own details first, then add your family.</EmptyState>}
        </div>
      )}

      {tab === 'members' && (
        <div className="stack">
          {adding && <MemberForm onDone={() => setAdding(false)} />}
          <div className="list-row" style={{ background: '#FFFDF8' }}>
            <div><strong>{profile?.full_name || 'You'}</strong> <span className="muted">(you)</span><div className="muted">{describe(profile)}</div></div>
            <Link to="/citizen/profile" className="btn btn-secondary btn-sm">Edit</Link>
          </div>
          {household.map(m => (
            <div key={m.id} className="list-row" style={{ background: '#FFFDF8' }}>
              <div><strong>{m.name}</strong> <span className="muted">({formatLabel(m.relation)})</span><div className="muted">{describe(m)}</div></div>
              <button type="button" className="btn btn-secondary btn-sm" disabled={removing === m.id} aria-label={`Remove ${m.name}`} onClick={() => remove(m)}><Trash2 size={14} /> Remove</button>
            </div>
          ))}
          {household.length === 0 && !adding && <p className="muted">Nobody else added yet.</p>}
        </div>
      )}
    </div>
  );
}
