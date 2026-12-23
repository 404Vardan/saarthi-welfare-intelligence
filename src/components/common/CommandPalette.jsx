import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, FileText, Search, ShieldCheck, UserCheck, Users, Wallet } from 'lucide-react';
import { useSchemes } from '../../context/SchemeContext';

const ACTIONS = [
  { label: 'Browse all schemes', path: '/citizen/explorer', icon: Search },
  { label: 'See my recommendations', path: '/citizen/recommendations', icon: ShieldCheck },
  { label: 'Edit my Welfare Passport', path: '/citizen/profile', icon: UserCheck },
  { label: 'Manage my household', path: '/citizen/household', icon: Users },
  { label: 'Upload a document', path: '/citizen/documents', icon: FileText },
  { label: 'Open my action plan', path: '/citizen/action-plan', icon: ArrowRight },
  { label: 'Track my applications', path: '/citizen/applications', icon: ShieldCheck },
  { label: 'See my benefits', path: '/citizen/benefits', icon: Wallet },
  { label: 'Ask Saarthi', path: '/citizen/assistant', icon: Bot }
];

export default function CommandPalette({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { schemes } = useSchemes();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const handleKeyDown = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onClose(!isOpen);
      }
      if (e.key === 'Escape' && isOpen) onClose(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => { if (isOpen) { setQuery(''); setActive(0); } }, [isOpen]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();
  const results = [
    ...ACTIONS.filter(a => !q || a.label.toLowerCase().includes(q)),
    ...(q ? schemes.filter(s => `${s.official_name} ${s.short_name} ${s.scheme_code}`.toLowerCase().includes(q)).slice(0, 8) : [])
      .map(s => ({ label: s.official_name, hint: s.scheme_code, path: `/citizen/scheme/${s.id}`, icon: FileText }))
  ];

  const open = item => {
    if (!item) return;
    onClose(false);
    navigate(item.path);
  };

  const onInputKey = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(i => (results.length ? (i + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      open(results[active]);
    }
  };

  return (
    <div className="modal-backdrop" style={{ alignItems: 'flex-start', paddingTop: '10vh' }} onMouseDown={e => e.target === e.currentTarget && onClose(false)}>
      <div className="card" role="dialog" aria-modal="true" aria-label="Search" style={{ maxWidth: '620px', width: '100%', padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)', gap: '12px' }}>
          <Search size={18} color="var(--slate)" />
          <input
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={results[active] ? `palette-${active}` : undefined}
            aria-label="Search schemes and pages"
            placeholder="Search schemes and pages"
            value={query}
            onChange={e => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={onInputKey}
            autoFocus
            style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: '1rem' }}
          />
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onClose(false)}>Close</button>
        </div>
        <div id="palette-results" role="listbox" style={{ maxHeight: '55vh', overflowY: 'auto', padding: '8px' }}>
          {results.map((item, i) => {
            const Icon = item.icon;
            return (
              <div
                key={item.path}
                id={`palette-${i}`}
                role="option"
                aria-selected={i === active}
                ref={el => i === active && el?.scrollIntoView({ block: 'nearest' })}
                onClick={() => open(item)}
                onMouseMove={() => i !== active && setActive(i)}
                style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '4px', cursor: 'pointer', background: i === active ? 'var(--paper-dark)' : 'transparent' }}
              >
                <Icon size={16} color="var(--seal-vermillion)" style={{ flexShrink: 0 }} />
                <span style={{ flex: 1, fontSize: '0.9rem', fontWeight: 500 }}>{item.label}</span>
                {item.hint && <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--slate)' }}>{item.hint}</span>}
              </div>
            );
          })}
          {results.length === 0 && <p style={{ padding: '1.5rem', textAlign: 'center' }}>Nothing matches “{query}”.</p>}
        </div>
      </div>
    </div>
  );
}
