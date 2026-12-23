import React, { useState } from 'react';

/** One slip per scheme, always in the same place, so a changed answer visibly moves schemes in and out. */
export default function SchemeField({ results, counts, selectedId, onSelect }) {
  const [pointed, setPointed] = useState(null);
  const find = e => results.find(r => r.schemeId === e.target.dataset?.id);

  return (
    <div className="field">
      <p className="field-count" aria-live="polite"><strong>{counts.fits}</strong> {counts.fits === 1 ? 'scheme fits' : 'schemes fit'}</p>
      {/* The list below the hero offers the matching schemes to keyboard and screen reader users */}
      <div className="slips" aria-hidden="true" onMouseOver={e => setPointed(find(e) || null)} onMouseLeave={() => setPointed(null)}
        onClick={e => { const r = find(e); if (r) onSelect(r.schemeId); }}>
        {results.map(r => <span key={r.schemeId} data-id={r.schemeId} className={`slip slip-${r.group}${r.schemeId === selectedId ? ' is-selected' : ''}`} />)}
      </div>
      <p className="field-name" aria-hidden="true">{pointed ? pointed.schemeName : `Each slip is one of ${results.length} schemes. Pick one to see its rules.`}</p>
      <ul className="field-key">
        <li><span className="slip slip-fits" /> {counts.fits} fit</li>
        <li><span className="slip slip-confirm" /> {counts.confirm} need more answers</li>
        <li><span className="slip slip-no" /> {counts.no} do not fit, or have no rules to check</li>
      </ul>
    </div>
  );
}
