import React, { Suspense, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import '../../styles/landing.css';

const FOOTER = [
  ['Citizens', [['/citizen/explorer', 'Browse schemes'], ['/citizen/recommendations', 'Recommendations'], ['/citizen/documents', 'Documents'], ['/beta-guide', 'Demo guide']]],
  ['Officials', [['/government/dashboard', 'Government console'], ['/government/policy-lab', 'Policy lab'], ['/operations/dashboard', 'Operations console']]],
  ['Saarthi', [['/#how-it-works', 'How it works'], ['/privacy', 'Privacy'], ['/terms', 'Terms']]]
];

export default function PublicLayout() {
  const { hash, pathname } = useLocation();

  // Section links can come from another page, and pages load after the address changes
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return undefined; }
    const timer = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(), 50);
    return () => clearTimeout(timer);
  }, [hash, pathname]);

  return (
    <div className="public-layout">
      <a href="#main" className="skip-link">Skip to content</a>
      <p className="site-notice">An academic project, not a government website</p>
      <header className="site-header">
        <div className="wrap site-header-row">
          <Link to="/" className="site-logo"><span lang="hi" aria-hidden="true">सा</span>Saarthi</Link>
          <nav aria-label="Main">
            <Link to="/#how-it-works" className="wide-only">How it works</Link>
            <Link to="/#government" className="wide-only">For officials</Link>
            <Link to="/citizen/login" className="btn btn-primary">Sign in</Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <Suspense fallback={<p className="page-loading" role="status">Loading…</p>}><Outlet /></Suspense>
      </main>

      <footer className="site-footer">
        <div className="wrap site-footer-grid">
          <div>
            <p className="site-footer-name">Saarthi</p>
            <p>Find the government schemes that fit you. No government runs or endorses this project.</p>
          </div>
          {FOOTER.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>{links.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </footer>
    </div>
  );
}
