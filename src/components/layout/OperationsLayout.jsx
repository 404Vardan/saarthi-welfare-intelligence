import React, { Suspense, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  CheckCircle2,
  PlusCircle,
  BarChart3,
  ShieldCheck,
  Activity,
  LogOut,
  Menu,
  X
} from 'lucide-react';

export default function OperationsLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Overview', path: '/operations/dashboard', icon: LayoutDashboard },
    { label: 'Users & Roles', path: '/operations/users', icon: Users },
    { label: 'Scheme Registry', path: '/operations/registry', icon: ClipboardList },
    { label: 'Verification Queue', path: '/operations/verification', icon: CheckCircle2 },
    { label: 'Add Scheme', path: '/operations/add-scheme', icon: PlusCircle },
    { label: 'Usage Analytics', path: '/operations/analytics', icon: BarChart3 },
    { label: 'Audit Log', path: '/operations/audit-logs', icon: ShieldCheck },
    { label: 'System Health', path: '/operations/system-health', icon: Activity },
  ];

  const handleNavigate = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/operations/login');
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="ops-layout">
      {/* Mobile Header Bar */}
      <header className="ops-mobile-header" style={{
        display: 'none',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 16px',
        background: '#0B1F3A',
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
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: '#e8c547' }}>
            Saarthi // Operations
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

      {/* SIDEBAR */}
      <aside className={`ops-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, color: '#e8c547' }}>
              Saarthi
            </span>
          </Link>
          <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.65)', marginTop: '2px' }}>
            Platform Control Center
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path
              || (item.path === '/operations/registry' && location.pathname.startsWith('/operations/scheme/'));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={handleNavigate}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>
            {user?.full_name || 'Administrator'}
          </div>
          <div style={{ color: 'rgba(255,255,255,0.65)', marginTop: '2px' }}>
            {user?.title || 'Platform administrator'}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{ background: 'none', border: 'none', padding: '6px 0 0', color: '#e8c547', cursor: 'pointer', fontSize: '0.8rem' }}
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="ops-main">
        <Suspense fallback={<p className="page-loading" role="status">Loading…</p>}><Outlet /></Suspense>
      </main>
    </div>
  );
}
