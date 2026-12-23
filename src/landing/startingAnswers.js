import { withDerivedFlags } from '../utils/profileUtils.js';

const KEY = 'saarthi_starting_answers';
const CARRIED = ['age', 'gender', 'state', 'occupation', 'category', 'land_ownership', 'bank_account'];

/** Ready-made answers, so a visitor can see a result before typing anything. */
export const EXAMPLES = [
  { label: 'A mother in Bihar', answers: { age: 24, gender: 'female', state: 'Bihar', occupation: 'homemaker', income: 100000, category: 'obc', land: 'none', bank: 'yes' } },
  { label: 'A farmer in Gujarat', answers: { age: 42, gender: 'male', state: 'Gujarat', occupation: 'farmer', income: 100000, category: 'obc', land: 'below_2_acres', bank: 'yes' } },
  { label: 'A student in Rajasthan', answers: { age: 20, gender: 'female', state: 'Rajasthan', occupation: 'student', income: 200000, category: 'sc', land: 'none', bank: 'yes' } },
  { label: 'A retired person in Kerala', answers: { age: 68, gender: 'female', state: 'Kerala', occupation: 'retired', income: 50000, category: 'general', land: 'none', bank: 'yes' } }
];

/** The sentence on the landing page as a profile the eligibility engine can read. */
export const toProfile = a => withDerivedFlags({
  age: a.age === '' ? null : Number(a.age),
  gender: a.gender,
  state: a.state,
  occupation: a.occupation,
  income_annual: Number(a.income),
  category: a.category,
  land_ownership: a.occupation === 'farmer' ? a.land : 'none',
  bank_account: a.bank
});

/**
 * Kept for this tab only, so onboarding does not ask the same questions again. Income is left
 * out: this page asks about the family's, onboarding about the person's own.
 */
export function keepAnswers(answers) {
  const profile = toProfile(answers);
  try {
    sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries(CARRIED.map(k => [k, String(profile[k] ?? '')]))));
  } catch { /* storage is blocked; onboarding starts empty */ }
}

export function readAnswers() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    return Object.fromEntries(CARRIED.filter(k => typeof saved?.[k] === 'string').map(k => [k, saved[k]]));
  } catch {
    return {};
  }
}

export function forgetAnswers() {
  try { sessionStorage.removeItem(KEY); } catch { /* nothing was stored */ }
}
