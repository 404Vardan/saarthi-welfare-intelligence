import React, { Suspense, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';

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
      {/* Academic Banner */}
      <div className="academic-banner">
        Academic project. Not a government website.
      </div>

      {/* Header / Navbar */}
      <header className="landing-header">
        <div className="landing-nav-container">
          <Link to="/" className="brand-logo">
            <div className="brand-seal-mark">S</div>
            <div className="brand-text-wrap">
              <span className="brand-title">SAARTHI</span>
              <span className="brand-subtitle">सारथी · WELFARE GUIDE</span>
            </div>
          </Link>

          <nav className="nav-links">
            <Link to="/#how-it-works" className="nav-link">How it works</Link>
            <Link to="/#welfare-graph" className="nav-link">Overview</Link>
            <Link to="/#government" className="nav-link">For government</Link>
          </nav>

          <div className="nav-actions">
            <Link to="/citizen/login" className="btn-nav-primary">Citizen sign in</Link>
            <Link to="/government/login" className="btn-nav-outline">Government</Link>
          </div>
        </div>
      </header>

      {/* Main Outlet */}
      <main>
        <Suspense fallback={<p className="page-loading" role="status">Loading…</p>}><Outlet /></Suspense>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-top-grid">
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'white', marginBottom: '8px' }}>
                SAARTHI
              </div>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)', lineHeight: 1.5, maxWidth: '320px' }}>
                Find the government schemes that fit you, see why, and get your documents ready.
              </p>
            </div>

            <div>
              <div className="footer-col-title">Citizen</div>
              <ul className="footer-link-list">
                <li><Link to="/citizen/profile">Welfare Passport</Link></li>
                <li><Link to="/citizen/explorer">Explore schemes</Link></li>
                <li><Link to="/citizen/recommendations">Recommendations</Link></li>
                <li><Link to="/citizen/documents">Documents</Link></li>
              </ul>
            </div>

            <div>
              <div className="footer-col-title">Government</div>
              <ul className="footer-link-list">
                <li><Link to="/government/dashboard">Overview</Link></li>
                <li><Link to="/government/districts">Districts</Link></li>
                <li><Link to="/government/policy-lab">Policy lab</Link></li>
                <li><Link to="/government/gap-analysis">Gap analysis</Link></li>
              </ul>
            </div>

            <div>
              <div className="footer-col-title">Operations</div>
              <ul className="footer-link-list">
                <li><Link to="/operations/dashboard">Dashboard</Link></li>
                <li><Link to="/operations/registry">Scheme registry</Link></li>
                <li><Link to="/operations/verification">Verification queue</Link></li>
                <li><Link to="/operations/add-scheme">Add a scheme</Link></li>
              </ul>
            </div>

            <div>
              <div className="footer-col-title">About</div>
              <ul className="footer-link-list">
                <li><Link to="/#how-it-works">How it works</Link></li>
                <li><Link to="/#welfare-graph">Overview</Link></li>
                <li><Link to="/beta-guide">Demo guide</Link></li>
                <li><Link to="/privacy">Privacy</Link></li>
                <li><Link to="/terms">Terms</Link></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom-bar">
            <div>Saarthi is independent. No government runs or endorses it.</div>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <Link to="/privacy" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Privacy</Link>
              <span>·</span>
              <Link to="/terms" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Terms</Link>
              <span>·</span>
              <Link to="/beta-guide" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Demo guide</Link>
              <span>·</span>
              <span>© 2026 Saarthi</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
