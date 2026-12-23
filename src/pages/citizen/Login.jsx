import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function CitizenLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    signIn,
    signUp,
    signInWithGoogle,
    forgotPassword,
    activateDemoPersona,
    STATUTORY_TEST_PERSONAS,
    user,
    role,
    loading: authLoading,
    passwordRecovery,
    completePasswordReset
  } = useAuth();

  const [activeTab, setActiveTab] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [personaLoadingKey, setPersonaLoadingKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const requested = location.state?.from;
  const redirectPath = requested?.pathname?.startsWith('/citizen/') ? `${requested.pathname}${requested.search || ''}` : '/citizen/dashboard';
  const nextPath = useRef(null);

  const handleSelectPersona = async (personaKey) => {
    setPersonaLoadingKey(personaKey);
    setErrorMsg('');
    try {
      const res = await activateDemoPersona(personaKey);
      if (!res.success) setErrorMsg(res.error || 'The demo persona could not be opened.');
    } catch (err) {
      setErrorMsg(err.message || 'Error loading persona');
    } finally {
      setPersonaLoadingKey(null);
    }
  };

  // The single place that leaves this page once someone is signed in
  useEffect(() => {
    if (authLoading || !user || passwordRecovery) return;
    const home = { admin: '/operations/dashboard', government: '/government/dashboard' }[role];
    navigate(home || nextPath.current || redirectPath, { replace: true });
  }, [authLoading, user, role, passwordRecovery, navigate, redirectPath]);

  const handleNewPassword = async (e) => {
    e.preventDefault();
    if (password.length < 6) return setErrorMsg('Password must be at least 6 characters.');
    setLoading(true);
    setErrorMsg('');
    const res = await completePasswordReset(password);
    setLoading(false);
    if (!res.success) setErrorMsg(res.error);
  };

  const handleGoogleSignIn = async () => {
    setOauthLoading(true);
    setErrorMsg('');
    const res = await signInWithGoogle(redirectPath);
    if (!res.success) {
      setOauthLoading(false);
      setErrorMsg(res.error || 'Google sign-in could not be started.');
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    const res = await signIn(email.trim(), password);
    setLoading(false);
    if (!res.success) setErrorMsg(res.error || 'Sign-in failed. Check your email and password.');
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    nextPath.current = '/citizen/onboarding';
    const res = await signUp(email.trim(), password, fullName.trim());
    setLoading(false);
    if (!res.success) {
      nextPath.current = null;
      setErrorMsg(res.error || 'The account could not be created.');
    } else if (res.needsEmailVerification) {
      setActiveTab('signin');
      setPassword('');
      setSuccessMsg('Account created. Open the link we emailed you, then sign in.');
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Please enter your email address to reset password.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    const res = await forgotPassword(email.trim());
    setLoading(false);
    if (res.success) {
      setSuccessMsg('Password reset link sent to your email. Please check your inbox.');
    } else {
      setErrorMsg(res.error || 'Failed to send reset email.');
    }
  };

  // Standalone full-page layout with branded side panel
  return (
    <div className="login-split login-light">
      {/* LEFT: Branding Panel */}
      <div className="login-brand" style={{
        background: 'linear-gradient(160deg, #0B1F3A 0%, #1A3254 60%, #C1442D 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '4rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Subtle animated glow */}
        <div style={{
          position: 'absolute',
          top: '-30%',
          left: '-30%',
          width: '160%',
          height: '160%',
          background: 'radial-gradient(circle at 30% 70%, rgba(193,68,45,0.12) 0%, transparent 50%), radial-gradient(circle at 70% 30%, rgba(166,135,61,0.08) 0%, transparent 50%)',
          animation: 'brandPulse 12s ease-in-out infinite alternate',
          pointerEvents: 'none'
        }} />
        <style>{`@keyframes brandPulse { 0% { transform: translate(0,0) scale(1); } 100% { transform: translate(-3%,3%) scale(1.03); } }`}</style>

        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', color: 'white' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.75rem', fontWeight: 700, marginBottom: '0.75rem', letterSpacing: '1px' }}>
            Saarthi
          </div>
          <div style={{ fontSize: '1.15rem', opacity: 0.85, marginBottom: '3rem', lineHeight: 1.4 }}>
            Find the government schemes<br />you qualify for, and why
          </div>
          <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[
              'Central and state schemes checked against your profile',
              'A clear reason for every result',
              'Your documents matched to each scheme',
              'Answers in English, Hindi and Gujarati'
            ].map(text => (
              <li key={text} style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.95rem' }}><CheckCircle2 size={18} color="#E2C275" /> {text}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* RIGHT: Login Form */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '2rem'
      }}>
        <div style={{ width: '100%', maxWidth: '420px' }}>
          {/* Header */}
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', color: 'var(--ink-navy)', margin: '0 0 0.25rem 0' }}>
              Citizen Portal
            </h1>
            <p style={{ color: 'var(--slate)', fontSize: '0.9rem', margin: 0 }}>
              Sign in to discover schemes you qualify for
            </p>
          </div>

          {passwordRecovery ? (
            <form onSubmit={handleNewPassword}>
              <h2 className="section-title">Set a new password</h2>
              {errorMsg && <div className="error-note" role="alert">{errorMsg}</div>}
              <div className="form-group">
                <label className="form-label" htmlFor="login-new-password">New password</label>
                <input id="login-new-password" type="password" className="form-input" autoComplete="new-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>{loading ? 'Saving…' : 'Save password'}</button>
            </form>
          ) : showForgotPassword ? (
            <>
              <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--ink-navy)', margin: '0 0 0.5rem 0' }}>
                Reset Password
              </h3>
              <p style={{ color: 'var(--slate)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                Enter your email and we'll send you a reset link.
              </p>

              {errorMsg && (
                <div className="error-note" role="alert">{errorMsg}</div>
              )}
              {successMsg && (
                <div className="success-note" role="status">{successMsg}</div>
              )}

              <form onSubmit={handleForgotPassword}>
                <div className="form-group">
                  <label className="form-label" htmlFor="login-1">Email Address</label>
                  <input
                    id="login-1"
                    type="email"
                    className="form-input"
                    placeholder="your.email@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ width: '100%', padding: '12px', marginTop: '8px' }}
                >
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>

              <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => { setShowForgotPassword(false); setErrorMsg(''); setSuccessMsg(''); }}
                  style={{ background: 'none', border: 'none', color: 'var(--brass-gold)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}
                >
                  ← Back to Sign In
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Tab Switcher */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: 'var(--paper-dark)', padding: '4px', borderRadius: '6px', marginBottom: '1.5rem', border: '1px solid var(--border)' }}>
                <button
                  type="button"
                  onClick={() => { setActiveTab('signin'); setErrorMsg(''); }}
                  style={{
                    padding: '8px',
                    border: 'none',
                    background: activeTab === 'signin' ? 'white' : 'transparent',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    color: activeTab === 'signin' ? 'var(--ink-navy)' : 'var(--slate)',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    boxShadow: activeTab === 'signin' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 200ms ease'
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setActiveTab('signup'); setErrorMsg(''); }}
                  style={{
                    padding: '8px',
                    border: 'none',
                    background: activeTab === 'signup' ? 'white' : 'transparent',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    color: activeTab === 'signup' ? 'var(--ink-navy)' : 'var(--slate)',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    boxShadow: activeTab === 'signup' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 200ms ease'
                  }}
                >
                  Create Account
                </button>
              </div>

              {successMsg && (
                <div className="success-note" role="status">{successMsg}</div>
              )}

              {errorMsg && (
                <div className="error-note" role="alert">{errorMsg}</div>
              )}

              {/* Google OAuth Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={oauthLoading || loading}
                style={{
                  width: '100%',
                  padding: '11px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  background: '#FFFFFF',
                  border: '1px solid #D1D5DB',
                  borderRadius: '6px',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  color: '#374151',
                  cursor: oauthLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                  marginBottom: '1.25rem'
                }}
                onMouseOver={e => { e.currentTarget.style.background = '#F9FAFB'; e.currentTarget.style.borderColor = '#9CA3AF'; }}
                onMouseOut={e => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.borderColor = '#D1D5DB'; }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>{oauthLoading ? 'Connecting to Google...' : (activeTab === 'signin' ? 'Continue with Google' : 'Sign up with Google')}</span>
              </button>

              {/* Divider */}
              <div style={{ display: 'flex', alignItems: 'center', margin: '0 0 1.25rem 0' }}>
                <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
                <span style={{ padding: '0 10px', fontSize: '0.72rem', color: 'var(--slate)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  or with email
                </span>
                <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
              </div>

              {activeTab === 'signin' ? (
                <form onSubmit={handleSignIn}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="login-2">Email Address</label>
                    <input
                      id="login-2"
                      type="email"
                      className="form-input"
                      placeholder="your.email@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="login-3">Password</label>
                    <input
                      id="login-3"
                      type="password"
                      className="form-input"
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ textAlign: 'right', marginBottom: '12px' }}>
                    <button
                      type="button"
                      onClick={() => { setShowForgotPassword(true); setErrorMsg(''); }}
                      style={{ background: 'none', border: 'none', color: 'var(--brass-gold)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500 }}
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                    style={{ width: '100%', padding: '12px' }}
                  >
                    {loading ? 'Authenticating...' : 'Sign In →'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignUp}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="login-4">Full Name</label>
                    <input
                      id="login-4"
                      type="text"
                      className="form-input"
                      placeholder="e.g. Ramesh Kumar Yadav"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="login-5">Email Address</label>
                    <input
                      id="login-5"
                      type="email"
                      className="form-input"
                      placeholder="your.email@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="login-6">Create Password</label>
                    <input
                      id="login-6"
                      type="password"
                      className="form-input"
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      minLength={6}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                    style={{ width: '100%', padding: '12px', marginTop: '8px' }}
                  >
                    {loading ? 'Creating Account...' : 'Create Welfare Passport →'}
                  </button>
                </form>
              )}
            </>
          )}

          {/* ⚡ 1-Click Evaluation Personas for Zero-Friction Academic / Beta Review */}
          {STATUTORY_TEST_PERSONAS && (
            <div style={{
              marginTop: '1.5rem',
              padding: '1.1rem',
              background: 'rgba(166,135,61,0.06)',
              border: '1px solid rgba(166,135,61,0.3)',
              borderRadius: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-navy)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  Try a demo persona
                </span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--slate)', margin: '0 0 10px 0', lineHeight: 1.4 }}>
                Fictional people with filled-in profiles. No account needed.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {Object.entries(STATUTORY_TEST_PERSONAS).map(([key, p]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPersona(key)}
                    disabled={personaLoadingKey !== null}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      background: '#FFFDF9',
                      border: '1px solid var(--border)',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 150ms ease'
                    }}
                    onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--brass-gold)'; e.currentTarget.style.background = '#FFFFFF'; }}
                    onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = '#FFFDF9'; }}
                  >
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-navy)' }}>
                        {p.name} <span style={{ fontSize: '0.72rem', color: 'var(--seal-vermillion)', fontWeight: 500 }}>· {p.badge}</span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--slate)', marginTop: '2px' }}>
                        {p.tagline}
                      </div>
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--brass-gold)', fontWeight: 700, whiteSpace: 'nowrap', marginLeft: '8px' }}>
                      {personaLoadingKey === key ? 'Opening…' : 'Open'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Hint */}
          <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--slate)', marginTop: '1.25rem' }}>
            Academic project. Please do not enter real personal information.
          </p>

          {/* Back to homepage */}
          <div style={{ textAlign: 'center', marginTop: '1rem' }}>
            <Link to="/" style={{ color: 'var(--slate)', fontSize: '0.85rem' }}>
              ← Back to Saarthi Home
            </Link>
          </div>
        </div>
      </div>

    </div>
  );
}
