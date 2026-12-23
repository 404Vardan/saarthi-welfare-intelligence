import React, { Suspense, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Breadcrumbs from '../common/Breadcrumbs';
import {
  LayoutDashboard,
  MapPin,
  AlertTriangle,
  BarChart3,
  ShieldAlert,
  Scale,
  FileSpreadsheet,
  Search,
  Settings,
  LogOut,
  Menu,
  X
} from 'lucide-react';

export default function GovernmentLayout() {
  const { user, isAdmin, isDemo, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/government/login');
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="gov-shell">
      {/* Mobile Header Bar */}
      <header className="gov-mobile-header" style={{
        display: 'none',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 16px',
        background: '#1C2260',
        color: 'white',
        borderBottom: '1px solid rgba(255,255,255,0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '4px' }}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: '#F7B52C' }}>
            Saarthi
          </span>
        </div>
      </header>

      {/* Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={closeMenu}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
        />
      )}

      {/* Sidebar */}
      <aside className={`gov-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="brand-seal-mark" lang="hi" aria-hidden="true">सा</div>
          <div>
            <div className="brand-name">Saarthi</div>
            <div className="brand-tagline">Government console</div>
          </div>
        </div>

        {/* Navigation Groups */}
        <nav className="gov-nav">
          {/* 1. OVERVIEW */}
          <div className="gov-section-title">Home</div>
          <NavLink to="/government/dashboard" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={16} />
            <span>Overview</span>
          </NavLink>

          {/* 2. INTELLIGENCE */}
          <div className="gov-section-title">Delivery</div>
          <NavLink to="/government/districts" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <MapPin size={16} />
            <span>Districts</span>
          </NavLink>
          <NavLink to="/government/gap-analysis" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <AlertTriangle size={16} />
            <span>Gap analysis</span>
          </NavLink>
          <NavLink to="/government/performance" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <BarChart3 size={16} />
            <span>Scheme performance</span>
          </NavLink>
          <NavLink to="/government/fraud" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <ShieldAlert size={16} />
            <span>Risk signals</span>
          </NavLink>

          {/* 3. POLICY */}
          <div className="gov-section-title">Policy</div>
          <NavLink to="/government/policy-lab" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <Scale size={16} />
            <span>Policy lab</span>
          </NavLink>

          {/* 4. REPORTS */}
          <div className="gov-section-title">Reports</div>
          <NavLink to="/government/reports" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <FileSpreadsheet size={16} />
            <span>Reports</span>
          </NavLink>

          {/* 5. ACCOUNT */}
          <div className="gov-section-title">Tools</div>
          <NavLink to="/government/audit" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <Search size={16} />
            <span>Application lookup</span>
          </NavLink>
          <NavLink to="/government/settings" onClick={closeMenu} className={({ isActive }) => `gov-nav-link ${isActive ? 'active' : ''}`}>
            <Settings size={16} />
            <span>Settings</span>
          </NavLink>
        </nav>

        {/* User Card */}
        <div className="sidebar-user">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="user-name">{user?.full_name || 'Government user'}</div>
              <div className="user-role">{user?.title || (isAdmin ? 'Administrator' : 'Government official')}</div>
            </div>
            <button
              onClick={handleLogout}
              style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', padding: '8px' }}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="gov-content">
        <Breadcrumbs />
        <Suspense fallback={<p className="page-loading" role="status">Loading…</p>}><Outlet /></Suspense>
      </main>
    </div>
  );
}
