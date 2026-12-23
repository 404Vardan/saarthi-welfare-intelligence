import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { SampleDataNote } from '../../components/common/PageStates';
import { POLICY_BASELINE, signed, signedCrore, simulatePolicy } from '../../utils/policyModel';
import { readJson, writeJson } from '../../utils/session';

const KEY = 'saarthi_policy_scenarios';
const rupees = n => `₹${n.toLocaleString('en-IN')}`;

export default function GovPolicyLab() {
  const [inputs, setInputs] = useState(POLICY_BASELINE);
  const [name, setName] = useState('');
  const [scenarios, setScenarios] = useState(() => {
    const saved = readJson(KEY);
    return Array.isArray(saved) ? saved : [];
  });
  const change = updates => setInputs(prev => ({ ...prev, ...updates }));
  const result = simulatePolicy(inputs);
  const baseline = simulatePolicy(POLICY_BASELINE);
  const rows = [{ id: 'baseline', name: 'Current rules', ...POLICY_BASELINE }, ...scenarios];

  const store = next => {
    setScenarios(next);
    writeJson(KEY, next);
  };
  const save = e => {
    e.preventDefault();
    if (!name.trim()) return;
    store([...scenarios, { id: `s-${Date.now()}`, name: name.trim(), ...inputs }]);
    setName('');
  };

  return (
    <div>
      <div className="gov-head">
        <div>
          <h1 className="gov-page-title">Policy lab</h1>
          <p className="gov-page-subtitle">Change the rules of a ₹6,000 a year farm income scheme and see who gains and what it costs.</p>
        </div>
        <button type="button" className="ops-btn ops-btn-ghost ops-btn-sm" onClick={() => setInputs(POLICY_BASELINE)}>Reset to current rules</button>
      </div>
      <SampleDataNote>A simple model of one invented district. Do not use it for real budgets.</SampleDataNote>

      <div className="gov-grid-2">
        <section className="gov-card">
          <h2 className="gov-card-title">Rules</h2>
          <label className="gov-slider">
            <span>Income limit a year <strong>{rupees(inputs.incomeLimit)}</strong></span>
            <input type="range" className="slider-control" min="100000" max="500000" step="25000" value={inputs.incomeLimit} onChange={e => change({ incomeLimit: Number(e.target.value) })} />
          </label>
          <label className="gov-slider">
            <span>Most land allowed <strong>{inputs.landCap} {inputs.landCap === 1 ? 'acre' : 'acres'}</strong></span>
            <input type="range" className="slider-control" min="1" max="15" value={inputs.landCap} onChange={e => change({ landCap: Number(e.target.value) })} />
          </label>
          <label style={{ display: 'flex', gap: '10px', alignItems: 'center', cursor: 'pointer' }}>
            <input type="checkbox" className="form-checkbox" checked={inputs.includeTenants} onChange={e => change({ includeTenants: e.target.checked })} />
            Include tenant farmers
          </label>
          <form onSubmit={save} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '1.5rem' }}>
            <input className="ops-input" aria-label="Scenario name" placeholder="Name this scenario" maxLength={60} value={name} onChange={e => setName(e.target.value)} style={{ flex: '1 1 180px' }} />
            <button type="submit" className="ops-btn ops-btn-primary" disabled={!name.trim()}>Save scenario</button>
          </form>
        </section>

        <section className="gov-card" aria-live="polite">
          <h2 className="gov-card-title">Effect</h2>
          <div className="gov-kpi-strip" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            <div><div className="gov-muted">Eligible people</div><div className="gov-figure">{result.eligible.toLocaleString('en-IN')}</div><div className="gov-muted">Now {baseline.eligible.toLocaleString('en-IN')}</div></div>
            <div><div className="gov-muted">Cost a year</div><div className="gov-figure">₹{result.cost.toFixed(1)} Cr</div><div className="gov-muted">Now ₹{baseline.cost.toFixed(1)} Cr</div></div>
          </div>
          <p>{result.change === 0
            ? 'These settings give the same result as the current rules.'
            : `${Math.abs(result.change).toLocaleString('en-IN')} ${result.change > 0 ? 'more' : 'fewer'} people would qualify (${signed(result.changePct, 1)}%). The yearly cost would change by ${signedCrore(result.costChange)}.`}</p>
        </section>
      </div>

      <section className="gov-card gov-table-wrap">
        <h2 className="gov-card-title">Saved scenarios</h2>
        <table className="gov-table" style={{ minWidth: '640px' }}>
          <thead><tr><th>Scenario</th><th>Income limit</th><th>Land</th><th>Tenants</th><th>Eligible</th><th>Cost a year</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {rows.map(s => {
              const r = simulatePolicy(s);
              return (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{rupees(s.incomeLimit)}</td>
                  <td>{s.landCap} acres</td>
                  <td>{s.includeTenants ? 'Yes' : 'No'}</td>
                  <td>{r.eligible.toLocaleString('en-IN')}</td>
                  <td>₹{r.cost.toFixed(1)} Cr</td>
                  <td>{s.id !== 'baseline' && <button type="button" className="ops-btn ops-btn-ghost ops-btn-sm" aria-label={`Delete ${s.name}`} onClick={() => store(scenarios.filter(x => x.id !== s.id))}><Trash2 size={14} /></button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="gov-muted" style={{ marginTop: '10px' }}>Scenarios are kept in this browser only.</p>
      </section>
    </div>
  );
}
