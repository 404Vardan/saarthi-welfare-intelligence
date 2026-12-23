import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { STATUTORY_TEST_PERSONAS } from '../../data/personas';
import { formatINR, formatLabel, householdIncome } from '../../utils/profileUtils';

const THINGS_TO_TRY = {
  farmer: 'Open PM-KISAN to see each rule and the farmer’s answer beside it.',
  student: 'Open the Post-Matric Scholarship and see what still needs confirming.',
  woman_head: 'Change the pregnancy answer in the Welfare Passport and watch the results change.',
  artisan: 'Apply for PM Vishwakarma and follow it under Applications.',
  senior: 'Upload a document and see it counted against each scheme.'
};

export default function BetaGuide() {
  const navigate = useNavigate();
  const { activateDemoPersona } = useAuth();
  const [opening, setOpening] = useState(null);
  const [error, setError] = useState('');

  const open = async key => {
    setOpening(key);
    setError('');
    try {
      const result = await activateDemoPersona(key);
      if (!result.success) throw new Error(result.error);
      navigate('/citizen/dashboard');
    } catch (err) {
      setError(err.message || 'The demo could not be opened.');
      setOpening(null);
    }
  };

  return (
    <div className="legal-page">
      <h1>Demo guide</h1>
      <p style={{ marginBottom: '1.5rem' }}>Open Saarthi as one of these fictional people. You need no account, and your changes stay in this browser.</p>
      {error && <div className="error-note" role="alert">{error}</div>}
      <div className="stack">
        {Object.values(STATUTORY_TEST_PERSONAS).map(({ key, name, badge, profile, household }) => (
          <section key={key} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h2 style={{ margin: 0 }}>{name}</h2>
                <p>{badge}. {profile.age} years, {formatLabel(profile.occupation).toLowerCase()}, {profile.state}. Household income {formatINR(householdIncome(profile, household))} a year.</p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" disabled={opening !== null} onClick={() => open(key)}>{opening === key ? 'Opening…' : `Open as ${name.split(' ')[0]}`}</button>
            </div>
            <p style={{ marginTop: '8px' }}><strong>Try this:</strong> {THINGS_TO_TRY[key]}</p>
          </section>
        ))}
      </div>
      <p style={{ marginTop: '1.5rem' }}>To enter your own details, <Link to="/citizen/login">create an account</Link>. Officials can try the <Link to="/government/login">government console</Link> or the <Link to="/operations/login">operations console</Link>.</p>
    </div>
  );
}
