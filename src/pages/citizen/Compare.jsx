import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Printer, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSchemes } from '../../context/SchemeContext';
import Modal from '../../components/common/Modal';
import { EmptyState } from '../../components/common/PageStates';
import { documentStatusInfo, evaluationStatus } from '../../utils/citizenStatus';
import { formatLabel } from '../../utils/profileUtils';

const MAX = 3;

export default function CitizenCompare() {
  const { evaluations } = useAuth();
  const { schemes, loading } = useSchemes();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');

  // The address bar holds the selection, so a comparison can be shared or reloaded
  const requested = (params.get('ids') ?? params.get('scheme') ?? '').split(',').filter(Boolean);
  const chosen = requested
    .map(id => schemes.find(s => s.id === id || s.scheme_code?.toLowerCase() === id.toLowerCase()))
    .filter((s, i, all) => s && all.indexOf(s) === i)
    .slice(0, MAX);
  const suggested = !params.has('ids') && !params.has('scheme')
    ? evaluations.filter(e => e.status === 'eligible').slice(0, 2).map(e => schemes.find(s => s.id === e.schemeId)).filter(Boolean)
    : [];
  const selected = chosen.length ? chosen : suggested;
  const select = list => setParams({ ids: list.map(s => s.id).join(',') }, { replace: true });

  const columns = selected.map(scheme => ({ scheme, result: evaluations.find(e => e.schemeId === scheme.id) }));
  const q = query.toLowerCase().trim();
  const options = schemes
    .filter(s => !selected.includes(s) && `${s.official_name} ${s.short_name} ${s.scheme_code}`.toLowerCase().includes(q))
    .slice(0, 30);

  const rows = [
    ['Your result', ({ result }) => (result ? <span className={`badge ${evaluationStatus(result.status).badge}`}>{evaluationStatus(result.status).label}</span> : 'Not checked')],
    ['Benefit', ({ scheme }) => scheme.benefit || 'Not listed'],
    ['Kind of help', ({ scheme }) => formatLabel(scheme.type)],
    ['Run by', ({ scheme }) => scheme.ministry],
    ['Available in', ({ scheme }) => (scheme.state === 'All-India' ? 'All India' : scheme.state)],
    ['Rules', ({ result }) => {
      const rules = result?.ruleBreakdown || [];
      return rules.length ? <ul>{rules.map((r, i) => <li key={i}>{r.status === 'passed' ? '✓' : r.status === 'failed' ? '✗' : '?'} {r.rule}: {r.requiredValue}</li>)}</ul> : 'No rules to check';
    }],
    ['Documents', ({ scheme, result }) => {
      const docs = result?.documents || (scheme.documents || []).map(name => ({ name, status: 'missing' }));
      return docs.length ? <ul>{docs.map(d => <li key={d.name}>{d.name} <span className="muted">({documentStatusInfo(d.status).label})</span></li>)}</ul> : 'Not listed';
    }],
    ['Official website', ({ scheme }) => (scheme.official_url ? <a href={scheme.official_url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', overflowWrap: 'anywhere' }}>{scheme.official_url}</a> : 'Not listed')]
  ];

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Compare Schemes</h1>
          <p className="page-description">Put up to {MAX} schemes side by side.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button type="button" className="btn btn-primary btn-sm" disabled={selected.length >= MAX} onClick={() => { setQuery(''); setAdding(true); }}><Plus size={14} /> Add scheme</button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={!selected.length} onClick={() => window.print()}><Printer size={14} /> Print</button>
        </div>
      </header>

      {!loading && columns.length === 0 && <EmptyState title="Nothing to compare yet">Add two or three schemes to see their benefits, rules and documents together.</EmptyState>}

      {columns.length > 0 && (
        <div className="card dossier-printable" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="compare-table" style={{ minWidth: `${130 + columns.length * 220}px` }}>
            <thead>
              <tr>
                <td />
                {columns.map(({ scheme }) => (
                  <th key={scheme.id} scope="col">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <Link to={`/citizen/scheme/${scheme.id}`} style={{ textDecoration: 'underline' }}>{scheme.official_name}</Link>
                      <button type="button" className="no-print" aria-label={`Remove ${scheme.official_name}`} onClick={() => select(selected.filter(s => s !== scheme))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', height: 'fit-content' }}><X size={16} /></button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, render]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {columns.map(c => <td key={c.scheme.id}>{render(c)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding && (
        <Modal title="Add a scheme" onClose={() => setAdding(false)}>
          <input type="search" className="form-input" autoFocus aria-label="Search schemes" placeholder="Search by name or code" value={query} onChange={e => setQuery(e.target.value)} />
          <div className="stack" style={{ gap: '6px', marginTop: '1rem' }}>
            {options.map(s => (
              <button key={s.id} type="button" className="list-row" style={{ cursor: 'pointer', textAlign: 'left', font: 'inherit' }} onClick={() => { select([...selected, s]); setAdding(false); }}>
                <span>{s.official_name}</span><span className="muted">{s.scheme_code}</span>
              </button>
            ))}
            {options.length === 0 && <p>No scheme matches.</p>}
          </div>
        </Modal>
      )}
    </div>
  );
}
