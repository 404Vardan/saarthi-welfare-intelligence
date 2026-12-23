import React, { useState } from 'react';
import { SampleDataNote } from '../../components/common/PageStates';
import { sampleDistricts } from '../../data/sampleDelivery';

// Share of the people held back by each cause that the action is assumed to win back
const ACTIONS = [
  { id: 'camps', cause: 0, recovers: 0.6, title: 'Document help camps', problem: 'Land records, income certificates or craft proofs are missing.', detail: 'Bring revenue staff and scanners to the village for a day.' },
  { id: 'alerts', cause: 1, recovers: 0.5, title: 'SMS and WhatsApp alerts', problem: 'People do not know that a scheme covers them, or that its limits changed.', detail: 'Message people when a new or changed rule matches their profile.' },
  { id: 'filing', cause: 2, recovers: 0.4, title: 'Assisted filing', problem: 'Applicants stop at e-KYC or when linking a bank account.', detail: 'Offer help desks at Common Service Centres.' },
  { id: 'backlog', cause: 3, recovers: 0.5, title: 'Backlog drive', problem: 'Approved cases wait for an office or a payment.', detail: 'Clear pending cases in weekly batches.' }
];

export default function GovGapAnalysis() {
  const [districtId, setDistrictId] = useState('varanasi');
  const [active, setActive] = useState([]);
  const district = sampleDistricts.find(d => d.id === districtId);
  const gain = a => Math.round(district.unreached * (district.blockers[a.cause] / 100) * a.recovers);
  const gained = ACTIONS.filter(a => active.includes(a.id)).reduce((sum, a) => sum + gain(a), 0);
  const toggle = id => setActive(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  return (
    <div>
      <div className="gov-head">
        <div>
          <h1 className="gov-page-title">Gap analysis</h1>
          <p className="gov-page-subtitle">See why eligible people miss out, and what each action might recover.</p>
        </div>
        <select className="ops-select" aria-label="District" value={districtId} onChange={e => setDistrictId(e.target.value)} style={{ width: '200px' }}>
          {sampleDistricts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <SampleDataNote>Sample data with assumed recovery rates. Do not use it for planning.</SampleDataNote>

      <section className="gov-card" style={{ marginBottom: '1.5rem' }} aria-live="polite">
        <h2 className="gov-card-title">{district.name}: {(district.unreached - gained).toLocaleString('en-IN')} people not reached</h2>
        <p>{active.length
          ? `${gained.toLocaleString('en-IN')} fewer than today, which closes ${((gained / district.unreached) * 100).toFixed(1)}% of the gap.`
          : 'Select an action below to see its effect.'}</p>
      </section>

      <div className="gov-actions">
        {ACTIONS.map(a => {
          const on = active.includes(a.id);
          return (
            <button key={a.id} type="button" className="gov-card gov-action" aria-pressed={on} onClick={() => toggle(a.id)}>
              <strong>{a.title}</strong>
              <span>{a.problem}</span>
              <span>{a.detail}</span>
              <span className="gov-muted">Causes {district.blockers[a.cause]}% of the gap. Could reach {gain(a).toLocaleString('en-IN')} people.</span>
              <span className="gov-action-state">{on ? 'Included' : 'Include'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
