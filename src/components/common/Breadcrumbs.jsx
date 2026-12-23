import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { useSchemes } from '../../context/SchemeContext';

export default function Breadcrumbs({ items = [] }) {
  const location = useLocation();
  const { schemes } = useSchemes();

  // If explicit items are passed, render them
  if (items.length > 0) {
    return (
      <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--slate)', marginBottom: '1.25rem' }}>
        <Link to="/citizen/dashboard" style={{ display: 'flex', alignItems: 'center', color: 'var(--slate)', textDecoration: 'none' }}>
          <Home size={14} />
        </Link>
        {items.map((item, idx) => (
          <React.Fragment key={idx}>
            <ChevronRight size={12} color="var(--border)" />
            {item.path ? (
              <Link to={item.path} style={{ color: 'var(--slate)', textDecoration: 'none' }}>
                {item.label}
              </Link>
            ) : (
              <span style={{ color: 'var(--ink-navy)', fontWeight: 600 }}>{item.label}</span>
            )}
          </React.Fragment>
        ))}
      </nav>
    );
  }

  // Auto-generate from pathname
  const pathnames = location.pathname.split('/').filter(Boolean);
  if (pathnames.length <= 1) return null;

  const [portal, page, id] = pathnames;
  const label = value => LABELS[value] || value.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  const parent = page === 'scheme' && portal === 'citizen' ? 'explorer' : page;
  const crumbs = id
    ? [{ label: label(parent), to: `/${portal}/${parent}` }, { label: schemes.find(s => s.id === id)?.short_name || label(page) }]
    : [{ label: label(page) }];

  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <Link to={`/${portal}/dashboard`} aria-label="Home"><Home size={14} /></Link>
      {crumbs.map(c => (
        <React.Fragment key={c.label}>
          <ChevronRight size={12} aria-hidden="true" />
          {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}

const LABELS = {
  explorer: 'Schemes', profile: 'Welfare Passport', audit: 'Application lookup', 'policy-lab': 'Policy lab',
  'gap-analysis': 'Gap analysis', fraud: 'Risk signals', dashboard: 'Overview'
};
