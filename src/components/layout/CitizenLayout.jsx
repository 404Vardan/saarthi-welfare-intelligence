import React, { Suspense, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import CommandPalette from '../common/CommandPalette';
import AskSaarthiDrawer from '../common/AskSaarthiDrawer';
import Breadcrumbs from '../common/Breadcrumbs';
import LanguageSelector from '../common/LanguageSelector';
import { ErrorNote, SampleDataNote } from '../common/PageStates';
import {
  LayoutDashboard,
  UserCheck,
  Users,
  FolderLock,
  Wallet,
  Compass,
  Sparkles,
  Layers,
  CheckSquare,
  FileCheck2,
  Bell,
  Bot,
  Settings,
  LogOut,
  Search,
  Menu,
  X
} from 'lucide-react';

export default function CitizenLayout() {
  const { profile, user, signOut, isDemo, dataError, reloadData } = useAuth();
  const displayName = profile?.full_name || user?.full_name || 'Citizen';
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/citizen/login');
  };

  const closeMobileNav = () => setMobileNavOpen(false);

  return (
    <div className="app-shell">
      {/* Mobile Top Header (Visible on screens < 1024px) */}
      <header className="citizen-mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="mobile-hamburger-btn"
            onClick={() => setMobileNavOpen(prev => !prev)}
            aria-label="Toggle Navigation Menu"
          >
            {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="brand-seal-mark" style={{ width: '28px', height: '28px', fontSize: '12px' }}>S</div>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', color: 'var(--ink-navy)' }}>
              SAARTHI
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="btn-icon-subtle"
            style={{ padding: '9px', background: 'var(--paper-dark)', border: '1px solid var(--border)', borderRadius: '6px', cursor: 'pointer', color: 'var(--ink-navy)' }}
            aria-label="Search schemes"
          >
            <Search size={16} />
          </button>
        </div>
      </header>

      {/* Backdrop overlay for mobile drawer */}
      {mobileNavOpen && (
        <div
          className="sidebar-backdrop"
          onClick={closeMobileNav}
          aria-hidden="true"
        />
      )}

      {/* Grouped Sidebar Navigation */}
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        {/* Brand & Language Selector */}
        <div className="sidebar-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-seal-mark">S</div>
            <div>
              <div className="brand-name">SAARTHI</div>
              <div className="brand-tagline">Welfare Navigator</div>
            </div>
          </div>
        </div>

        {/* Global Search Command Bar Shortcut */}
        <div style={{ padding: '0 1rem', marginBottom: '1rem' }}>
          <button
            onClick={() => setCommandPaletteOpen(true)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              background: '#FFFFFF',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              color: 'var(--slate)',
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Search size={14} color="var(--brass-gold)" /> {t('searchOrJump')}
            </span>
            <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', background: 'var(--paper-dark)', padding: '2px 5px', borderRadius: '3px', whiteSpace: 'nowrap' }}>
              Ctrl+K
            </span>
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="sidebar-nav">
          {/* 1. HOME */}
          <div className="sidebar-section-title">{t('groupHome') || 'HOME'}</div>
          <NavLink to="/citizen/dashboard" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={16} />
            <span>{t('dashboard')}</span>
          </NavLink>

          {/* 2. MY WELFARE */}
          <div className="sidebar-section-title">{t('groupMyWelfare') || 'MY WELFARE'}</div>
          <NavLink to="/citizen/profile" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <UserCheck size={16} />
            <span>{t('welfarePassport')}</span>
          </NavLink>
          <NavLink to="/citizen/household" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Users size={16} />
            <span>{t('household')}</span>
          </NavLink>
          <NavLink to="/citizen/documents" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <FolderLock size={16} />
            <span>{t('documentVault')}</span>
          </NavLink>
          <NavLink to="/citizen/benefits" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Wallet size={16} />
            <span>{t('benefitsWallet')}</span>
          </NavLink>

          {/* 3. DISCOVER */}
          <div className="sidebar-section-title">{t('groupDiscover') || 'DISCOVER'}</div>
          <NavLink to="/citizen/explorer" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Compass size={16} />
            <span>{t('schemesCatalogue')}</span>
          </NavLink>
          <NavLink to="/citizen/recommendations" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Sparkles size={16} />
            <span>{t('aiRecommendations')}</span>
          </NavLink>
          <NavLink to="/citizen/compare" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Layers size={16} />
            <span>{t('compareSchemes')}</span>
          </NavLink>

          {/* 4. MY JOURNEY */}
          <div className="sidebar-section-title">{t('groupMyJourney') || 'MY JOURNEY'}</div>
          <NavLink to="/citizen/action-plan" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <CheckSquare size={16} />
            <span>{t('applyProcess')}</span>
          </NavLink>
          <NavLink to="/citizen/applications" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <FileCheck2 size={16} />
            <span>{t('trackStatus')}</span>
          </NavLink>
          <NavLink to="/citizen/notifications" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Bell size={16} />
            <span>{t('notifications')}</span>
          </NavLink>

          {/* 5. ASSIST */}
          <div className="sidebar-section-title">{t('groupAssist') || 'ASSIST'}</div>
          <NavLink to="/citizen/assistant" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Bot size={16} />
            <span>{t('askSaarthi')}</span>
          </NavLink>

          {/* 6. ACCOUNT */}
          <div className="sidebar-section-title">{t('groupAccount') || 'ACCOUNT'}</div>
          <NavLink to="/citizen/settings" onClick={closeMobileNav} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Settings size={16} />
            <span>{t('settings')}</span>
          </NavLink>
        </nav>

        {/* Structured Account Box & Explicit Sign Out */}
        <div className="sidebar-user" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* User Profile Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              backgroundColor: 'var(--ink-navy)',
              color: 'var(--brass-gold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.85rem',
              border: '1.5px solid var(--brass-gold)',
              flexShrink: 0
            }}>
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </div>
              <div className="user-role" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {isDemo ? 'Demo persona' : user?.email}
              </div>
            </div>
          </div>

          {/* Language */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 6px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: 'var(--ink-navy)' }}>
                <span>{t('language')}</span>
              </span>
              <LanguageSelector />
            </div>
          </div>

          {/* High-Visibility Sign Out Button */}
          <button
            type="button"
            onClick={handleSignOut}
            id="citizen-sidebar-signout-btn"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '7px 12px',
              backgroundColor: 'rgba(220, 38, 38, 0.08)',
              border: '1px solid rgba(220, 38, 38, 0.25)',
              borderRadius: '6px',
              color: '#DC2626',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background-color 0.15s'
            }}
            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = 'rgba(220, 38, 38, 0.15)'; }}
            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'rgba(220, 38, 38, 0.08)'; }}
            title={t('signOut')}
          >
            <LogOut size={15} />
            <span>{t('signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <Breadcrumbs />
        {isDemo && <SampleDataNote>You are using a fictional demo persona. Changes stay in this browser and nothing is sent to a government office.</SampleDataNote>}
        <ErrorNote message={dataError} onRetry={reloadData} />
        <Suspense fallback={<p className="page-loading" role="status">Loading…</p>}><Outlet /></Suspense>
      </main>

      {/* Mobile Persistent Bottom Navigation Bar (< 1024px) */}
      <nav className="citizen-mobile-bottom-nav" aria-label="Mobile Navigation">
        <NavLink
          to="/citizen/dashboard"
          onClick={closeMobileNav}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <LayoutDashboard size={20} />
          <span>{t('navHome')}</span>
        </NavLink>

        <NavLink
          to="/citizen/recommendations"
          onClick={closeMobileNav}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <Sparkles size={20} />
          <span>{t('navEntitlements')}</span>
        </NavLink>

        <NavLink
          to="/citizen/documents"
          onClick={closeMobileNav}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <FolderLock size={20} />
          <span>{t('navLocker')}</span>
        </NavLink>

        <NavLink
          to="/citizen/applications"
          onClick={closeMobileNav}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <FileCheck2 size={20} />
          <span>{t('navTracker')}</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setMobileNavOpen(prev => !prev)}
          className={`bottom-nav-item bottom-nav-btn ${mobileNavOpen ? 'active' : ''}`}
          aria-label="Toggle Full Menu"
        >
          {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          <span>{t('navMenu')}</span>
        </button>
      </nav>

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette isOpen={commandPaletteOpen} onClose={setCommandPaletteOpen} />

      {/* Persistent Floating Ask Saarthi Drawer */}
      <AskSaarthiDrawer />
    </div>
  );
}
