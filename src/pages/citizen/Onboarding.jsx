import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/ToastNotification';
import { INDIAN_STATES_AND_UTS } from '../../utils/welfarePassportUtils';
import { formatINR, withDerivedFlags } from '../../utils/profileUtils';
import { forgetAnswers, readAnswers } from '../../landing/startingAnswers';

const YES_NO = [['yes', 'Yes'], ['no', 'No']];
const STEPS = [
  {
    title: 'About you',
    fields: [
      { name: 'full_name', label: 'Full name', required: true, max: 120 },
      { name: 'age', label: 'Age', type: 'number', min: 0, max: 120, required: true },
      { name: 'gender', label: 'Gender', options: [['female', 'Female'], ['male', 'Male'], ['other', 'Other']], required: true },
      { name: 'state', label: 'State or union territory', options: INDIAN_STATES_AND_UTS.filter(s => s !== 'All-India').map(s => [s, s]), required: true },
      { name: 'district', label: 'District', max: 80 },
      { name: 'pincode', label: 'PIN code', max: 6, pattern: /^[1-9]\d{5}$/, hint: 'Six digits' }
    ]
  },
  {
    title: 'Work and home',
    fields: [
      {
        name: 'occupation', label: 'Main occupation', required: true,
        options: [['farmer', 'Farmer'], ['artisan', 'Artisan or craftsperson'], ['daily_wage', 'Daily wage worker'], ['street_vendor', 'Street vendor'], ['self_employed', 'Self-employed'], ['student', 'Student'], ['salaried', 'Salaried'], ['unemployed', 'Looking for work'], ['homemaker', 'Homemaker'], ['retired', 'Retired'], ['other', 'Other']]
      },
      { name: 'income_annual', label: 'Your own income a year (₹)', type: 'number', min: 0, max: 100000000, required: true, hint: 'Enter 0 if you earn nothing. Add family income under Household.' },
      { name: 'land_ownership', label: 'Farm land you own', options: [['none', 'None'], ['below_2_acres', 'Up to 2 acres'], ['2_to_5_acres', '2 to 5 acres'], ['above_5_acres', 'More than 5 acres']] },
      { name: 'house_ownership', label: 'Your house', options: [['kuccha', 'Kuccha (temporary walls or roof)'], ['pucca', 'Pucca (permanent)'], ['rented', 'Rented'], ['none', 'No house']] },
      { name: 'area_type', label: 'Where you live', options: [['rural', 'Village'], ['semi_urban', 'Small town'], ['urban', 'City']] },
      { name: 'household_size', label: 'People in your household', type: 'number', min: 1, max: 30 }
    ]
  },
  {
    title: 'Your situation',
    fields: [
      { name: 'category', label: 'Social category', options: [['general', 'General'], ['ews', 'EWS'], ['obc', 'OBC'], ['sc', 'SC'], ['st', 'ST']] },
      { name: 'bpl_card', label: 'Do you hold a BPL ration card?', options: YES_NO },
      { name: 'bank_account', label: 'Do you have a bank account?', options: YES_NO },
      { name: 'is_student', label: 'Are you studying now?', options: YES_NO },
      { name: 'disability', label: 'Do you have a disability?', options: [['none', 'No'], ['physical', 'Physical'], ['visual', 'Visual'], ['hearing', 'Hearing'], ['intellectual', 'Intellectual'], ['multiple', 'Multiple']] },
      { name: 'is_woman_head', label: 'Is your household headed by a woman?', options: YES_NO }
    ]
  }
];
const BOOLEANS = ['bpl_card', 'bank_account', 'is_student', 'is_woman_head'];
const FIELDS = STEPS.flatMap(s => s.fields);
const toText = v => (v === true ? 'yes' : v === false ? 'no' : v ?? '');

const problemWith = (field, value) => {
  const text = String(value).trim();
  if (!text) return field.required ? 'Please fill this in.' : null;
  if (field.type === 'number') {
    const n = Number(text);
    if (!Number.isFinite(n) || n < field.min || n > field.max) return `Enter a number from ${field.min} to ${field.max.toLocaleString('en-IN')}.`;
  }
  if (field.pattern && !field.pattern.test(text)) return 'Enter a valid six-digit PIN code.';
  return null;
};

export default function CitizenOnboarding() {
  const navigate = useNavigate();
  const { profile, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [step, setStep] = useState(0);
  const [edits, setEdits] = useState({});
  const [starting] = useState(readAnswers); // given on the landing page; they only fill blanks
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const valueOf = name => {
    if (name in edits) return edits[name];
    const saved = toText(profile?.[name]);
    return saved === '' ? starting[name] ?? '' : saved; // an income of 0 is an answer
  };

  const goTo = n => { setStep(n); window.scrollTo({ top: 0 }); };

  const submit = async e => {
    e.preventDefault();
    if (saving) return;
    const found = {};
    STEPS[step].fields.forEach(f => { const p = problemWith(f, valueOf(f.name)); if (p) found[f.name] = p; });
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(`q-${first}`)?.focus();
    if (step < STEPS.length - 1) return goTo(step + 1);

    const updates = {};
    FIELDS.forEach(f => {
      const text = String(valueOf(f.name)).trim();
      if (!text && !(f.name in edits)) return; // leave unanswered questions unanswered
      updates[f.name] = text === '' ? null : f.type === 'number' ? Number(text) : BOOLEANS.includes(f.name) ? { yes: true, no: false }[text] ?? text : text;
    });

    setSaving(true);
    const result = await updateProfile(withDerivedFlags(updates), { immediate: true });
    setSaving(false);
    if (result?.success === false) return showToast(result.error || 'Your answers could not be saved.', 'error');
    forgetAnswers();
    navigate('/citizen/recommendations');
  };

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto' }}>
      <header className="page-header">
        <div>
          <h1 className="page-title">Find my benefits</h1>
          <p className="page-description">Three short steps. Leave a question empty if you are not sure.</p>
        </div>
      </header>

      <ol className="step-list">
        {STEPS.map((s, i) => (
          <li key={s.title} aria-current={i === step ? 'step' : undefined}>
            <button type="button" disabled={i >= step} onClick={() => goTo(i)}><span>{i + 1}</span> {s.title}</button>
          </li>
        ))}
      </ol>

      <form className="card" onSubmit={submit} noValidate>
        <h2 className="section-title">{STEPS[step].title}</h2>
        <div className="detail-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '4px 20px' }}>
          {STEPS[step].fields.map(f => {
            const id = `q-${f.name}`;
            const shared = {
              id, value: valueOf(f.name), 'aria-invalid': Boolean(errors[f.name]), 'aria-describedby': `${id}-note`,
              onChange: e => { setEdits({ ...edits, [f.name]: e.target.value }); setErrors({ ...errors, [f.name]: undefined }); }
            };
            return (
              <div key={f.name} className="form-group">
                <label className="form-label" htmlFor={id}>{f.label}{f.required && <span aria-hidden="true"> *</span>}</label>
                {f.options
                  ? <select {...shared} className="form-select"><option value="">{f.required ? 'Choose' : 'Not sure'}</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  : <input {...shared} type={f.type || 'text'} inputMode={f.name === 'pincode' ? 'numeric' : undefined} min={f.min} max={f.type ? f.max : undefined} maxLength={f.type ? undefined : f.max} className="form-input" />}
                <div id={`${id}-note`} className="muted" style={{ marginTop: '4px', color: errors[f.name] ? 'var(--error-red)' : undefined }}>
                  {errors[f.name] || (f.name === 'income_annual' && Number(valueOf(f.name)) > 0 ? `${formatINR(valueOf(f.name))} a year` : f.hint)}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginTop: '1rem' }}>
          {step > 0 ? <button type="button" className="btn btn-secondary" onClick={() => goTo(step - 1)}><ArrowLeft size={16} /> Back</button> : <span />}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {step < STEPS.length - 1 ? <>Continue <ArrowRight size={16} /></> : <><Search size={16} /> {saving ? 'Saving…' : 'Find my benefits'}</>}
          </button>
        </div>
      </form>
    </div>
  );
}
