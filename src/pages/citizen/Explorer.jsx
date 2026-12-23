import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Search, X } from 'lucide-react';
import { useSchemes } from '../../context/SchemeContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../components/common/ToastNotification';
import EligibilityEngine from '../../engine/eligibilityEngine';
import Modal from '../../components/common/Modal';
import RuleList from '../../components/common/RuleList';
import { EmptyState } from '../../components/common/PageStates';
import { documentStatusInfo, evaluationStatus } from '../../utils/citizenStatus';
import { parseSituation, withSituation } from '../../utils/situationParser';
import { INDIAN_STATES_AND_UTS } from '../../utils/welfarePassportUtils';
import { formatINR, formatLabel } from '../../utils/profileUtils';

const PAGE = 24;
const EXAMPLES = [
  "I'm a 21-year-old SC student from Gujarat whose family income is ₹2.5 lakh",
  'I am a 32-year-old security guard in Telangana earning ₹18,000 monthly',
  'I am a farmer in UP with an income of ₹1.5 lakh',
  'I am a 65-year-old with a BPL card'
];
const RANK = ['eligible', 'partially_verified', 'nearly_eligible', 'insufficient_data', 'informational_only', 'not_eligible'];

// Each filter covers the related categories used in the catalogue
const CATEGORIES = [
  ['all', 'catAll', 'All schemes'],
  ['campus', 'catCampusPilot', 'Campus'],
  ['agriculture', 'catAgriculture', 'Agriculture', ['agriculture', 'rural_development']],
  ['health', 'catHealthcare', 'Health', ['health', 'healthcare', 'food_nutrition', 'disability']],
  ['education', 'catEducation', 'Education', ['education', 'scholarships']],
  ['security', 'catSocialSecurity', 'Social security', ['social_security', 'pension', 'insurance', 'senior_citizens', 'labour_workers', 'tribal_welfare', 'sc_welfare', 'minority_welfare']],
  ['skills', 'catSkillTraining', 'Skills and jobs', ['skill_development', 'employment', 'livelihood', 'artisan_crafts', 'msme', 'entrepreneurship']],
  ['housing', 'catHousing', 'Housing', ['housing', 'sanitation', 'energy']],
  ['credit', 'catCredit', 'Credit', ['credit', 'credit_financial', 'financial_inclusion']],
  ['women', 'catWomenChild', 'Women and children', ['women', 'women_child']]
];
const CAMPUS_CATEGORIES = ['education', 'scholarships', 'skill_development', 'labour_workers'];

const AUDIENCES = {
  student: { audience: ['student'], categories: ['education', 'scholarships'], tags: ['student', 'scholarship'] },
  faculty: { audience: ['faculty', 'researcher'], categories: [], tags: ['fellowship', 'research', 'higher_education'] },
  non_teaching_staff: { audience: ['non_teaching_staff', 'administrative_staff'], categories: [], tags: [] },
  contract_worker: { audience: ['contract_worker', 'security_worker', 'housekeeping_worker', 'canteen_worker', 'driver', 'maintenance_worker', 'service_worker'], categories: ['labour_workers'], tags: ['labour_welfare', 'worker_welfare', 'unorganized_worker', 'social_security'] },
  job_seeker: { audience: ['job_seeker', 'apprentice'], categories: ['skill_development', 'employment'], tags: ['employment'] },
  entrepreneur: { audience: ['entrepreneur'], categories: ['entrepreneurship', 'msme'], tags: ['startup'] }
};
const AUDIENCE_LABELS = [
  ['all', 'audienceAll', 'Everyone'], ['student', 'audienceStudent', 'Student'], ['faculty', 'audienceFaculty', 'Faculty and researchers'],
  ['non_teaching_staff', 'audienceStaff', 'Non-teaching staff'], ['contract_worker', 'audienceWorker', 'Contract and service workers'],
  ['job_seeker', 'audienceJobSeeker', 'Job seekers'], ['entrepreneur', 'audienceEntrepreneur', 'Entrepreneurs']
];

const overlaps = (a, b) => (a || []).some(x => b.includes(x));
const tagsOf = s => s.context_tags || s.tags || [];

const inCategory = (s, id) => {
  if (id === 'all') return true;
  if (id === 'campus') return s.campus_audience?.length > 0 || CAMPUS_CATEGORIES.includes(s.category);
  return CATEGORIES.find(c => c[0] === id)[3].includes(s.category);
};
const forAudience = (s, id) => {
  if (id === 'all') return true;
  const a = AUDIENCES[id];
  return overlaps(s.campus_audience, a.audience) || overlaps(s.beneficiary_types, a.audience) || a.categories.includes(s.category) || overlaps(tagsOf(s), a.tags);
};
const inState = (s, state) => state === 'all' || s.government_level !== 'state' || s.state === state;
const matchesText = (s, words) => {
  const text = [s.official_name, s.name, s.short_name, s.scheme_code, s.description, s.category, s.ministry, s.department, s.benefit, s.state, ...(s.campus_audience || []), ...tagsOf(s)]
    .join(' ').toLowerCase().replace(/_/g, ' ');
  return words.every(w => text.includes(w));
};

export default function CitizenExplorer() {
  const { schemes, loading } = useSchemes();
  const { profile, household, documents, applications, savedSchemes, toggleSaveScheme } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [audience, setAudience] = useState('all');
  const [state, setState] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [explained, setExplained] = useState(null);

  const situation = useMemo(() => parseSituation(query), [query]);

  const evaluated = useMemo(() => {
    const person = withSituation(profile, situation);
    // Household and documents belong to the citizen, not to the person described in the search
    return schemes.map(scheme => ({ scheme, result: EligibilityEngine.evaluateScheme(person, situation ? [] : household, scheme, documents) }));
  }, [schemes, profile, household, documents, situation]);

  const results = useMemo(() => {
    const words = situation ? [] : query.toLowerCase().split(/\s+/).filter(Boolean);
    return evaluated
      .filter(({ scheme, result }) =>
        inCategory(scheme, category) && forAudience(scheme, audience) && inState(scheme, state)
        && (!savedOnly || savedSchemes.includes(scheme.id))
        && (situation ? result.status !== 'not_eligible' : matchesText(scheme, words)))
      .sort((a, b) => RANK.indexOf(a.result.status) - RANK.indexOf(b.result.status) || b.result.matchPercentage - a.result.matchPercentage);
  }, [evaluated, category, audience, state, savedOnly, savedSchemes, query, situation]);

  const applied = new Set(applications.map(a => a.schemeId));
  const change = setter => value => { setter(value); setLimit(PAGE); };
  const reset = () => { setQuery(''); setCategory('all'); setAudience('all'); setState('all'); setSavedOnly(false); setLimit(PAGE); };

  const save = async id => {
    try {
      await toggleSaveScheme(id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">{t('exploreCatalogues')}</h1>
          <p className="page-description">Search {schemes.length} central and state schemes, or describe a person in your own words.</p>
        </div>
      </header>

      <section className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} color="var(--slate)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="search" className="form-input" aria-label="Search schemes" placeholder={t('searchPlaceholder')}
            value={query} onChange={e => change(setQuery)(e.target.value)} style={{ paddingLeft: '42px', height: '50px' }}
          />
        </div>
        {situation ? (
          <p style={{ fontSize: '0.85rem', marginTop: '10px' }} role="status">
            Checking for: <strong>{Object.entries(situation).map(([k, v]) => (k === 'income_annual' ? `income ${formatINR(v)} a year` : k === 'age' ? `age ${v}` : k === 'bpl_card' ? 'BPL card' : formatLabel(v))).join(', ')}</strong>. Anything else comes from your Welfare Passport.
          </p>
        ) : !query && (
          <div className="chip-row" style={{ margin: '12px 0 0' }}>
            {EXAMPLES.map(x => <button key={x} type="button" className="filter-chip" onClick={() => change(setQuery)(x)}>{x}</button>)}
          </div>
        )}
      </section>

      <div className="chip-row">
        {CATEGORIES.map(([id, key]) => (
          <button key={id} type="button" className={`filter-chip ${category === id ? 'active' : ''}`} aria-pressed={category === id} onClick={() => change(setCategory)(id)}>{t(key)}</button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '1.25rem' }}>
        <select className="form-select" aria-label="Who is it for" style={{ width: 'auto', maxWidth: '100%' }} value={audience} onChange={e => change(setAudience)(e.target.value)}>
          {AUDIENCE_LABELS.map(([id, key]) => <option key={id} value={id}>{t(key)}</option>)}
        </select>
        <select className="form-select" aria-label="State" style={{ width: 'auto', maxWidth: '100%' }} value={state} onChange={e => change(setState)(e.target.value)}>
          <option value="all">All states</option>
          {INDIAN_STATES_AND_UTS.filter(s => s !== 'All-India').map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem' }}>
          <input type="checkbox" className="form-checkbox" checked={savedOnly} onChange={e => change(setSavedOnly)(e.target.checked)} /> Saved only
        </label>
        <span className="muted" role="status" style={{ marginLeft: 'auto' }}>{loading ? 'Loading schemes…' : `${results.length} scheme${results.length === 1 ? '' : 's'}`}</span>
      </div>

      <div className="scheme-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(310px, 100%), 1fr))' }}>
        {results.slice(0, limit).map(({ scheme, result }) => {
          const status = evaluationStatus(result.status);
          const saved = savedSchemes.includes(scheme.id);
          return (
            <article key={scheme.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <span className={`badge ${status.badge}`}>{status.label}</span>
                <button type="button" onClick={() => save(scheme.id)} aria-pressed={saved} aria-label={saved ? `Remove ${scheme.official_name} from saved` : `Save ${scheme.official_name}`} style={{ background: 'none', border: 'none', padding: '4px', cursor: 'pointer', color: 'var(--seal-vermillion)' }}>
                  <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
                </button>
              </div>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: '1.05rem', marginBottom: '4px' }}>{scheme.official_name}</h2>
                <div className="muted">{scheme.government_level === 'state' ? scheme.state : 'Central'}. {scheme.ministry}</div>
                <p style={{ marginTop: '8px', fontSize: '0.9rem', fontWeight: 600, color: 'var(--ledger-green)' }}>{scheme.benefit}</p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                <Link to={`/citizen/scheme/${scheme.id}`} className="btn btn-primary btn-sm">View scheme</Link>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setExplained({ scheme, result })}>Why?</button>
                {applied.has(scheme.id) && <span className="badge badge-eligible">Applied</span>}
              </div>
            </article>
          );
        })}
      </div>

      {results.length > limit && (
        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <button type="button" className="btn btn-secondary" onClick={() => setLimit(limit + PAGE)}>Show more ({results.length - limit} left)</button>
        </div>
      )}
      {!loading && results.length === 0 && (
        <EmptyState title="No schemes found" action={<button type="button" className="btn btn-secondary btn-sm" onClick={reset}><X size={14} /> Clear filters</button>}>
          Try fewer words or a different category.
        </EmptyState>
      )}

      {explained && (
        <Modal title={explained.scheme.official_name} onClose={() => setExplained(null)} maxWidth={620}>
          <p style={{ marginBottom: '1rem' }}><span className={`badge ${evaluationStatus(explained.result.status).badge}`}>{evaluationStatus(explained.result.status).label}</span></p>
          <RuleList rules={explained.result.ruleBreakdown} />
          {explained.result.documents?.length > 0 && <h4 style={{ margin: '1.25rem 0 8px' }}>Documents</h4>}
          <div className="stack" style={{ gap: '8px' }}>
            {(explained.result.documents || []).map(d => (
              <div key={d.name} className="list-row"><span>{d.name}</span><span className={`badge ${documentStatusInfo(d.status).badge}`}>{documentStatusInfo(d.status).label}</span></div>
            ))}
          </div>
          <Link to={`/citizen/scheme/${explained.scheme.id}`} className="btn btn-primary btn-sm" style={{ marginTop: '1.25rem' }}>View scheme</Link>
        </Modal>
      )}
    </div>
  );
}
