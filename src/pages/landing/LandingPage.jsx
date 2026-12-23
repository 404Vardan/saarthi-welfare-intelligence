import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSchemes } from '../../context/SchemeContext';
import { EligibilityEngine } from '../../engine/eligibilityEngine';
import RuleList from '../../components/common/RuleList';
import AnswerSentence from '../../landing/AnswerSentence';
import SchemeField from '../../landing/SchemeField';
import { EXAMPLES, keepAnswers, toProfile } from '../../landing/startingAnswers';
import '../../styles/landing.css';

const GROUPS = { eligible: 'fits', partially_verified: 'confirm', insufficient_data: 'confirm' };
const SHOWN = 6;
const STEPS = [
  ['Answer a few questions', 'About your age, home, work and family. Skip anything you are not sure of.'],
  ['See what fits, and why', 'Each result shows the rules and your answers side by side.'],
  ['Gather your documents', 'One list across all your schemes, so you know what is still missing.'],
  ['Apply on the official site', 'Saarthi links you there. Come back to note your reference number and follow progress.']
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { schemes } = useSchemes();
  const [answers, setAnswers] = useState(EXAMPLES[0].answers);
  const [chosenId, setChosenId] = useState(null);
  const reasons = useRef(null);

  // The same engine the signed-in app uses
  const results = useMemo(() => {
    const profile = toProfile(answers);
    return schemes.map(s => {
      const r = EligibilityEngine.evaluateScheme(profile, [], s, []);
      return { ...r, group: GROUPS[r.status] || 'no' };
    });
  }, [answers, schemes]);

  const counts = useMemo(() => results.reduce((n, r) => ({ ...n, [r.group]: n[r.group] + 1 }), { fits: 0, confirm: 0, no: 0 }), [results]);
  const best = useMemo(() => {
    const rank = { fits: 0, confirm: 1 };
    return results.filter(r => r.group !== 'no').sort((a, b) => rank[a.group] - rank[b.group] || b.ruleBreakdown.length - a.ruleBreakdown.length).slice(0, SHOWN);
  }, [results]);
  const chosen = results.find(r => r.schemeId === chosenId) || best[0] || results[0];

  const change = next => setAnswers(a => ({ ...a, ...next }));
  const chooseFromField = id => {
    setChosenId(id);
    reasons.current?.scrollIntoView({ block: 'start' });
  };
  const start = () => { keepAnswers(answers); navigate('/citizen/login'); };

  return (
    <div className="landing">
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Which government schemes are you eligible for?</h1>
            <AnswerSentence answers={answers} onChange={change} />
            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={start}>Start with these answers</button>
              <a href="#reasons" className="text-link">See what fits</a>
            </div>
            <div className="examples" role="group" aria-label="Example answers">
              <span>Or try:</span>
              {EXAMPLES.map(e => <button key={e.label} type="button" aria-pressed={e.answers === answers} onClick={() => { setAnswers(e.answers); setChosenId(null); }}>{e.label}</button>)}
            </div>
          </div>
          <SchemeField results={results} counts={counts} selectedId={chosen?.schemeId} onSelect={chooseFromField} />
        </div>
      </section>

      <section className="reasons" id="reasons" ref={reasons}>
        <div className="wrap">
          <h2>Every result comes with its reasons</h2>
          <p className="lead">Written rules decide, not AI. Where Saarthi cannot check a condition, it tells you what to confirm.</p>
          <div className="reasons-grid">
            <div>
              <ul className="picks" aria-label="Schemes for these answers">
                {best.map(r => (
                  <li key={r.schemeId}>
                    <button type="button" aria-pressed={r.schemeId === chosen?.schemeId} onClick={() => setChosenId(r.schemeId)}>
                      <span>{r.schemeName}</span>
                      <small className={`is-${r.group}`}>{r.group === 'fits' ? 'Fits' : 'Needs more answers'}</small>
                    </button>
                  </li>
                ))}
              </ul>
              {best.length === 0 && <p>No scheme fits these answers. Change one of them above.</p>}
            </div>
            {chosen && (
              <article className="reason" aria-live="polite">
                <h3>{chosen.schemeName}</h3>
                {chosen.benefit && <p className="reason-benefit">{chosen.benefit}</p>}
                <RuleList rules={chosen.ruleBreakdown} />
                {chosen.status === 'partially_verified' && chosen.unencodedConditions?.length > 0 && (
                  <><h4>Confirm yourself</h4><ul className="plain">{chosen.unencodedConditions.map(c => <li key={c}>{c}</li>)}</ul></>
                )}
                {chosen.documents?.length > 0 && (
                  <><h4>Documents to bring</h4><ul className="plain">{chosen.documents.map(d => <li key={d.name}>{d.name}</li>)}</ul></>
                )}
              </article>
            )}
          </div>
        </div>
      </section>

      <section className="steps-section" id="how-it-works">
        <div className="wrap">
          <h2>From answers to application</h2>
          <ol className="steps">
            {STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="officials" id="government">
        <div className="wrap officials-grid">
          <div>
            <h2>For officials</h2>
            <p>See where eligible people are missed, compare districts, and test a rule change before making it. The government console runs on sample data.</p>
          </div>
          <div className="officials-links">
            <Link to="/government/login" className="btn btn-invert">Open government console</Link>
            <Link to="/operations/login" className="text-link">Manage scheme rules</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
