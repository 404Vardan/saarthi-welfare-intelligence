import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Play, ShieldCheck } from 'lucide-react';
import { SchemesData, parseRules } from '../../api/schemesData';
import { AuditAPI } from '../../api/auditApi';
import { EligibilityEngine } from '../../engine/eligibilityEngine';
import { useSchemes } from '../../context/SchemeContext';
import { useToast } from '../../components/common/ToastNotification';
import { INDIAN_STATES_AND_UTS } from '../../utils/welfarePassportUtils';
import { formatLabel } from '../../utils/profileUtils';
import { evaluationStatus } from '../../utils/citizenStatus';
import RuleList from '../../components/common/RuleList';

const STEPS = ['Details', 'Rules and proofs', 'Test and publish'];
const TYPES = ['direct_benefit', 'pension', 'scholarship', 'subsidy', 'insurance', 'loan', 'in_kind', 'service'];
const OCCUPATIONS = ['farmer', 'salaried', 'self_employed', 'student', 'unemployed', 'retired', 'artisan', 'daily_wage', 'street_vendor', 'homemaker'];
const LAND = ['none', 'below_2_acres', '2_to_5_acres', 'above_5_acres'];
const EXAMPLE_RULES = JSON.stringify({ income_limit: 250000, income_type: 'household', occupation: ['farmer'], min_age: 18 }, null, 2);

function Field({ label, id, wide, children }) {
  return (
    <div className="form-group" style={{ gridColumn: wide ? '1 / -1' : undefined, marginBottom: 0 }}>
      <label className="form-label" htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

export default function OpsAddScheme() {
  const navigate = useNavigate();
  const { schemes, refreshSchemes } = useSchemes();
  const { showToast } = useToast();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    scheme_code: '', short_name: '', official_name: '', ministry: '', category: 'agriculture', type: 'direct_benefit',
    government_level: 'central', state: 'All-India', benefit: '', benefit_amount: '', description: '',
    documents: 'Aadhaar Card, Bank Passbook', official_url: '', rulesJson: EXAMPLE_RULES
  });
  const [person, setPerson] = useState({ age: 40, occupation: 'farmer', income_annual: 180000, land_ownership: 'below_2_acres', state: 'Gujarat' });
  const categories = [...new Set(schemes.map(s => s.category).filter(Boolean))].sort();

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }));
  const bind = field => ({ id: `scheme-${field}`, value: form[field], onChange: e => set(field, e.target.value) });

  const parsed = parseRules(form.rulesJson);
  const normalise = v => v.toLowerCase().replace(/[^a-z0-9]/g, '');
  const codeTaken = form.scheme_code.trim() && schemes.some(s => normalise(s.scheme_code || '') === normalise(form.scheme_code));

  const problems = [
    !form.scheme_code.trim() ? 'Enter a scheme code.'
      : codeTaken ? `The code ${form.scheme_code.trim().toUpperCase()} is already in the registry.`
        : !form.official_name.trim() ? 'Enter the official title.'
          : !form.ministry.trim() ? 'Enter the ministry or department.'
            : !form.benefit.trim() ? 'Describe the benefit.'
              : null,
    parsed.error || (parsed.ast.rules.length === 0 ? 'Add at least one rule.' : null),
    !/^https?:\/\/\S+\.\S+/.test(form.official_url.trim()) ? 'Enter the official web address, starting with https://.' : null
  ];
  const firstProblem = problems.findIndex(Boolean);

  const draft = {
    ...form,
    scheme_code: form.scheme_code.trim().toUpperCase(),
    official_name: form.official_name.trim(),
    name: form.official_name.trim(),
    short_name: form.short_name.trim() || form.scheme_code.trim().toUpperCase(),
    ministry: form.ministry.trim(),
    department: form.ministry.trim(),
    benefit_amount: form.benefit_amount.trim() || form.benefit.trim(),
    documents: form.documents.split(',').map(d => d.trim()).filter(Boolean),
    official_url: form.official_url.trim(),
    ast_rules: parsed.ast,
    rules: {},
    rule_version: 'v1.0'
  };
  delete draft.rulesJson;

  const result = step === 2 && parsed.ast ? EligibilityEngine.evaluateScheme({ id: 'test', bank_account: true, ...person }, [], { id: 'draft', ...draft }, []) : null;

  const handleSubmit = async e => {
    e.preventDefault();
    // Enter inside an earlier step moves on instead of publishing
    if (step < 2) {
      if (problems[step]) showToast(problems[step], 'warning');
      else setStep(step + 1);
      return;
    }
    if (firstProblem >= 0) {
      setStep(firstProblem);
      showToast(problems[firstProblem], 'warning');
      return;
    }
    setSaving(true);
    try {
      const saved = await SchemesData.addScheme(draft);
      await AuditAPI.log('PUBLISH_SCHEME', 'schemes', saved.scheme_code, { title: saved.official_name, source: saved.official_url });
      await refreshSchemes();
      showToast(`${saved.scheme_code} is published.`, 'success');
      navigate(`/operations/scheme/${saved.id}`);
    } catch (err) {
      showToast(`The scheme was not published: ${err.message}`, 'error');
      setSaving(false);
    }
  };

  const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '16px' };

  return (
    <div>
      <header className="ops-page-header">
        <h1 className="ops-page-title">Add Scheme</h1>
        <p className="ops-page-subtitle">Describe the scheme, write its rules, test them on a person, then publish.</p>
      </header>

      <div className="ops-tabs">
        {STEPS.map((label, i) => {
          const locked = firstProblem >= 0 && i > firstProblem;
          return (
            <button key={label} type="button" className={`ops-tab ${step === i ? 'active' : ''}`} aria-current={step === i ? 'step' : undefined} disabled={locked && i > step} style={locked && i > step ? { opacity: 0.5, cursor: 'not-allowed' } : undefined} onClick={() => setStep(i)}>
              {i + 1}. {label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="card" noValidate>
        {step === 0 && (
          <div style={grid}>
            <Field label="Scheme code" id="scheme-scheme_code"><input {...bind('scheme_code')} className="form-input" placeholder="PM-KISAN" /></Field>
            <Field label="Short name" id="scheme-short_name"><input {...bind('short_name')} className="form-input" placeholder="Optional" /></Field>
            <Field label="Official title" id="scheme-official_name" wide><input {...bind('official_name')} className="form-input" /></Field>
            <Field label="Ministry or department" id="scheme-ministry"><input {...bind('ministry')} className="form-input" /></Field>
            <Field label="Category" id="scheme-category">
              <select {...bind('category')} className="form-select">{categories.map(c => <option key={c} value={c}>{formatLabel(c)}</option>)}</select>
            </Field>
            <Field label="Run by" id="scheme-government_level">
              <select id="scheme-government_level" className="form-select" value={form.government_level} onChange={e => setForm(p => ({ ...p, government_level: e.target.value, state: e.target.value === 'state' ? 'Gujarat' : 'All-India' }))}>
                <option value="central">Central government</option>
                <option value="state">State government</option>
              </select>
            </Field>
            <Field label="Available in" id="scheme-state">
              <select {...bind('state')} className="form-select">
                {INDIAN_STATES_AND_UTS.filter(s => form.government_level === 'central' || s !== 'All-India').map(s => <option key={s} value={s}>{s === 'All-India' ? 'All India' : s}</option>)}
              </select>
            </Field>
            <Field label="Benefit" id="scheme-benefit"><input {...bind('benefit')} className="form-input" placeholder="₹6,000 / year in 3 instalments" /></Field>
            <Field label="Amount" id="scheme-benefit_amount"><input {...bind('benefit_amount')} className="form-input" placeholder="₹6,000" /></Field>
            <Field label="Kind of benefit" id="scheme-type">
              <select {...bind('type')} className="form-select">{TYPES.map(t => <option key={t} value={t}>{formatLabel(t)}</option>)}</select>
            </Field>
            <Field label="Description" id="scheme-description" wide><textarea {...bind('description')} className="form-input" rows={3} /></Field>
          </div>
        )}

        {step === 1 && (
          <div style={{ display: 'grid', gap: '16px' }}>
            <Field label="Rules (JSON)" id="scheme-rulesJson">
              <textarea {...bind('rulesJson')} className="form-input" spellCheck={false} style={{ minHeight: '260px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }} />
              <p role="status" style={{ fontSize: '0.8rem', marginTop: '6px', color: problems[1] ? 'var(--seal-vermillion)' : 'var(--slate)' }}>{problems[1] || 'Rules are valid.'}</p>
            </Field>
            <Field label="Required documents, separated by commas" id="scheme-documents"><input {...bind('documents')} className="form-input" /></Field>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'grid', gap: '20px' }}>
            <div>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '1.05rem' }}><Play size={15} /> Test on a person</h3>
              <div style={{ ...grid, gridTemplateColumns: 'repeat(auto-fit, minmax(min(160px, 100%), 1fr))' }}>
                <Field label="Age" id="test-age"><input id="test-age" type="number" min="0" max="120" className="form-input" value={person.age} onChange={e => setPerson({ ...person, age: e.target.value })} /></Field>
                <Field label="Income (₹ / year)" id="test-income"><input id="test-income" type="number" min="0" className="form-input" value={person.income_annual} onChange={e => setPerson({ ...person, income_annual: e.target.value })} /></Field>
                <Field label="Occupation" id="test-occupation"><select id="test-occupation" className="form-select" value={person.occupation} onChange={e => setPerson({ ...person, occupation: e.target.value })}>{OCCUPATIONS.map(o => <option key={o} value={o}>{formatLabel(o)}</option>)}</select></Field>
                <Field label="Land" id="test-land"><select id="test-land" className="form-select" value={person.land_ownership} onChange={e => setPerson({ ...person, land_ownership: e.target.value })}>{LAND.map(o => <option key={o} value={o}>{formatLabel(o)}</option>)}</select></Field>
                <Field label="State" id="test-state"><select id="test-state" className="form-select" value={person.state} onChange={e => setPerson({ ...person, state: e.target.value })}>{INDIAN_STATES_AND_UTS.slice(1).map(o => <option key={o}>{o}</option>)}</select></Field>
              </div>
              {result && (
                <div role="status" style={{ marginTop: '14px', padding: '14px', background: 'var(--paper)', border: '1px solid var(--border)', borderRadius: '4px' }}>
                  <span className={`badge ${evaluationStatus(result.status).badge}`}>{evaluationStatus(result.status).label}</span>
                  <div style={{ marginTop: '10px' }}><RuleList rules={result.ruleBreakdown} /></div>
                </div>
              )}
            </div>
            <Field label="Official web address" id="scheme-official_url"><input {...bind('official_url')} type="url" className="form-input" placeholder="https://" /></Field>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginTop: '1.5rem' }}>
          {step > 0 ? <button type="button" className="btn btn-secondary" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</button> : <span />}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {step < 2 ? <>Continue <ArrowRight size={16} /></> : <><ShieldCheck size={16} /> {saving ? 'Publishing…' : 'Publish scheme'}</>}
          </button>
        </div>
      </form>
    </div>
  );
}
