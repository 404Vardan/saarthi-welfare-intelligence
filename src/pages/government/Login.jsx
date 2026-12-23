import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function GovLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, forgotPassword, user, role, loading: authLoading, activateDemoGovernment } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const redirectPath = location.state?.from?.pathname || '/government/dashboard';

  // Auto-redirect if already authenticated as government/admin
  useEffect(() => {
    if (!authLoading && user && (role === 'government' || role === 'admin')) {
      navigate(redirectPath, { replace: true });
    }
  }, [authLoading, user, role, navigate, redirectPath]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    const res = await signIn(email.trim(), password);
    setLoading(false);

    if (res.success) {
      if (res.role === 'government' || res.role === 'admin') {
        navigate(redirectPath, { replace: true });
      } else {
        setErrorMsg('This account is not a government account. Sign in at the citizen portal instead.');
      }
    } else {
      setErrorMsg(res.error || 'Authentication failed. Please check your credentials.');
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Enter your email address.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    const res = await forgotPassword(email.trim());
    setLoading(false);
    if (res.success) {
      setSuccessMsg('Password reset link sent to your email.');
    } else {
      setErrorMsg(res.error || 'Failed to send reset email.');
    }
  };

  // Standalone full-page dark institutional layout
  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--ink-dark)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Login Card */}
      <div style={{
        position: 'relative',
        zIndex: 1,
        width: '100%',
        maxWidth: '440px',
        background: 'var(--ink-navy)',
        border: '1px solid rgba(166, 135, 61, 0.2)',
        borderRadius: '8px',
        padding: '3rem 2rem',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 24px 64px rgba(0, 0, 0, 0.4)'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, color: 'white', margin: '0 0 0.25rem 0' }}>
            Government console
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.75)', margin: 0 }}>
            For officials with a Saarthi account
          </p>
        </div>

        {/* Divider */}

        {errorMsg && (
          <div role="alert" style={{ background: 'rgba(46, 58, 168,0.15)', color: '#FF6B6B', padding: '10px', borderRadius: '4px', fontSize: '0.85rem', marginBottom: '1rem', border: '1px solid rgba(46, 58, 168,0.3)' }}>
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div role="status" style={{ background: 'rgba(34,139,34,0.15)', color: '#90EE90', padding: '10px', borderRadius: '4px', fontSize: '0.85rem', marginBottom: '1rem', border: '1px solid rgba(34,139,34,0.3)' }}>
            {successMsg}
          </div>
        )}

        {showForgotPassword ? (
          <form onSubmit={handleForgotPassword}>
            <div className="form-group">
              <label htmlFor="gov-1" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>Email</label>
              <input
                id="gov-1"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                style={{
                  width: '100%', padding: '12px 16px', background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)', borderRadius: '6px', color: 'white',
                  fontFamily: 'var(--font-body)', fontSize: '1rem', boxSizing: 'border-box',
                  transition: 'border-color 200ms ease'
                }}
              />
            </div>
            <button type="submit" disabled={loading} style={{
              width: '100%', padding: '14px', background: 'var(--marigold)',
              color: 'var(--ink-navy)', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer',
              transition: 'all 200ms ease'
            }}>
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button
                type="button"
                onClick={() => { setShowForgotPassword(false); setErrorMsg(''); setSuccessMsg(''); }}
                style={{ background: 'none', border: 'none', color: 'var(--brass-gold)', cursor: 'pointer', fontSize: '0.85rem' }}
              >
                Back to sign in
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '1rem' }}>
              <label htmlFor="gov-2" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>
                Email
              </label>
              <input
                id="gov-2"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                style={{
                  width: '100%', padding: '12px 16px', background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)', borderRadius: '6px', color: 'white',
                  fontFamily: 'var(--font-body)', fontSize: '1rem', boxSizing: 'border-box',
                  transition: 'border-color 200ms ease, box-shadow 200ms ease'
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label htmlFor="gov-3" style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>
                Password
              </label>
              <input
                id="gov-3"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                style={{
                  width: '100%', padding: '12px 16px', background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)', borderRadius: '6px', color: 'white',
                  fontFamily: 'var(--font-body)', fontSize: '1rem', boxSizing: 'border-box',
                  transition: 'border-color 200ms ease, box-shadow 200ms ease'
                }}
              />
            </div>

            <div style={{ textAlign: 'right', marginBottom: '12px' }}>
              <button
                type="button"
                onClick={() => { setShowForgotPassword(true); setErrorMsg(''); }}
                style={{ background: 'none', border: 'none', color: 'var(--brass-gold)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                Forgot password?
              </button>
            </div>

            <button type="submit" disabled={loading} style={{
              width: '100%', padding: '14px',
              background: 'var(--marigold)',
              color: 'var(--ink-navy)', border: 'none', borderRadius: '6px',
              fontFamily: 'var(--font-body)', fontSize: '1rem', fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 200ms ease'
            }}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}

        {/* 1-Click Evaluator Access for Professors & Reviewers */}
        <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--brass-gold)', marginBottom: '8px', textAlign: 'center', fontWeight: 700 }}>
            Try the demo
          </div>
          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.75)', textAlign: 'center', margin: '0 0 10px 0' }}>
            Sample data only. No account needed.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              type="button"
              onClick={async () => {
                await activateDemoGovernment('collector');
                navigate('/government/dashboard', { replace: true });
              }}
              style={{
                width: '100%',
                padding: '9px 12px',
                background: 'rgba(212,160,23,0.15)',
                border: '1px solid rgba(212,160,23,0.4)',
                borderRadius: '5px',
                color: '#F3E5AB',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span>District Collector</span>
              <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.75)' }}>Open</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await activateDemoGovernment('secretary');
                navigate('/government/dashboard', { replace: true });
              }}
              style={{
                width: '100%',
                padding: '9px 12px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '5px',
                color: 'white',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span>Joint Secretary</span>
              <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.75)' }}>Open</span>
            </button>
          </div>
        </div>

        <div style={{ marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.08)', textAlign: 'center', fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)' }}>
          Saarthi is an academic project and is not run by any government.
        </div>
      </div>

      {/* Back link */}
      <div style={{ position: 'relative', zIndex: 1, marginTop: '1rem', textAlign: 'center' }}>
        <Link to="/" style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.85rem', textDecoration: 'none' }}>
          Back to Saarthi home
        </Link>
      </div>
    </div>
  );
}
