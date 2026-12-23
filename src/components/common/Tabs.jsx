import React from 'react';

/** tabs: [{ id, label }] */
export default function Tabs({ tabs, active, onChange, label }) {
  return (
    <div className="tab-bar" role="tablist" aria-label={label}>
      {tabs.map(t => (
        <button key={t.id} type="button" role="tab" aria-selected={active === t.id} className={active === t.id ? 'active' : ''} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
