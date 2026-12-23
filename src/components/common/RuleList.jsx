import React from 'react';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

const ICONS = {
  passed: [CheckCircle, 'var(--ledger-green)', 'Met'],
  failed: [XCircle, 'var(--seal-vermillion)', 'Not met'],
  insufficient_data: [AlertTriangle, 'var(--slate)', 'Unknown']
};

export default function RuleList({ rules = [] }) {
  if (rules.length === 0) return <p style={{ fontSize: '0.875rem' }}>This scheme has no rules Saarthi can check. Confirm your eligibility on its official website.</p>;
  return (
    <ul className="rule-list">
      {rules.map((r, i) => {
        const [Icon, color, label] = ICONS[r.status] || ICONS.insufficient_data;
        return (
          <li key={i}>
            <Icon size={16} color={color} aria-label={label} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span><strong>{r.rule}</strong>: needs {r.requiredValue}</span>
            <span className="rule-value" style={{ color }}>
              {r.isMissingData ? 'Not provided' : r.citizenValue}
              {r.nearMiss && r.delta && <small>{r.delta}</small>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
