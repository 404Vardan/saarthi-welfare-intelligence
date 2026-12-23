/**
 * Translates between the profile the UI edits and the columns the database accepts.
 * One rejected value would otherwise make Postgres refuse the whole save.
 */
const ENUMS = {
  gender: ['male', 'female', 'other'],
  occupation: ['farmer', 'salaried', 'self_employed', 'student', 'unemployed', 'retired', 'artisan', 'daily_wage', 'street_vendor', 'homemaker', 'other'],
  area_type: ['rural', 'urban', 'semi_urban'],
  land_ownership: ['none', 'below_2_acres', '2_to_5_acres', 'above_5_acres'],
  house_ownership: ['none', 'kuccha', 'pucca', 'rented'],
  category: ['general', 'obc', 'sc', 'st', 'ews'],
  disability: ['none', 'physical', 'visual', 'hearing', 'intellectual', 'multiple'],
  education: ['none', 'primary', 'secondary', 'higher_secondary', 'graduate', 'post_graduate'],
  ration_card_type: ['none', 'aay', 'phh', 'nphh']
};
const BOOLEANS = ['is_student', 'is_farmer', 'is_senior', 'is_woman_head', 'bpl_card', 'bank_account'];
const INTEGERS = ['age', 'income_annual', 'household_size', 'disability_percentage', 'income_individual'];
const NUMERICS = ['land_holding_acres'];
const TEXTS = [
  'full_name', 'state', 'district', 'pincode', 'marital_status', 'taluka_block', 'minority_status',
  'income_source', 'employment_sector', 'is_farmer_involved', 'farmer_type', 'irrigation_type', 'crop_category',
  'owns_livestock', 'is_fisherfolk', 'institution_type', 'course_type', 'is_first_generation_learner',
  'receives_scholarship', 'job_seeker', 'is_entrepreneur', 'has_vocational_training', 'has_labour_card',
  'eshram_registered', 'has_electricity', 'has_drinking_water', 'has_toilet', 'has_lpg_connection',
  'has_health_insurance', 'has_pmjay_or_state_cover', 'is_pregnant_or_lactating', 'jan_dhan_account', 'has_pension_enrolment'
];
const SYSTEM = ['id', 'created_at', 'updated_at', 'passport_metadata'];

const isBlank = v => v === undefined || v === null || v === '';
const toBoolean = v => (v === true || v === 'yes' || v === 'true' ? true : v === false || v === 'no' || v === 'false' ? false : null);

/**
 * Splits updates into typed columns and `extras`: answers the columns cannot hold
 * (such as "not sure", or a semi-pucca house), kept in passport_metadata.extras.
 */
export function toProfileRow(updates = {}) {
  const row = {};
  const extras = {};

  Object.entries(updates).forEach(([key, value]) => {
    if (SYSTEM.includes(key)) return;
    extras[key] = null; // clears an answer stored earlier

    if (ENUMS[key]) {
      const v = key === 'disability' && value === false ? 'none' : value;
      row[key] = ENUMS[key].includes(v) ? v : null;
      if (!isBlank(v) && row[key] === null) extras[key] = v;
    } else if (BOOLEANS.includes(key)) {
      row[key] = toBoolean(value);
      if (!isBlank(value) && row[key] === null) extras[key] = value;
    } else if (INTEGERS.includes(key) || NUMERICS.includes(key)) {
      const n = isBlank(value) ? NaN : Number(value);
      row[key] = Number.isFinite(n) ? (INTEGERS.includes(key) ? Math.round(n) : n) : null;
    } else if (key === 'existing_benefits') {
      row[key] = Array.isArray(value) ? value : [];
    } else if (TEXTS.includes(key)) {
      row[key] = isBlank(value) ? null : typeof value === 'boolean' ? (value ? 'yes' : 'no') : String(value);
    } else if (!isBlank(value)) {
      extras[key] = value;
    }
  });

  // full_name is NOT NULL in the database
  if ('full_name' in row && !row.full_name?.trim()) delete row.full_name;
  return { row, extras };
}

export function mergeExtras(metadata, extras) {
  const merged = { ...(metadata?.extras || {}), ...extras };
  Object.keys(merged).forEach(k => merged[k] === null && delete merged[k]);
  return { ...(metadata || {}), extras: merged };
}

export function fromProfileRow(row) {
  if (!row) return row;
  return { ...row, ...(row.passport_metadata?.extras || {}) };
}

const RELATIONS = ['spouse', 'child', 'parent', 'sibling', 'other'];

export function toHouseholdMember(member, profileId) {
  const relation = String(member.relation || 'other').toLowerCase();
  const number = v => (isBlank(v) || Number.isNaN(Number(v)) ? null : Math.max(0, Math.round(Number(v))));
  return {
    id: crypto.randomUUID(),
    profile_id: profileId,
    name: String(member.name || '').trim(),
    relation: RELATIONS.includes(relation) ? relation : 'other',
    age: number(member.age),
    gender: ENUMS.gender.includes(member.gender) ? member.gender : null,
    occupation: member.occupation || null,
    income_annual: number(member.income_annual), // unknown stays unknown, never zero
    education: member.education || null,
    disability: member.disability || null
  };
}

// The registry lists these schemes a second time under another code; count the money once
const LISTED_TWICE = ['janani-suraksha-084', 'housing-sbm-toilet-grant-170'];

/** "₹6,000 / year" → what a household can count on; insurance, loans and in-kind help are excluded. */
export function cashBenefit(item) {
  const none = { annual: 0, oneTime: 0 };
  if (LISTED_TWICE.includes(item?.schemeId || item?.id)) return none;
  const type = String(item?.type || '');
  if (/insur|loan|credit|cover|in_kind|service|savings|deposit|linkage|training|contributory|worker_id/.test(type)) return none;
  const amount = String(item?.benefitAmount || item?.benefit_amount || '');
  const detail = `${amount} ${item?.benefit || ''}`;
  const first = amount.match(/₹\s*([\d,]+)(?!\s*(?:lakh|crore))/i);
  if (!first || /₹\s*[\d,]+\s*\/\s*(ha|hectare|kg|unit|day|acre|refill|litre|quintal)/i.test(amount) || /insurance|sum assured|cover\b|equivalent|deduction|discount|per bag/i.test(amount)) return none;
  const value = Number(first[1].replace(/,/g, ''));
  if (!value) return none;
  if (/\/\s*month|per month|monthly/i.test(amount)) return { annual: value * 12, oneTime: 0 };
  if (/\/\s*(year|yr)|per year|annual/i.test(detail)) return { annual: value, oneTime: 0 };
  return { annual: 0, oneTime: value };
}

/** Total income of the household, or null when nobody's income is known. */
export function householdIncome(profile, household = []) {
  const known = [profile, ...household].map(p => p?.income_annual).filter(v => !isBlank(v)).map(Number).filter(Number.isFinite);
  return known.length ? known.reduce((a, b) => a + b, 0) : null;
}

export const formatINR = v => (isBlank(v) || !Number.isFinite(Number(v)) ? '—' : `₹${Number(v).toLocaleString('en-IN')}`);

export const formatLabel = v => {
  if (v === true) return 'Yes';
  if (v === false) return 'No';
  if (isBlank(v)) return 'Not provided';
  const text = String(v).replace(/_/g, ' ');
  return ['obc', 'sc', 'st', 'ews', 'aay', 'phh', 'nphh'].includes(text) ? text.toUpperCase() : text.charAt(0).toUpperCase() + text.slice(1);
};

/** Yes/no answers that follow from another answer, so the two can never disagree. */
export function withDerivedFlags(updates) {
  const next = { ...updates };
  if ('occupation' in next) {
    next.is_farmer = next.occupation ? next.occupation === 'farmer' : null;
    if (next.occupation === 'student') next.is_student = true;
  }
  if ('age' in next) next.is_senior = next.age == null ? null : next.age >= 60;
  return next;
}
