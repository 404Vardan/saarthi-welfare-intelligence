import React, { useMemo } from 'react';
import { useSchemes } from '../context/SchemeContext';
import { EligibilityEngine } from '../engine/eligibilityEngine';
import { STATUTORY_TEST_PERSONAS } from '../data/personas';
import RuleList from '../components/common/RuleList';

const EXAMPLES = [
  { persona: 'farmer', scheme: 'PM-KISAN' },
  { persona: 'senior', scheme: 'PM-KISAN' }
];

/** Shows the engine's own output for a scheme that fits one person and not another. */
export default function VerifiedEngineSection() {
  const { schemes } = useSchemes();
  const results = useMemo(() => EXAMPLES.map(({ persona, scheme }) => {
    const p = STATUTORY_TEST_PERSONAS[persona];
    const found = schemes.find(s => s.scheme_code === scheme);
    return found && { name: p.name, ...EligibilityEngine.evaluateScheme(p.profile, p.household, found, p.documents) };
  }).filter(Boolean), [schemes]);

  return (
    <section className="verified-engine-section-wrapper" id="verified-engine" aria-label="How results are decided">
      <div className="section-container">
        <div className="section-header-centered">
          <div className="section-eyebrow"><span>HOW RESULTS ARE DECIDED</span></div>
          <h2 className="section-heading-primary">RULES DECIDE. YOU SEE EVERY ONE.</h2>
          <p className="section-lead-paragraph">
            Saarthi does not ask AI who qualifies. It checks each written rule against your answers and shows the result. If it cannot check a condition, it says so and tells you what to confirm.
          </p>
        </div>
        <div className="two-col engine-examples">
          {results.map(r => (
            <article key={r.name} className="card">
              <h3 className="section-title" style={{ marginBottom: '2px' }}>{r.name}</h3>
              <p style={{ marginBottom: '1rem' }}>{r.schemeName}: <strong>{r.status === 'eligible' ? 'meets the rules' : 'does not meet the rules'}</strong></p>
              <RuleList rules={r.ruleBreakdown} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
