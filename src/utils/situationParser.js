import { INDIAN_STATES_AND_UTS } from './welfarePassportUtils.js';

const STATE_ALIASES = {
  hyderabad: 'Telangana', mumbai: 'Maharashtra', bengaluru: 'Karnataka', bangalore: 'Karnataka', chennai: 'Tamil Nadu', kolkata: 'West Bengal',
  up: 'Uttar Pradesh', mp: 'Madhya Pradesh', tn: 'Tamil Nadu', wb: 'West Bengal', ap: 'Andhra Pradesh', orissa: 'Odisha'
};
const OCCUPATIONS = [
  ['student', /\b(student|studying|college|phd|scholar|postdoc)\b/],
  ['farmer', /\b(farmer|farming|kisan|cultivator|agricultur\w*)\b/],
  ['artisan', /\b(artisan|carpenter|craft\w*|blacksmith|potter|weaver|tailor)\b/],
  ['street_vendor', /\b(vendor|hawker)\b/],
  ['daily_wage', /\b(daily wage|labou?rer|worker|guard|housekeeping|driver)\b/],
  ['self_employed', /\b(self[- ]employed|business|entrepreneur|shopkeeper)\b/],
  ['homemaker', /\b(homemaker|housewife)\b/],
  ['retired', /\b(retired|pensioner)\b/],
  ['unemployed', /\b(unemployed|jobless|job seeker)\b/]
];
const CATEGORIES = [
  ['sc', /\bsc\b|scheduled caste/], ['st', /\bst\b|scheduled tribe/],
  ['obc', /\bobc\b|backward class/], ['ews', /\bews\b|economically weaker/]
];

const firstMatch = (list, text) => list.find(([, pattern]) => pattern.test(text))?.[0];
const hasWord = (text, word) => new RegExp(`(^|[^a-z])${word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(text);

function parseIncome(text) {
  const amount = text.match(/(?:₹|rs\.?|inr|income|earn\w*|salary|making)[^\d]{0,25}(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|k\b|thousand)?/)
    || text.match(/(\d+(?:\.\d+)?)\s*(lakhs?|lacs?)/);
  if (!amount) return undefined;
  const unit = amount[2] || '';
  const value = Number(amount[1].replace(/,/g, '')) * (/^la/.test(unit) ? 100000 : /^(k|thousand)/.test(unit) ? 1000 : 1);
  if (!Number.isFinite(value)) return undefined;
  return Math.round(/month/.test(text) ? value * 12 : value);
}

/** Turns "I'm a 21 year old SC student from Gujarat" into profile fields, or null for an ordinary keyword search. */
export function parseSituation(input) {
  const text = String(input || '').toLowerCase().replace(/[’']/g, "'");
  const age = text.match(/\b(\d{1,3})\s*[- ]?\s*(?:years?[- ]old|year[- ]old|yrs?|yo|years)\b/) || text.match(/\b(?:age|aged)\s*(?:is\s*)?(\d{1,3})\b/);
  const found = {
    age: age && Number(age[1]) <= 120 ? Number(age[1]) : undefined,
    occupation: firstMatch(OCCUPATIONS, text),
    income_annual: parseIncome(text),
    category: firstMatch(CATEGORIES, text),
    state: INDIAN_STATES_AND_UTS.find(s => s !== 'All-India' && hasWord(text, s))
      || STATE_ALIASES[Object.keys(STATE_ALIASES).find(a => hasWord(text, a))],
    gender: /\b(woman|female|girl|widow|mother|housewife)\b/.test(text) ? 'female' : /\b(man|male|boy)\b/.test(text) ? 'male' : undefined,
    bpl_card: /\bbpl\b|below poverty/.test(text) ? true : undefined
  };
  Object.keys(found).forEach(k => found[k] === undefined && delete found[k]);

  // One recognised word can still be a keyword search ("student", "Gujarat", "farmer loan")
  const personal = /\b(i|i'm|im|my|me|we)\b/.test(text) || 'age' in found || 'income_annual' in found;
  return personal && Object.keys(found).length > 0 ? found : null;
}

/** The citizen's profile with the described person's answers on top. */
export function withSituation(profile, situation) {
  if (!situation) return profile;
  const merged = { ...profile, ...situation };
  if (situation.occupation) {
    merged.is_student = situation.occupation === 'student';
    merged.is_farmer = situation.occupation === 'farmer';
    if (situation.occupation !== profile?.occupation) {
      ['education', 'education_level', 'employment_sector', 'farmer_type', 'land_ownership', 'land_holding_acres'].forEach(k => delete merged[k]);
    }
  }
  if ('age' in situation) merged.is_senior = situation.age >= 60;
  if (situation.gender && situation.gender !== profile?.gender) ['is_woman_head', 'is_pregnant_or_lactating'].forEach(k => delete merged[k]);
  return merged;
}
