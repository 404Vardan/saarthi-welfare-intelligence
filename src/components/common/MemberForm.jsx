import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from './ToastNotification';

const EMPTY = { name: '', relation: 'spouse', age: '', gender: '', occupation: '', income_annual: '' };
const RELATIONS = [['spouse', 'Spouse'], ['child', 'Child'], ['parent', 'Parent'], ['sibling', 'Sibling'], ['other', 'Other']];
const GENDERS = [['', 'Not provided'], ['female', 'Female'], ['male', 'Male'], ['other', 'Other']];
const OCCUPATIONS = [
  ['', 'Not provided'], ['student', 'Student'], ['farmer', 'Farmer'], ['homemaker', 'Homemaker'], ['retired', 'Retired'], ['artisan', 'Artisan'],
  ['daily_wage', 'Daily wage worker'], ['street_vendor', 'Street vendor'], ['self_employed', 'Self-employed'], ['salaried', 'Salaried'], ['unemployed', 'Unemployed'], ['other', 'Other']
];

export default function MemberForm({ onDone }) {
  const { addHouseholdMember } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const bind = field => ({ id: `member-${field}`, value: form[field], onChange: e => setForm({ ...form, [field]: e.target.value }) });

  const submit = async e => {
    e.preventDefault();
    if (saving || !form.name.trim()) return;
    setSaving(true);
    try {
      await addHouseholdMember(form);
      showToast(`${form.name.trim()} was added.`, 'success');
      onDone();
    } catch (err) {
      showToast(err.message, 'error');
      setSaving(false);
    }
  };

  const select = (field, label, options) => (
    <div className="form-group">
      <label className="form-label" htmlFor={`member-${field}`}>{label}</label>
      <select {...bind(field)} className="form-select">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </div>
  );

  return (
    <form onSubmit={submit} className="card">
      <h2 className="section-title">Add a family member</h2>
      <div className="detail-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="member-name">Full name</label>
          <input {...bind('name')} className="form-input" required autoFocus maxLength={120} />
        </div>
        {select('relation', 'Relationship to you', RELATIONS)}
        <div className="form-group">
          <label className="form-label" htmlFor="member-age">Age</label>
          <input {...bind('age')} type="number" min="0" max="120" className="form-input" required />
        </div>
        {select('gender', 'Gender', GENDERS)}
        {select('occupation', 'Occupation', OCCUPATIONS)}
        <div className="form-group">
          <label className="form-label" htmlFor="member-income_annual">Their income a year (₹)</label>
          <input {...bind('income_annual')} type="number" min="0" className="form-input" placeholder="0 if none" />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving…' : 'Add member'}</button>
      </div>
    </form>
  );
}
