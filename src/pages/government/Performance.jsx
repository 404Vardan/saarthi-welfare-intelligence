import React, { useState } from 'react';
import { EmptyState, SampleDataNote } from '../../components/common/PageStates';
import { samplePerformance } from '../../data/sampleDelivery';
import { formatLabel } from '../../utils/profileUtils';

const CATEGORIES = ['all', ...new Set(samplePerformance.map(s => s.category))];
const crore = n => `₹${n.toLocaleString('en-IN')} Cr`;

export default function GovPerformance() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const q = search.toLowerCase().trim();
  const rows = samplePerformance.filter(s =>
    (category === 'all' || s.category === category) && `${s.name} ${s.code} ${s.ministry}`.toLowerCase().includes(q));

  const sum = key => rows.reduce((total, s) => total + s[key], 0);
  const stats = rows.length ? [
    ['Paid out', crore(sum('paid')), `${((sum('paid') / sum('budget')) * 100).toFixed(1)}% of ${crore(sum('budget'))}`],
    ['Average processing time', `${(sum('days') / rows.length).toFixed(1)} days`, `${rows.filter(s => s.days > s.target).length} over target`],
    ['Average coverage', `${(sum('coverage') / rows.length).toFixed(1)}%`, 'Eligible people reached'],
    ['Average satisfaction', `${(sum('rating') / rows.length).toFixed(1)}%`, 'Satisfied applicants']
  ] : [];

  return (
    <div>
      <h1 className="gov-page-title">Scheme performance</h1>
      <p className="gov-page-subtitle">Spending, speed and reach by scheme. The totals follow your filters.</p>
      <SampleDataNote>Sample figures. They do not describe how these schemes really perform.</SampleDataNote>

      <div className="ops-filters">
        <input type="search" className="ops-input" aria-label="Search schemes" placeholder="Search by scheme, code or ministry" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="ops-select" aria-label="Sector" value={category} onChange={e => setCategory(e.target.value)}>
          {CATEGORIES.map(c => <option key={c} value={c}>{c === 'all' ? 'All sectors' : formatLabel(c)}</option>)}
        </select>
      </div>

      {rows.length === 0 ? <EmptyState title="No scheme matches">Try another word or sector.</EmptyState> : (
        <>
          <div className="gov-kpi-strip">
            {stats.map(([label, value, note]) => (
              <div key={label} className="gov-stat-card"><div className="stat-label">{label}</div><div className="stat-value">{value}</div><span className="gov-muted">{note}</span></div>
            ))}
          </div>
          <div className="gov-card gov-table-wrap" style={{ padding: 0 }}>
            <table className="gov-table" style={{ minWidth: '820px' }}>
              <thead><tr><th>Scheme</th><th>Ministry</th><th>Budget</th><th>Paid out</th><th>Coverage</th><th>Processing time</th><th>Satisfied</th></tr></thead>
              <tbody>
                {rows.map(s => (
                  <tr key={s.code}>
                    <td><strong>{s.code}</strong><div className="gov-muted">{s.name}</div></td>
                    <td>{s.ministry}</td>
                    <td>{crore(s.budget)}</td>
                    <td>{crore(s.paid)}</td>
                    <td>{s.coverage}%</td>
                    <td><span className={s.days > s.target ? 'gov-bad' : ''}>{s.days} days</span><div className="gov-muted">{s.days > s.target ? 'Over' : 'Within'} the {s.target}-day target</div></td>
                    <td>{s.rating}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
