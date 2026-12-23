import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../components/common/ToastNotification';
import MemberForm from '../../components/common/MemberForm';
import { INDIAN_STATES_AND_UTS, analyzeMissingSchemeAttributes, calculatePassportCompleteness } from '../../utils/welfarePassportUtils';
import { formatINR, formatLabel, householdIncome, withDerivedFlags } from '../../utils/profileUtils';

const YES_NO = [['yes', 'Yes'], ['no', 'No']];
const NOT_SURE = [['not_sure', 'optNotSure']];
const PRIVATE = [['prefer_not_to_say', 'optPreferNotToSay']];
const YES_NO_UNSURE = [...YES_NO, ...NOT_SURE];
const BOOLEANS = ['bpl_card', 'bank_account', 'is_student', 'is_woman_head', 'is_artisan'];

const farms = p => p?.is_farmer_involved === 'yes' || (p?.occupation === 'farmer' && p?.is_farmer_involved !== 'no');
const hasDisability = p => p?.disability && !['none', 'not_sure', 'prefer_not_to_say'].includes(p.disability);

// An option label that is a key in the translation file is translated; anything else is shown as written
const SECTIONS = [
  {
    id: 'basic', title: 'secBasicIdentity',
    fields: [
      { name: 'full_name', label: 'Full name', max: 120 },
      { name: 'age', label: 'Age', type: 'number', min: 0, max: 120 },
      { name: 'gender', label: 'Gender', options: [['female', 'Female'], ['male', 'Male'], ['other', 'Other']] },
      { name: 'marital_status', label: 'Marital status', options: [['unmarried', 'Unmarried'], ['married', 'Married'], ['widowed', 'Widowed'], ['divorced_separated', 'Divorced or separated'], ...PRIVATE] },
      { name: 'state', label: 'State or union territory', options: INDIAN_STATES_AND_UTS.filter(s => s !== 'All-India').map(s => [s, s]) },
      { name: 'district', label: 'District', max: 80 },
      { name: 'taluka_block', label: 'Taluka, tehsil or block', max: 80 },
      { name: 'pincode', label: 'PIN code', max: 6 },
      { name: 'area_type', label: 'Where you live', options: [['rural', 'Village'], ['semi_urban', 'Small town'], ['urban', 'City']] }
    ]
  },
  {
    id: 'economic', title: 'secEconomic', note: 'Leave income empty if you do not know it. Enter 0 only if you earn nothing.',
    fields: [
      { name: 'occupation', label: 'Main occupation', options: [['farmer', 'Farmer'], ['artisan', 'Artisan or craftsperson'], ['daily_wage', 'Daily wage worker'], ['street_vendor', 'Street vendor'], ['self_employed', 'Self-employed'], ['salaried', 'Salaried'], ['student', 'Student'], ['homemaker', 'Homemaker'], ['unemployed', 'Looking for work'], ['retired', 'Retired'], ['other', 'Other']] },
      { name: 'income_annual', label: 'Your own income a year (₹)', type: 'number', min: 0 },
      { name: 'employment_sector', label: 'Employment sector', options: [['unorganized', 'Informal or unorganised'], ['formal_private', 'Private company'], ['government', 'Government'], ['self_employed', 'Self-employed']] },
      { name: 'bpl_card', label: 'Do you hold a BPL ration card?', options: YES_NO_UNSURE },
      { name: 'ration_card_type', label: 'Ration card type', options: [['none', 'No ration card'], ['aay', 'Antyodaya (AAY)'], ['phh', 'Priority household (PHH)'], ['nphh', 'Non-priority household (NPHH)'], ...NOT_SURE] }
    ]
  },
  {
    id: 'social', title: 'secSocialCommunity',
    fields: [
      { name: 'category', label: 'Social category', options: [['general', 'General'], ['obc', 'OBC'], ['sc', 'SC'], ['st', 'ST'], ['ews', 'EWS']] },
      { name: 'minority_status', label: 'Do you belong to a notified minority?', options: [...YES_NO_UNSURE, ...PRIVATE] },
      { name: 'disability', label: 'Disability', options: [['none', 'None'], ['physical', 'Physical'], ['visual', 'Visual'], ['hearing', 'Hearing or speech'], ['intellectual', 'Intellectual'], ['multiple', 'Multiple'], ...NOT_SURE, ...PRIVATE] },
      { name: 'disability_percentage', label: 'Disability percentage on your certificate', type: 'number', min: 0, max: 100, when: hasDisability }
    ]
  },
  {
    id: 'household', title: 'secHousehold',
    fields: [
      { name: 'household_size', label: 'People in your household', type: 'number', min: 1, max: 30 },
      { name: 'is_woman_head', label: 'Is your household headed by a woman?', options: YES_NO }
    ]
  },
  {
    id: 'agriculture', title: 'secAgriculture',
    fields: [
      { name: 'is_farmer_involved', label: 'Does your household farm?', options: YES_NO_UNSURE },
      { name: 'land_ownership', label: 'Farm land you own', options: [['none', 'None'], ['below_2_acres', 'Up to 2 acres'], ['2_to_5_acres', '2 to 5 acres'], ['above_5_acres', 'More than 5 acres'], ...NOT_SURE] },
      { name: 'land_holding_acres', label: 'Exact land in acres', type: 'number', min: 0, step: '0.1', when: farms },
      { name: 'farmer_type', label: 'Kind of farmer', when: farms, options: [['marginal', 'Marginal (under 1 hectare)'], ['small', 'Small (1 to 2 hectares)'], ['medium_large', 'Medium or large (over 2 hectares)'], ['tenant', 'Tenant or sharecropper'], ['labourer', 'Farm labourer'], ...NOT_SURE] },
      { name: 'irrigation_type', label: 'Irrigation', when: farms, options: [['irrigated', 'Irrigated'], ['partially_irrigated', 'Partly irrigated'], ['non_irrigated', 'Rainfed'], ...NOT_SURE] },
      { name: 'crop_category', label: 'Main crops', when: farms, options: [['kharif', 'Kharif grains'], ['rabi', 'Rabi grains, pulses or oilseeds'], ['horticulture', 'Fruit and vegetables'], ['commercial', 'Cash crops'], ['mixed', 'Mixed']] },
      { name: 'owns_livestock', label: 'Do you keep livestock?', when: farms, options: YES_NO_UNSURE }
    ]
  },
  {
    id: 'education', title: 'secEducation',
    fields: [
      { name: 'education', label: 'Highest education completed', options: [['none', 'No schooling'], ['primary', 'Class 1 to 5'], ['secondary', 'Class 6 to 10'], ['higher_secondary', 'Class 11 to 12'], ['diploma', 'Diploma or ITI'], ['graduate', 'Graduate'], ['post_graduate', 'Postgraduate or above']] },
      { name: 'is_student', label: 'Are you studying now?', options: YES_NO },
      { name: 'institution_type', label: 'Institution', when: p => p?.is_student === true, options: [['government', 'Government'], ['aided', 'Government-aided'], ['private', 'Private']] },
      { name: 'is_first_generation_learner', label: 'First in your family to attend college?', when: p => p?.is_student === true, options: YES_NO_UNSURE }
    ]
  },
  {
    id: 'employment', title: 'secEmployment',
    fields: [
      { name: 'eshram_registered', label: 'Registered on e-Shram?', options: YES_NO_UNSURE },
      { name: 'has_labour_card', label: 'Do you hold a construction worker (BOCW) card?', options: YES_NO_UNSURE },
      { name: 'has_vocational_training', label: 'Do you want skill training?', options: YES_NO_UNSURE },
      { name: 'is_artisan', label: 'Do you practise a traditional craft?', options: YES_NO }
    ]
  },
  {
    id: 'housing', title: 'secHousing',
    fields: [
      { name: 'house_ownership', label: 'Your house', options: [['kuccha', 'Kuccha (temporary walls or roof)'], ['semi_pucca', 'Semi-pucca'], ['pucca', 'Pucca (permanent)'], ['rented', 'Rented'], ['none', 'No house']] },
      { name: 'has_lpg_connection', label: 'LPG connection', options: YES_NO_UNSURE },
      { name: 'has_electricity', label: 'Electricity connection', options: YES_NO_UNSURE },
      { name: 'has_toilet', label: 'Toilet at home', options: YES_NO_UNSURE }
    ]
  },
  {
    id: 'health', title: 'secHealth', note: 'Saarthi never asks for medical records.',
    fields: [
      { name: 'has_pmjay_or_state_cover', label: 'Do you have Ayushman Bharat or state health cover?', options: YES_NO_UNSURE },
      { name: 'is_pregnant_or_lactating', label: 'Are you pregnant or nursing a baby?', when: p => p?.gender !== 'male', options: [...YES_NO, ...PRIVATE] }
    ]
  },
  {
    id: 'financial', title: 'secFinancial', note: 'Saarthi never asks for account numbers, PINs, OTPs or passwords.',
    fields: [
      { name: 'bank_account', label: 'Do you have a bank account?', options: YES_NO },
      { name: 'jan_dhan_account', label: 'Is it a Jan Dhan account?', options: YES_NO_UNSURE },
      { name: 'has_pension_enrolment', label: 'Do you receive or pay into a pension?', options: YES_NO_UNSURE }
    ]
  },
  { id: 'benefits', title: 'secExistingBenefits', fields: [] }
];

const toText = v => (v === true ? 'yes' : v === false ? 'no' : v ?? '');
const SAVE_TEXT = { saving: 'Saving…', pending: 'Saving…', saved: 'All changes saved', error: 'Not saved' };

export default function CitizenProfile() {
  const { profile, profileSave, household, updateProfile, removeHouseholdMember, evaluations, schemes } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [open, setOpen] = useState('basic');
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');

  const completeness = useMemo(() => calculatePassportCompleteness(profile), [profile]);
  const questions = useMemo(() => analyzeMissingSchemeAttributes(evaluations, profile).slice(0, 4), [evaluations, profile]);
  const received = Array.isArray(profile?.existing_benefits) ? profile.existing_benefits : [];
  const isReceived = s => received.includes(s.scheme_code) || received.includes(s.id);

  const set = (field, text) => {
    let value = text === '' ? null : text;
    if (field.type === 'number' && value !== null) value = Number(value);
    if (BOOLEANS.includes(field.name)) value = { yes: true, no: false }[text] ?? value;
    updateProfile(withDerivedFlags({ [field.name]: value }));
  };

  const goTo = section => {
    setOpen(section);
    requestAnimationFrame(() => document.getElementById(`section-${section}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };

  const toggleBenefit = scheme => updateProfile({
    existing_benefits: isReceived(scheme) ? received.filter(k => k !== scheme.scheme_code && k !== scheme.id) : [...received, scheme.scheme_code || scheme.id]
  });

  const removeMember = async member => {
    if (!window.confirm(`Remove ${member.name} from your household?`)) return;
    try {
      await removeHouseholdMember(member.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const q = search.toLowerCase().trim();
  const catalogue = schemes
    .filter(s => (q ? `${s.official_name} ${s.scheme_code} ${s.short_name}`.toLowerCase().includes(q) : isReceived(s)))
    .slice(0, 12);

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      <header className="page-header">
        <div>
          <h1 className="page-title">{t('welfarePassport')}</h1>
          <p className="page-description">Your answers decide which schemes match. Changes save as you go.</p>
        </div>
        <span className="muted" role="status">{SAVE_TEXT[profileSave?.status] || ''}</span>
      </header>
      {profileSave?.status === 'error' && <div className="error-note" role="alert">{profileSave.error || 'Your changes could not be saved.'}</div>}

      <section className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
          <h2 className="section-title" style={{ marginBottom: '8px' }}>{t('passportCompleteness')}</h2>
          <strong>{completeness.percentage}%</strong>
        </div>
        <div role="progressbar" aria-valuenow={completeness.percentage} aria-valuemin={0} aria-valuemax={100} aria-label={t('passportCompleteness')} style={{ height: '8px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden', marginBottom: '8px' }}>
          <div style={{ width: `${completeness.percentage}%`, height: '100%', background: 'var(--ledger-green)' }} />
        </div>
        <p className="muted">{completeness.summary}</p>
        {questions.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <h3 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Answers that settle the most schemes</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {questions.map(item => (
                <button key={item.ruleLabel} type="button" className="btn btn-secondary btn-sm" onClick={() => goTo(item.section)}>{item.ruleLabel} ({item.schemesCount})</button>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="stack">
        {SECTIONS.map(section => {
          const expanded = open === section.id;
          const visible = section.fields.filter(f => !f.when || f.when(profile));
          const unanswered = visible.filter(f => toText(profile?.[f.name]) === '').length;
          return (
            <section key={section.id} id={`section-${section.id}`} className="card accordion">
              <h2>
                <button type="button" className="accordion-toggle" aria-expanded={expanded} aria-controls={`body-${section.id}`} onClick={() => setOpen(expanded ? null : section.id)}>
                  {t(section.title)}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    {section.id === 'benefits' ? `${received.length} marked` : unanswered ? `${unanswered} unanswered` : 'Complete'}
                  </span>
                  {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </h2>
              {expanded && (
                <div className="accordion-body" id={`body-${section.id}`}>
                  {section.note && <p className="muted" style={{ marginBottom: '1rem' }}>{section.note}</p>}
                  {visible.length > 0 && (
                    <div className="profile-form">
                      {visible.map(f => {
                        const shared = { id: `p-${f.name}`, value: toText(profile?.[f.name]), onChange: e => set(f, e.target.value) };
                        const known = !f.options || shared.value === '' || f.options.some(([v]) => v === shared.value);
                        return (
                          <div key={f.name} className="form-group">
                            <label className="form-label" htmlFor={shared.id}>{f.label}</label>
                            {f.options ? (
                              <select {...shared} className="form-select">
                                <option value="">{t('optNotProvided')}</option>
                                {f.options.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
                                {!known && <option value={shared.value}>{formatLabel(shared.value)}</option>}
                              </select>
                            ) : (
                              <input {...shared} type={f.type || 'text'} min={f.min} max={f.type ? f.max : undefined} step={f.step} maxLength={f.type ? undefined : f.max} inputMode={f.name === 'pincode' ? 'numeric' : undefined} className="form-input" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {section.id === 'economic' && (
                    <p className="muted">Household income: <strong>{formatINR(householdIncome(profile, household))}</strong>. This adds your income to that of the people under Household.</p>
                  )}

                  {section.id === 'household' && (
                    <div className="stack">
                      {household.map(m => (
                        <div key={m.id} className="list-row">
                          <div><strong>{m.name}</strong><div className="muted">{[formatLabel(m.relation), m.age != null && `${m.age} years`, m.occupation && formatLabel(m.occupation)].filter(Boolean).join(', ')}</div></div>
                          <button type="button" className="btn btn-secondary btn-sm" aria-label={`Remove ${m.name}`} onClick={() => removeMember(m)}><Trash2 size={14} /></button>
                        </div>
                      ))}
                      {adding
                        ? <MemberForm onDone={() => setAdding(false)} />
                        : <div><button type="button" className="btn btn-secondary btn-sm" onClick={() => setAdding(true)}>Add family member</button></div>}
                    </div>
                  )}

                  {section.id === 'benefits' && (
                    <>
                      <p className="muted" style={{ marginBottom: '1rem' }}>Mark the schemes you already receive, so Saarthi does not suggest them again.</p>
                      <input type="search" className="form-input" aria-label="Search schemes" placeholder="Search by name, such as PM-KISAN" value={search} onChange={e => setSearch(e.target.value)} />
                      <div className="stack" style={{ marginTop: '1rem', gap: '8px' }}>
                        {catalogue.map(s => (
                          <label key={s.id} className="list-row" style={{ cursor: 'pointer' }}>
                            <span>{s.official_name}</span>
                            <input type="checkbox" className="form-checkbox" checked={isReceived(s)} onChange={() => toggleBenefit(s)} />
                          </label>
                        ))}
                        {q && catalogue.length === 0 && <p>No scheme matches.</p>}
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
      <div style={{ marginTop: '1.5rem' }}><Link to="/citizen/recommendations" className="btn btn-primary">See my recommendations</Link></div>
    </div>
  );
}
