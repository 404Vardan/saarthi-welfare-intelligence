import React, { useState } from 'react';
import { SampleDataNote } from '../../components/common/PageStates';
import { BLOCKER_LABELS, sampleDistricts } from '../../data/sampleDelivery';
import { readGovSettings } from '../../utils/govSettings';

const count = n => n.toLocaleString('en-IN');
const STATES = [...new Set(sampleDistricts.map(d => d.state))].sort();

export default function GovDistricts() {
  const [state, setState] = useState('All');
  const [selectedId, setSelectedId] = useState(sampleDistricts[0].id);
  const { gapAlert } = readGovSettings();

  const districts = sampleDistricts.filter(d => state === 'All' || d.state === state);
  const selected = districts.find(d => d.id === selectedId) || districts[0];

  return (
    <div>
      <div className="gov-head">
        <div>
          <h1 className="gov-page-title">Districts</h1>
          <p className="gov-page-subtitle">Compare how many eligible people are reached, and what holds the rest back.</p>
        </div>
        <select className="ops-select" aria-label="State" value={state} onChange={e => setState(e.target.value)} style={{ width: '200px' }}>
          <option value="All">All states</option>
          {STATES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <SampleDataNote />

      <div className="gov-grid-2">
        <section className="gov-card gov-table-wrap" style={{ padding: 0 }}>
          <table className="gov-table">
            <thead><tr><th>District</th><th>Eligible</th><th>Reached</th><th>Gap</th></tr></thead>
            <tbody>
              {districts.map(d => (
                <tr key={d.id} style={d.id === selected.id ? { background: 'rgba(201, 168, 86, 0.16)' } : undefined}>
                  <td>
                    <button type="button" className="gov-link-btn" aria-pressed={d.id === selected.id} onClick={() => setSelectedId(d.id)}>{d.name}</button>
                    <div className="gov-muted">{d.state}</div>
                  </td>
                  <td>{count(d.eligible)}</td>
                  <td>{count(d.reached)}</td>
                  <td className={d.gap > gapAlert ? 'gov-bad' : ''}>{d.gap}%{d.gap > gapAlert && <span className="sr-only"> above the alert level</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="gov-muted" style={{ padding: '12px 14px' }}>Gaps above {gapAlert}% are shown in red. You can change this in Settings.</p>
        </section>

        <section className="gov-card" aria-live="polite">
          <h2 className="gov-card-title">{selected.name}, {selected.state}</h2>
          <p style={{ marginBottom: '1.25rem' }}>{count(selected.unreached)} of {count(selected.eligible)} eligible people are not reached.</p>
          <h3 style={{ fontSize: '0.95rem', marginBottom: '10px' }}>What holds them back</h3>
          <div className="stack" style={{ gap: '12px', marginBottom: '1.25rem' }}>
            {BLOCKER_LABELS.map((label, i) => (
              <div key={label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}><span>{label}</span><span>{selected.blockers[i]}%</span></div>
                <div className="gov-bar"><div style={{ width: `${selected.blockers[i]}%` }} /></div>
              </div>
            ))}
          </div>
          <h3 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>Suggested action</h3>
          <p>{selected.action}</p>
        </section>
      </div>
    </div>
  );
}
