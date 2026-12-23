import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/ToastNotification';
import LanguageSelector from '../../components/common/LanguageSelector';

export default function CitizenSettings() {
  const navigate = useNavigate();
  const { user, isDemo, profile, household, documents, applications, forgotPassword, signOut } = useAuth();
  const { showToast } = useToast();
  const [sending, setSending] = useState(false);

  const downloadData = () => {
    const data = {
      exported_at: new Date().toISOString(),
      profile,
      household,
      documents: documents.map(({ name, status, docNumber }) => ({ name, status, number: docNumber })),
      applications
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'saarthi-my-data.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const resetPassword = async () => {
    setSending(true);
    try {
      const result = await forgotPassword(user.email);
      if (result?.success === false) throw new Error(result.error);
      showToast('Check your email for a link to set a new password.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-description">Language, account and your data.</p>
        </div>
      </header>
      <div className="stack">
        <section className="card">
          <h2 className="section-title">Language</h2>
          <LanguageSelector />
        </section>
        <section className="card">
          <h2 className="section-title">Account</h2>
          <p style={{ marginBottom: '1rem' }}>{isDemo ? 'You are using a demo persona, so there is no password.' : user?.email}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <Link to="/citizen/profile" className="btn btn-secondary btn-sm">Edit Welfare Passport</Link>
            {!isDemo && <button type="button" className="btn btn-secondary btn-sm" disabled={sending} onClick={resetPassword}>{sending ? 'Sending…' : 'Change password'}</button>}
            <button type="button" className="btn btn-secondary btn-sm" onClick={async () => { await signOut(); navigate('/'); }}>Sign out</button>
          </div>
        </section>
        <section className="card">
          <h2 className="section-title">Your data</h2>
          <p style={{ marginBottom: '1rem', maxWidth: '640px' }}>
            {isDemo
              ? 'Demo changes stay in this browser.'
              : 'Your profile, documents and applications are stored in your Saarthi account. Authorised officials can review documents and applications.'}
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={downloadData}>Download my data</button>
        </section>
      </div>
    </div>
  );
}
