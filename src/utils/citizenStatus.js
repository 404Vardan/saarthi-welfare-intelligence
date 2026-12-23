import { formatLabel } from './profileUtils.js';

const EVALUATION = {
  eligible: { label: 'Meets the rules', badge: 'badge-eligible', color: 'var(--ledger-green)' },
  partially_verified: { label: 'Meets the rules checked; others need confirming', badge: 'badge-nearly', color: 'var(--brass-gold)' },
  nearly_eligible: { label: 'Narrowly misses the rules', badge: 'badge-nearly', color: 'var(--brass-gold)' },
  insufficient_data: { label: 'More information needed', badge: 'badge-neutral', color: 'var(--slate)' },
  informational_only: { label: 'Check on the official page', badge: 'badge-neutral', color: 'var(--slate)' },
  not_eligible: { label: 'Does not meet the rules', badge: 'badge-not-eligible', color: 'var(--seal-vermillion)' }
};
const DOCUMENT = {
  verified: { label: 'Verified', badge: 'badge-eligible' },
  expiring_soon: { label: 'Verified, expiring soon', badge: 'badge-nearly' },
  under_review: { label: 'Under review', badge: 'badge-nearly' },
  uploaded: { label: 'Uploaded, not verified yet', badge: 'badge-nearly' },
  expired: { label: 'Expired', badge: 'badge-not-eligible' },
  rejected: { label: 'Rejected', badge: 'badge-not-eligible' },
  missing: { label: 'Missing', badge: 'badge-not-eligible' }
};
const APPLICATION = {
  submitted: { label: 'Submitted', badge: 'badge-neutral' },
  under_review: { label: 'Under review', badge: 'badge-nearly' },
  under_verification: { label: 'Under review', badge: 'badge-nearly' },
  approved: { label: 'Approved', badge: 'badge-eligible' },
  disbursed: { label: 'Benefit paid', badge: 'badge-eligible' },
  rejected: { label: 'Rejected', badge: 'badge-not-eligible' }
};

const lookup = map => status => map[status] || { label: formatLabel(status), badge: 'badge-neutral', color: 'var(--slate)' };
export const evaluationStatus = lookup(EVALUATION);
export const documentStatusInfo = lookup(DOCUMENT);
export const applicationStatus = lookup(APPLICATION);

const CLOSED = ['rejected', 'disbursed'];
export const isOpenApplication = app => !CLOSED.includes(app.status);

/** Schemes the citizen meets the rules for and has neither received nor applied for. */
export function schemesToApplyFor(evaluations = [], applications = []) {
  const applied = new Set(applications.map(a => a.schemeId));
  return evaluations.filter(e => e.status === 'eligible' && !e.alreadyReceiving && !applied.has(e.schemeId));
}

/** Documents the citizen still needs, with the matching schemes that ask for each; most wanted first. */
export function missingDocuments(evaluations = []) {
  const byName = new Map();
  evaluations.filter(e => e.status === 'eligible' && !e.alreadyReceiving).forEach(e => {
    (e.documents || []).filter(d => !d.available).forEach(d => {
      const entry = byName.get(d.name) || { name: d.name, status: d.status, schemes: [] };
      entry.schemes.push(e.schemeName);
      byName.set(d.name, entry);
    });
  });
  return [...byName.values()].sort((a, b) => b.schemes.length - a.schemes.length);
}

export const expiringDocuments = (documents = []) =>
  documents.filter(d => ['expiring_soon', 'expired'].includes(d.status) || (d.daysToExpiry != null && d.daysToExpiry <= 30));

export const expiryText = doc => {
  if (doc.daysToExpiry == null) return doc.status === 'expired' ? 'has expired' : 'expires soon';
  if (doc.daysToExpiry < 0) return 'has expired';
  if (doc.daysToExpiry === 0) return 'expires today';
  return `expires in ${doc.daysToExpiry} day${doc.daysToExpiry === 1 ? '' : 's'}`;
};
