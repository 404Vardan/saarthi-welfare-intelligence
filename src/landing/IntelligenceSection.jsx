import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileCheck2, User } from 'lucide-react';
import { useSchemes } from '../context/SchemeContext';
import { EligibilityEngine } from '../engine/eligibilityEngine';
import { STATUTORY_TEST_PERSONAS } from '../data/personas';
import { formatINR, formatLabel, householdIncome } from '../utils/profileUtils';

/** Runs the real eligibility engine on the demo personas, so the page cannot promise more than the app does. */
const PERSONAS = Object.values(STATUTORY_TEST_PERSONAS);

export default function IntelligenceSection() {
  const { schemes } = useSchemes();
  const [key, setKey] = useState('farmer');
  const persona = STATUTORY_TEST_PERSONAS[key];
  const { profile, household, documents } = persona;

  const matches = useMemo(
    () => EligibilityEngine.evaluateEligibility(profile, household, schemes, documents)
      .filter(e => e.status === 'eligible')
      .sort((a, b) => b.ruleBreakdown.length - a.ruleBreakdown.length),
    [profile, household, documents, schemes]
  );
  const facts = [
    ['Age', `${profile.age} years`],
    ['Lives in', `${profile.district ? `${profile.district}, ` : ''}${profile.state}`],
    ['Work', formatLabel(profile.occupation)],
    ['Household income', `${formatINR(householdIncome(profile, household))} a year`],
    ['Category', profile.category?.length <= 3 ? profile.category.toUpperCase() : formatLabel(profile.category)],
    ['BPL card', profile.bpl_card ? 'Yes' : 'No']
  ];

  return (
    <section className="intelligence-section-wrapper" id="how-it-works" aria-label="How Saarthi works">
      <div className="section-container">
        <div className="section-header-centered">
          <div className="section-eyebrow"><span>HOW IT WORKS</span></div>
          <h2 className="section-heading-primary">ONE PROFILE, CHECKED AGAINST EVERY SCHEME.</h2>
          <p className="section-lead-paragraph">
            Pick a fictional person to see what Saarthi finds for them. These are live results from the same rules the app uses.
          </p>
        </div>

        <div className="persona-switch-bar">
          <div className="persona-pill-group" role="group" aria-label="Example people">
            {PERSONAS.map(p => (
              <button key={p.key} type="button" aria-pressed={key === p.key} className={`persona-pill-btn ${key === p.key ? 'active' : ''}`} onClick={() => setKey(p.key)}>
                <span className="persona-btn-title">{p.badge}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="intelligence-viewport-grid">
          <div className="profile-dossier-card">
            <div className="dossier-user-header">
              <div className="dossier-avatar"><User size={24} style={{ color: 'var(--ink-navy)' }} /></div>
              <div>
                <h3 className="dossier-name">{persona.name}</h3>
                <span className="dossier-loc">Fictional example</span>
              </div>
            </div>
            <div className="dossier-attributes-grid">
              {facts.map(([label, value]) => (
                <div key={label} className="attr-field"><span className="attr-label">{label}</span><span className="attr-value">{value}</span></div>
              ))}
            </div>
          </div>

          <div className="intelligence-output-card" aria-live="polite">
            <div className="output-header-bar">
              <div className="output-stats-cluster">
                <span className="output-count">{matches.length}</span>
                <span className="output-label">OF {schemes.length} SCHEMES FIT</span>
              </div>
            </div>
            <div className="matched-schemes-stream">
              {matches.slice(0, 3).map(m => {
                const ready = m.documents.filter(d => d.available).length;
                return (
                  <div key={m.schemeId} className="scheme-stream-card">
                    <div className="scheme-card-top">
                      <h4 className="scheme-card-name">{m.schemeName}</h4>
                      <span className="scheme-match-badge"><CheckCircle2 size={13} /> {m.ruleBreakdown.length} {m.ruleBreakdown.length === 1 ? 'rule' : 'rules'} checked</span>
                    </div>
                    <p className="scheme-card-benefit">{m.benefit}</p>
                    <div className="scheme-rule-provenance"><FileCheck2 size={13} /> <span className="rule-text">{ready} of {m.documents.length} documents ready</span></div>
                  </div>
                );
              })}
            </div>
            <div className="action-recommendation-bar">
              <span className="action-rec-desc">See the full list and the reason for each result.</span>
              <Link to="/citizen/login" className="action-rec-btn"><span>Try it yourself</span><ArrowRight size={14} /></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
