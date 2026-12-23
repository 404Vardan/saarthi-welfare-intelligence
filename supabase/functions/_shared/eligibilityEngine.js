import { withKnownConditions } from './schemeConditions.js';

/**
 * Saarthi Deterministic Eligibility & Welfare Intelligence Engine
 * 
 * Features:
 * 1. Composable AST-based Rule Evaluator (AND, OR, NOT, dynamic predicates).
 * 2. Deep Context Resolution (citizen profile, household graph, verified documents).
 * 3. Transparent Explainability Traces ("Why am I seeing this?").
 * 4. Tolerance & Near-Miss Detection (e.g., income marginally above ceiling, age within delta).
 * 5. Document Blocker Identification.
 * 6. Household Entitlement Aggregation & Portfolio Optimization.
 */

export const ASTOperators = {
  EQ: (a, b) => a === b,
  NEQ: (a, b) => a !== b,
  GT: (a, b) => Number(a) > Number(b),
  GTE: (a, b) => Number(a) >= Number(b),
  LT: (a, b) => Number(a) < Number(b),
  LTE: (a, b) => Number(a) <= Number(b),
  IN: (a, b) => (Array.isArray(b) ? b.includes(a) : b === a),
  NOT_IN: (a, b) => (Array.isArray(b) ? !b.includes(a) : b !== a),
  CONTAINS: (a, b) => (Array.isArray(a) ? a.includes(b) : String(a).toLowerCase().includes(String(b).toLowerCase())),
  BETWEEN: (a, b) => Array.isArray(b) && Number(a) >= Number(b[0]) && Number(a) <= Number(b[1])
};

/**
 * Synchronous standard SHA-256 implementation for deterministic decision digest generation.
 * Operates identically in browser, Node.js, and edge runtimes without asynchronous promises.
 */
export function sha256(text) {
  // Hash UTF-8 bytes so names in Indian scripts and symbols such as ₹ digest correctly
  const ascii = unescape(encodeURIComponent(String(text)));

  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const lengthProperty = 'length';
  let i, j;
  let result = '';

  const words = [];
  const asciiBitLength = ascii[lengthProperty] * 8;

  let hash = [];
  let k = [];
  let primeCounter = 0;

  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = candidate * candidate; i < 312; i += candidate) {
        isComposite[i] = true;
      }
      if (primeCounter < 8) {
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      }
      k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      primeCounter++;
    }
  }

  words[asciiBitLength >> 5] |= 0x80 << (24 - (asciiBitLength % 32));
  words[(((asciiBitLength + 64) >> 9) << 4) + 15] = asciiBitLength;

  for (i = 0; i < ascii[lengthProperty]; i++) {
    words[i >> 2] |= ascii.charCodeAt(i) << (24 - (i % 4) * 8);
  }

  for (let block = 0; block < words[lengthProperty]; block += 16) {
    const w = words.slice(block, block + 16);
    for (i = 0; i < 16; i++) {
      if (!w[i]) w[i] = 0;
    }
    const oldHash = hash.slice(0);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
      const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
      if (i >= 16) {
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }

      const s1_h = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);
      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
      const temp1 = (hash[7] + s1_h + ch + k[i] + w[i]) | 0;
      const s0_h = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
      const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
      const temp2 = (s0_h + maj) | 0;

      hash = [(temp1 + temp2) | 0, hash[0], hash[1], hash[2], (hash[3] + temp1) | 0, hash[4], hash[5], hash[6]];
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j >= 0; j--) {
      const b = (hash[i] >> (8 * j)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

/**
 * Document families. A requirement and a stored proof match when they share a family,
 * so "Khasra / 7/12 Land Survey Number" is satisfied by "Land Record (7/12 RoR)".
 */
const DOCUMENT_FAMILIES = [
  ['aadhaar', /aadh?aar/],
  ['income', /\bincome\b|\bitr\b/],
  ['caste', /caste|non.?creamy|\bncl\b|\b(sc|st|obc|sebc|tribe)\b.*certificate/],
  ['minority', /minority/],
  ['land', /\bland\b|7\/12|\bror\b|khasra|khatauni|pattadar|\bpatta\b/],
  ['bank_letter', /bank (sanction|appraisal)/],
  ['bank_statement', /bank statement/],
  ['bank', /passbook|bank (account|details|passbook)|cancelled cheque/],
  ['ration', /ration/],
  ['pan', /\bpan\b/],
  ['udyam', /udyam/],
  ['disability', /udid|disability/],
  ['mcp', /\bmcp\b|mother (and|&)? ?child protection/],
  ['birth', /birth certificate|\bbirth\b/],
  ['domicile', /domicile|residence (proof|certificate)/],
  ['enrolment', /bonafide|admission|enrol?lment|fee receipt/],
  ['marksheet', /mark ?sheet/],
  ['eshram', /e-?shram/],
  ['job_card', /job card/],
  ['vending', /vending|vendor/],
  ['trade', /artisan|trade (verification|skill|proof)/],
  ['photo', /photograph/],
  ['passport', /^passport$|passport (copy|document)|expired passport/]
];

const documentFamilies = name => {
  const n = String(name || '').toLowerCase();
  const families = DOCUMENT_FAMILIES.filter(([, re]) => re.test(n)).map(([key]) => key);
  // A parent's or family head's Aadhaar is a different proof from the applicant's own
  return families.map(f => (f === 'aadhaar' && /parent|guardian|family head|household members/.test(n) ? 'aadhaar_family' : f));
};

const simplifyName = name => String(name || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9\u0900-\u0aff]+/g, ' ').trim();

/** True when a stored proof can serve as the required document. */
export function documentMatches(requiredName, storedName) {
  const req = simplifyName(requiredName) || String(requiredName || '').toLowerCase().trim();
  const have = simplifyName(storedName) || String(storedName || '').toLowerCase().trim();
  if (!req || !have) return false;
  if (req === have) return true;
  const reqFamilies = documentFamilies(requiredName);
  const haveFamilies = documentFamilies(storedName);
  if (reqFamilies.length > 0 || haveFamilies.length > 0) return reqFamilies.some(f => haveFamilies.includes(f));
  return Math.min(req.length, have.length) >= 5 && (req.includes(have) || have.includes(req));
}

/** Effective state of a stored proof; an elapsed expiry date outranks the stored status. */
export function documentStatus(doc) {
  if (typeof doc === 'string') return 'verified';
  if (!doc) return 'missing';
  if (doc.status === 'rejected') return 'rejected';
  if (doc.status === 'expired') return 'expired';
  if (doc.expiryDate) {
    const expiry = new Date(doc.expiryDate);
    if (!Number.isNaN(expiry.getTime()) && expiry < new Date()) return 'expired';
  }
  return doc.status || (doc.verified ? 'verified' : 'uploaded');
}

const USABLE_DOCUMENT_STATUSES = ['verified', 'expiring_soon', 'under_review', 'uploaded'];
const DOCUMENT_RANK = ['verified', 'expiring_soon', 'under_review', 'uploaded', 'expired', 'rejected'];

/** Best stored proof for a requirement (a verified copy beats a rejected one). */
export function findDocument(requiredName, storedDocuments = []) {
  return (storedDocuments || [])
    .filter(d => documentMatches(requiredName, typeof d === 'string' ? d : d?.name))
    .sort((a, b) => DOCUMENT_RANK.indexOf(documentStatus(a)) - DOCUMENT_RANK.indexOf(documentStatus(b)))[0] || null;
}

/** Regions used as the "state" of a scheme that spans several states. */
const STATE_GROUPS = {
  'North Eastern States': ['Arunachal Pradesh', 'Assam', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Sikkim', 'Tripura'],
  'Hilly and Himalayan States': ['Arunachal Pradesh', 'Assam', 'Himachal Pradesh', 'Jammu & Kashmir', 'Jammu and Kashmir', 'Ladakh', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Sikkim', 'Tripura', 'Uttarakhand']
};
/** Areas that cannot be decided from the state alone. */
const UNRESOLVABLE_REGIONS = ['Border Districts'];
const isNational = state => !state || /^(all[- ]india|india|national|pan[- ]india|central)$/i.test(String(state).trim());

const readsField = (node, field) => Boolean(node) && (node.field === field || (node.rules || []).some(n => readsField(n, field)));

/** Attributes that belong to the household, so every member shares them. */
const HOUSEHOLD_ATTRIBUTES = ['state', 'district', 'taluka_block', 'pincode', 'area_type', 'category', 'minority_status', 'bpl_card', 'ration_card_type', 'house_ownership'];
const HOUSEHOLD_DOCUMENT_FAMILIES = ['ration', 'income', 'caste', 'domicile', 'minority'];

const stableStringify = value => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value === undefined ? null : value);
};

export const EligibilityEngine = {
  /**
   * Resolves a dotted field path from context
   * Context shape: { citizen, household, documents, meta }
   */
  resolveField(context, path) {
    if (!path) return undefined;
    const parts = path.split('.');
    let current = context;
    for (const part of parts) {
      if (current === null || current === undefined) return undefined;
      current = current[part];
    }
    return current;
  },

  /**
   * Computes household aggregate income with strict 3-valued semantics.
   * Identical to server edge function:
   * Returns undefined when household income is completely absent/unreported.
   * Distinguishes explicit 0 income (known zero) from unknown/missing income.
   */
  computeHouseholdIncome(citizen, householdMembers = []) {
    const citizenIncome = (citizen?.income_annual !== undefined && citizen?.income_annual !== null && citizen?.income_annual !== '')
      ? Number(citizen.income_annual)
      : undefined;

    let memberTotal = 0;
    let hasMemberIncome = false;

    (householdMembers || []).forEach(m => {
      if (m.income_annual !== undefined && m.income_annual !== null && m.income_annual !== '') {
        memberTotal += Number(m.income_annual);
        hasMemberIncome = true;
      }
    });

    if (citizenIncome === undefined && !hasMemberIncome) {
      return undefined;
    }

    return (citizenIncome || 0) + memberTotal;
  },

  /**
   * Evaluates a single rule node against context
   * Uses 3-Valued Logic: PASSED | FAILED | INSUFFICIENT_DATA
   */
  evaluateNode(node, context) {
    // 1. AST Combinator Node (AND / OR / NOT)
    if (node.combinator) {
      const combinator = node.combinator.toUpperCase();
      const children = (node.rules || []).map(child => this.evaluateNode(child, context));

      if (combinator === 'AND') {
        const hasMissing = children.some(c => c.status === 'insufficient_data');
        const anyFailed = children.some(c => c.status === 'failed');
        const passed = children.every(c => c.status === 'passed');

        let groupStatus = 'passed';
        if (anyFailed) groupStatus = 'failed';
        else if (hasMissing) groupStatus = 'insufficient_data';

        return {
          type: 'group',
          combinator: 'AND',
          label: node.label || 'All Statutory Conditions Required',
          status: groupStatus,
          passed: groupStatus === 'passed',
          children
        };
      }

      if (combinator === 'OR') {
        const anyPassed = children.some(c => c.status === 'passed');
        const allFailed = children.every(c => c.status === 'failed');

        let groupStatus = 'failed';
        if (anyPassed) groupStatus = 'passed';
        else if (!allFailed) groupStatus = 'insufficient_data';

        return {
          type: 'group',
          combinator: 'OR',
          label: node.label || 'At Least One Condition Must Be Met',
          status: groupStatus,
          passed: groupStatus === 'passed',
          children
        };
      }

      if (combinator === 'NOT') {
        const child = children[0] || { status: 'failed', passed: false };
        let groupStatus = 'failed';
        if (child.status === 'passed') groupStatus = 'failed';
        else if (child.status === 'failed') groupStatus = 'passed';
        else groupStatus = 'insufficient_data';

        return {
          type: 'group',
          combinator: 'NOT',
          label: node.label || 'Condition Must Not Be Met',
          status: groupStatus,
          passed: groupStatus === 'passed',
          children
        };
      }
    }

    // 2. Leaf Predicate Node
    const { field, op = 'EQ', value: targetValue, label, impact = 'critical', tolerance = 0 } = node;
    let citizenValue = this.resolveField(context, field);

    // A typed list such as IN ['physical', 'visual'] compares the kind of disability, not the yes/no flag
    if (field === 'citizen.disability' && citizenValue === true && typeof [].concat(targetValue)[0] === 'string') {
      citizenValue = context.citizen.disability_type || citizenValue;
    }

    // 3-Valued Check: Is the required citizen attribute missing or undefined?
    const isMissing = (citizenValue === undefined || citizenValue === null || citizenValue === '');

    if (isMissing) {
      return {
        type: 'predicate',
        field,
        op: String(op).toUpperCase(),
        label: label || this.formatFieldLabel(field),
        impact,
        status: 'insufficient_data',
        passed: false,
        nearMiss: false,
        delta: null,
        isMissingData: true,
        citizenValue: 'Missing / Not Provided',
        requiredValue: this.formatRequirement(String(op).toUpperCase(), targetValue, field),
        rawCitizenValue: undefined,
        rawTargetValue: targetValue
      };
    }

    let passed = false;
    let nearMiss = false;
    let delta = null;

    const opKey = String(op).toUpperCase();
    const evaluator = ASTOperators[opKey] || ASTOperators.EQ;

    if (evaluator) {
      passed = evaluator(citizenValue, targetValue);
    }

    // Minority status is stored separately from the social category
    if (!passed && field === 'citizen.category' && [].concat(targetValue).includes('minority')) {
      passed = context.citizen.minority_status === true;
    }

    // Near-miss detection for numerical boundaries (income, age, land)
    if (!passed && typeof citizenValue === 'number') {
      const isAge = /(^|\.)age$/.test(field);
      const range = opKey === 'BETWEEN' && Array.isArray(targetValue) ? targetValue : null;
      const ceiling = ['LTE', 'LT'].includes(opKey) ? targetValue : range?.[1];
      const floor = ['GTE', 'GT'].includes(opKey) ? targetValue : range?.[0];

      if (typeof ceiling === 'number' && citizenValue > ceiling) {
        const diff = citizenValue - ceiling;
        // Nobody gets younger: an upper age limit is only soft when the scheme defines a relaxation
        const allowableDelta = tolerance || (isAge ? 0 : ceiling * 0.15);
        if (diff <= allowableDelta) {
          nearMiss = true;
          delta = `Exceeds limit by ${this.formatQuantity(field, diff)}`;
        }
      } else if (typeof floor === 'number' && citizenValue < floor) {
        const diff = floor - citizenValue;
        const allowableDelta = tolerance || (isAge ? 2 : floor * 0.15);
        if (diff <= allowableDelta) {
          nearMiss = true;
          delta = `Short by ${this.formatQuantity(field, diff)}`;
        }
      }
    }

    const nodeStatus = passed ? 'passed' : 'failed';

    return {
      type: 'predicate',
      field,
      op: opKey,
      label: label || this.formatFieldLabel(field),
      impact,
      status: nodeStatus,
      passed: Boolean(passed),
      nearMiss,
      delta,
      isMissingData: false,
      citizenValue: this.formatValue(field, citizenValue),
      requiredValue: this.formatRequirement(opKey, targetValue, field),
      rawCitizenValue: citizenValue,
      rawTargetValue: targetValue
    };
  },

  /**
   * Helper to format human-friendly field labels
   */
  formatFieldLabel(field) {
    if (!field) return 'Condition';
    const clean = field.replace(/^(citizen|household)\./, '');
    const map = {
      income_annual: 'Annual Income',
      'household.income_annual': 'Household Income',
      age: 'Citizen Age',
      gender: 'Gender',
      category: 'Social Category',
      occupation: 'Occupation',
      land_ownership: 'Land Ownership',
      house_ownership: 'House Ownership',
      area_type: 'Area Classification',
      state: 'Domicile State',
      bpl_card: 'BPL Card Status',
      bank_account: 'DBT Bank Account',
      education: 'Education Level'
    };
    return map[clean] || clean.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  },

  /** Formats a difference in the unit of the field it belongs to */
  formatQuantity(field, amount) {
    if (field.includes('income')) return `₹${amount.toLocaleString('en-IN')}`;
    if (/(^|\.)age$/.test(field)) return `${amount} year${amount === 1 ? '' : 's'}`;
    if (field.includes('acres')) return `${amount} acre${amount === 1 ? '' : 's'}`;
    if (field.includes('percentage')) return `${amount}%`;
    return amount.toLocaleString('en-IN');
  },

  /**
   * Formats citizen values with Indian currency & units
   */
  formatValue(field, val) {
    if (val === undefined || val === null) return 'Not Provided';
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (field.includes('income')) return `₹${Number(val).toLocaleString('en-IN')}`;
    if (/(^|\.)age$/.test(field)) return `${val} years`;
    if (field.includes('percentage')) return `${val}%`;
    if (Array.isArray(val)) return val.map(v => String(v).toUpperCase()).join(', ');
    return String(val).replace(/_/g, ' ').toUpperCase();
  },

  /**
   * Formats required rule thresholds into clear statements
   */
  formatRequirement(op, target, field = '') {
    if (op === 'BETWEEN' && Array.isArray(target)) {
      return `${this.formatValue(field, target[0])} – ${this.formatValue(field, target[1])}`;
    }
    if (op === 'NEQ' && target === false) return 'Required';
    const symbolMap = {
      EQ: '=',
      NEQ: '≠',
      GT: '>',
      GTE: '≥',
      LT: '<',
      LTE: '≤',
      IN: 'One of',
      NOT_IN: 'None of',
      CONTAINS: 'Must contain'
    };
    const sym = symbolMap[op] || '';
    if (Array.isArray(target)) {
      const seen = new Set();
      const options = target
        .map(t => (typeof t === 'boolean' ? (t ? 'YES' : 'NO') : String(t).replace(/_/g, ' ').toUpperCase()))
        .filter(t => !seen.has(t) && seen.add(t));
      return `${sym} ${options.join(', ')}`;
    }
    if (typeof target === 'number') {
      return `${sym} ${this.formatValue(field, target)}`;
    }
    if (typeof target === 'boolean') {
      return target ? 'Required' : 'Not Required';
    }
    return `${sym} ${String(target).replace(/_/g, ' ').toUpperCase()}`;
  },

  /**
   * Converts legacy scheme flat rules into AST schema seamlessly
   */
  convertLegacyRulesToAST(rules = {}) {
    const subRules = [];
    const incomeType = rules.income_type || 'individual';

    if (rules.income_limit !== undefined && rules.income_limit !== null) {
      subRules.push({
        field: incomeType === 'household' ? 'household.income_annual' : 'citizen.income_annual',
        op: 'LTE',
        value: Number(rules.income_limit),
        label: `${incomeType === 'household' ? 'Household' : 'Individual'} Income Limit`,
        impact: 'critical'
      });
    }

    if (rules.min_age !== undefined && rules.min_age !== null) {
      subRules.push({
        field: 'citizen.age',
        op: 'GTE',
        value: Number(rules.min_age),
        label: 'Minimum Age Requirement',
        impact: 'critical',
        tolerance: 2
      });
    }

    if (rules.max_age !== undefined && rules.max_age !== null) {
      subRules.push({
        field: 'citizen.age',
        op: 'LTE',
        value: Number(rules.max_age),
        label: 'Maximum Age Requirement',
        impact: 'critical',
        tolerance: 2
      });
    }

    if (rules.gender) {
      subRules.push({
        field: 'citizen.gender',
        op: Array.isArray(rules.gender) ? 'IN' : 'EQ',
        value: rules.gender,
        label: 'Gender Eligibility',
        impact: 'critical'
      });
    }

    if (rules.category) {
      subRules.push({
        field: 'citizen.category',
        op: Array.isArray(rules.category) ? 'IN' : 'EQ',
        value: rules.category,
        label: 'Social Category',
        impact: 'critical'
      });
    }

    if (rules.occupation) {
      subRules.push({
        field: 'citizen.occupation',
        op: Array.isArray(rules.occupation) ? 'IN' : 'EQ',
        value: rules.occupation,
        label: 'Occupation Status',
        impact: 'critical'
      });
    }

    if (rules.state) {
      subRules.push({
        field: 'citizen.state',
        op: Array.isArray(rules.state) ? 'IN' : 'EQ',
        value: rules.state,
        label: 'Domicile / State Requirement',
        impact: 'critical'
      });
    }

    if (rules.area_type) {
      subRules.push({
        field: 'citizen.area_type',
        op: Array.isArray(rules.area_type) ? 'IN' : 'EQ',
        value: rules.area_type,
        label: 'Area Classification',
        impact: 'moderate'
      });
    }

    if (rules.land_ownership) {
      subRules.push({
        field: 'citizen.land_ownership',
        op: Array.isArray(rules.land_ownership) ? 'IN' : 'EQ',
        value: rules.land_ownership,
        label: 'Land Holding Capacity',
        impact: 'critical'
      });
    }

    if (rules.house_ownership) {
      subRules.push({
        field: 'citizen.house_ownership',
        op: Array.isArray(rules.house_ownership) ? 'IN' : 'EQ',
        value: rules.house_ownership,
        label: 'Housing Condition',
        impact: 'moderate'
      });
    }

    if (rules.bpl_required) {
      subRules.push({
        field: 'citizen.bpl_card',
        op: 'EQ',
        value: true,
        label: 'BPL / Antyodaya Ration Status',
        impact: 'critical'
      });
    }

    if (rules.bank_account_required) {
      subRules.push({
        field: 'citizen.bank_account',
        op: 'NEQ',
        value: false,
        label: 'Active DBT Bank Account',
        impact: 'critical'
      });
    }

    if (rules.education) {
      subRules.push({
        field: 'citizen.education',
        op: Array.isArray(rules.education) ? 'IN' : 'EQ',
        value: rules.education,
        label: 'Educational Attainment',
        impact: 'moderate'
      });
    }

    return {
      combinator: 'AND',
      label: 'Standard Eligibility Ruleset',
      rules: subRules
    };
  },

  normalizeCitizenAttribute(val) {
    if (val === undefined || val === null || val === '') return undefined;
    if (val === 'not_sure' || val === 'prefer_not_to_say' || val === 'unknown') return undefined;
    if (val === 'yes' || val === 'true') return true;
    if (val === 'no' || val === 'false') return false;
    return val;
  },

  /**
   * Builds canonical context object for AST evaluation
   */
  buildContext(citizen = {}, householdMembers = [], citizenDocuments = []) {
    const aggregateIncome = this.computeHouseholdIncome(citizen, householdMembers);
    const normalizedCitizen = {};
    for (const [k, v] of Object.entries(citizen || {})) {
      normalizedCitizen[k] = this.normalizeCitizenAttribute(v);
    }

    normalizedCitizen.income_annual = (citizen?.income_annual !== undefined && citizen?.income_annual !== null && citizen?.income_annual !== '')
      ? Number(citizen.income_annual)
      : undefined;
    normalizedCitizen.age = (citizen?.age !== undefined && citizen?.age !== null && citizen?.age !== '')
      ? Number(citizen.age)
      : undefined;

    // The profile stores the kind of disability ('none', 'visual', …); rules ask a yes/no question
    const disability = normalizedCitizen.disability;
    if (typeof disability === 'string') {
      normalizedCitizen.disability_type = disability;
      normalizedCitizen.disability = disability !== 'none';
    }
    if (normalizedCitizen.disability_status === undefined) {
      normalizedCitizen.disability_status = normalizedCitizen.disability;
    }

    return {
      citizen: normalizedCitizen,
      household: {
        income_annual: aggregateIncome,
        aggregate_income: aggregateIncome,
        membersCount: (householdMembers || []).length + 1,
        members: householdMembers || []
      },
      documents: citizenDocuments || []
    };
  },

  /**
   * Flattens AST breakdown for simple UI display & table rendering
   */
  flattenBreakdown(node) {
    const list = [];
    if (node.type === 'predicate') {
      list.push({
        rule: node.label,
        field: node.field,
        status: node.status || (node.passed ? 'passed' : 'failed'),
        isMissingData: Boolean(node.isMissingData),
        citizenValue: node.citizenValue,
        requiredValue: node.requiredValue,
        impact: node.impact,
        nearMiss: node.nearMiss,
        delta: node.delta
      });
    } else if (node.combinator === 'NOT') {
      // The group decides: a child that failed is what satisfies a NOT
      const inner = this.flattenBreakdown(node.children[0] || { type: 'group', children: [] })[0] || {};
      list.push({
        ...inner,
        rule: node.label,
        status: node.status,
        isMissingData: node.status === 'insufficient_data',
        impact: node.children[0]?.impact || 'critical',
        nearMiss: false,
        delta: null
      });
    } else if (node.children) {
      // Once one branch of an OR is met, the other branches are irrelevant to the citizen
      const relevant = node.combinator === 'OR' && node.passed ? node.children.filter(c => c.passed) : node.children;
      relevant.forEach(child => {
        list.push(...this.flattenBreakdown(child));
      });
    }
    return list;
  },

  /**
   * Reduces the tree to independent requirements. Alternatives (OR) and exclusions (NOT)
   * count once, with the status of the group rather than of each branch.
   */
  collectRequirements(node) {
    if (node.type === 'predicate') return [{ status: node.status, impact: node.impact, nearMiss: node.nearMiss }];
    if (node.combinator === 'AND') return node.children.flatMap(c => this.collectRequirements(c));
    const branches = node.children.map(c => this.collectRequirements(c));
    return [{
      status: node.status,
      impact: branches.flat().some(b => b.impact === 'critical') ? 'critical' : 'moderate',
      nearMiss: node.combinator === 'OR' && branches.some(b => b.some(x => x.status === 'failed') && b.every(x => x.status !== 'failed' || x.nearMiss))
    }];
  },

  /**
   * Evaluates citizen documents against scheme requirements
   */
  evaluateDocuments(citizenDocuments = [], schemeDocuments = []) {
    const required = schemeDocuments || [];

    const docStatus = required.map(entry => {
      const docName = typeof entry === 'string' ? entry : entry?.name || '';
      const match = findDocument(docName, citizenDocuments);
      const status = match ? documentStatus(match) : 'missing';
      return {
        name: docName,
        available: USABLE_DOCUMENT_STATUSES.includes(status),
        verified: status === 'verified' || status === 'expiring_soon',
        status
      };
    });

    const missingCount = docStatus.filter(d => !d.available).length;
    return {
      allAvailable: missingCount === 0,
      missingCount,
      totalRequired: required.length,
      docStatus
    };
  },

  /**
   * Generates a strictly deterministic Decision Reference ID based on canonical eligibility inputs.
   * Format: DEC-<SCHEME_TAG>-<12_CHAR_SHA256_HEX>
   * Same normalized inputs + same scheme + same rule version => Identical decision reference ID.
   * Any change in eligibility parameters => Divergent decision reference ID.
   */
  generateDeterministicDecisionId(scheme, citizen = {}, householdMembers = [], ruleVersion = '1.0.0', ruleInputs = {}) {
    const schemeTag = (scheme.short_name || scheme.scheme_code || scheme.id || 'SCH')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase();

    const normalizedInput = {
      schemeId: scheme.id || scheme.scheme_code,
      ruleVersion: ruleVersion || scheme.rule_version || '1.0.0',
      age: (citizen?.age !== undefined && citizen?.age !== null && citizen?.age !== '') ? Number(citizen.age) : null,
      gender: citizen?.gender ? String(citizen.gender).toLowerCase().trim() : null,
      income_annual: (citizen?.income_annual !== undefined && citizen?.income_annual !== null && citizen?.income_annual !== '') ? Number(citizen.income_annual) : null,
      category: citizen?.category ? String(citizen.category).toLowerCase().trim() : null,
      occupation: citizen?.occupation ? String(citizen.occupation).toLowerCase().trim() : null,
      state: citizen?.state ? String(citizen.state).toLowerCase().trim() : null,
      district: citizen?.district ? String(citizen.district).toLowerCase().trim() : null,
      area_type: citizen?.area_type ? String(citizen.area_type).toLowerCase().trim() : null,
      land_ownership: citizen?.land_ownership ? String(citizen.land_ownership).toLowerCase().trim() : null,
      house_ownership: citizen?.house_ownership ? String(citizen.house_ownership).toLowerCase().trim() : null,
      bpl_card: citizen?.bpl_card === undefined || citizen?.bpl_card === null ? null : this.normalizeCitizenAttribute(citizen.bpl_card) === true,
      ration_card_type: citizen?.ration_card_type ? String(citizen.ration_card_type).toLowerCase().trim() : null,
      bank_account: citizen?.bank_account !== undefined ? Boolean(citizen.bank_account) : null,
      disability: citizen?.disability ? String(citizen.disability).toLowerCase().trim() : null,
      education: citizen?.education ? String(citizen.education).toLowerCase().trim() : null,
      householdIncome: this.computeHouseholdIncome(citizen, householdMembers),
      householdCount: (householdMembers || []).length,
      ruleInputs
    };

    const canonicalString = stableStringify(normalizedInput);
    const digest = sha256(canonicalString).slice(0, 12).toUpperCase();
    return `DEC-${schemeTag}-${digest}`;
  },

  hasOwnRules(scheme) {
    return Boolean(scheme.ast_rules?.rules?.length) ||
      this.convertLegacyRulesToAST(scheme.rules || {}).rules.length > 0;
  },

  /**
   * Returns the rule tree of a scheme: the encoded AST, or the legacy flat rules when no
   * AST exists, plus the residency condition that every state scheme implies.
   */
  resolveRules(scheme) {
    const encoded = scheme.ast_rules?.rules?.length
      ? scheme.ast_rules
      : this.convertLegacyRulesToAST(scheme.rules || {});

    const region = scheme.state;
    const needsResidency = (scheme.government_level || scheme.gov_level) === 'state' && !isNational(region) &&
      !UNRESOLVABLE_REGIONS.includes(region) && !readsField(encoded, 'citizen.state');

    if (needsResidency) {
      const states = STATE_GROUPS[region] || [region];
      return {
        combinator: 'AND',
        label: encoded.label,
        rules: [
          { field: 'citizen.state', op: 'IN', value: states, label: `Resident of ${region}`, impact: 'critical' },
          ...(encoded.rules.length > 0 ? [encoded] : [])
        ]
      };
    }
    return encoded.rules.length > 0 ? encoded : null;
  },

  /** Every value the rules of a scheme read, so the decision reference reflects them */
  collectRuleInputs(node, context, inputs = {}) {
    if (!node) return inputs;
    if (node.field) {
      const value = this.resolveField(context, node.field);
      inputs[node.field] = value === undefined ? null : value;
    }
    (node.rules || []).forEach(child => this.collectRuleInputs(child, context, inputs));
    return inputs;
  },

  /**
   * Evaluates a full Scheme against a Citizen Profile + Household + Documents Context
   */
  evaluateScheme(citizen = {}, householdMembers = [], registryScheme = {}, citizenDocuments = []) {
    const scheme = withKnownConditions(registryScheme);
    const context = this.buildContext(citizen, householdMembers, citizenDocuments);

    const ast = this.resolveRules(scheme);

    let astResult = null;
    let flatBreakdown = [];
    let requirements = [];

    if (ast) {
      astResult = this.evaluateNode(ast, context);
      flatBreakdown = this.flattenBreakdown(astResult);
      requirements = this.collectRequirements(astResult);
    }

    // Compute weights & match percentage
    const weightOf = req => (req.impact === 'critical' ? 2 : 1);
    const totalWeight = requirements.reduce((sum, req) => sum + weightOf(req), 0);
    const passedWeight = requirements.filter(req => req.status === 'passed').reduce((sum, req) => sum + weightOf(req), 0);
    const missingDataCount = requirements.filter(req => req.status === 'insufficient_data').length;
    const failures = requirements.filter(req => req.status === 'failed');

    // Check Documents
    const docEval = this.evaluateDocuments(citizenDocuments, scheme.documents || scheme.required_documents || []);

    // Determine Final Status with 3-Valued Precision and Rule Completeness Safety
    let status = 'eligible';
    const region = (scheme.government_level || scheme.gov_level) === 'state' ? scheme.state : null;
    let ruleCompleteness = scheme.rule_completeness || 'VERIFIED';
    if (!this.hasOwnRules(scheme)) {
      // Nothing to evaluate: the scheme can be described but never decided
      ruleCompleteness = 'INFORMATIONAL_ONLY';
    } else if (UNRESOLVABLE_REGIONS.includes(region) && ruleCompleteness === 'VERIFIED') {
      ruleCompleteness = 'PARTIALLY_VERIFIED';
    }

    // Only small numeric gaps, or one non-critical condition, keep a citizen "nearly" eligible
    const hardFailures = failures.filter(f => !f.nearMiss);
    const isNearMiss = failures.length <= 2 && (
      hardFailures.length === 0 ||
      (hardFailures.length === 1 && failures.length === 1 && hardFailures[0].impact !== 'critical')
    );

    if (failures.length > 0 && !isNearMiss) {
      status = 'not_eligible';
    } else if (ruleCompleteness === 'INFORMATIONAL_ONLY') {
      // Deterministic engine must never treat an informational / unverified scheme as an authoritative pass
      status = 'informational_only';
    } else if (missingDataCount > 0) {
      status = 'insufficient_data';
    } else if (failures.length > 0) {
      status = 'nearly_eligible';
    } else {
      status = ruleCompleteness === 'PARTIALLY_VERIFIED' ? 'partially_verified' : 'eligible';
    }

    const matchPercentage = totalWeight > 0
      ? Math.round((passedWeight / totalWeight) * 100)
      : (ruleCompleteness === 'INFORMATIONAL_ONLY' ? 50 : 100);

    const ruleVersion = scheme.rule_version || scheme.ruleVersion || '1.0.0';
    const decisionId = this.generateDeterministicDecisionId(
      scheme, citizen, householdMembers, ruleVersion,
      this.collectRuleInputs(ast, context)
    );

    const existingBenefits = Array.isArray(citizen.existing_benefits) ? citizen.existing_benefits : [];
    const alreadyReceiving = existingBenefits.some(b => 
      b === scheme.id ||
      b === scheme.scheme_code || 
      b === scheme.short_name ||
      (typeof b === 'string' && (
        String(b).toLowerCase() === String(scheme.id || '').toLowerCase() ||
        String(b).toLowerCase() === String(scheme.scheme_code || '').toLowerCase() ||
        String(b).toLowerCase() === String(scheme.short_name || '').toLowerCase()
      ))
    );

    // Calculate Rule Coverage & Evaluation Mode
    const unencodedConditions = Array.isArray(scheme.unencoded_conditions)
      ? scheme.unencoded_conditions
      : (scheme.exclusions || []).slice(0, 3);

    const astRulesCount = flatBreakdown.length;
    const totalStatutoryConditions = astRulesCount + unencodedConditions.length;
    const ruleCoveragePercent = scheme.rule_coverage !== undefined
      ? scheme.rule_coverage
      : (totalStatutoryConditions > 0 ? Math.round((astRulesCount / totalStatutoryConditions) * 100) : 100);

    let evaluationMode = 'complete_statutory';
    if (ruleCompleteness === 'INFORMATIONAL_ONLY') {
      evaluationMode = 'informational_advisory';
    } else if (unencodedConditions.length > 0) {
      evaluationMode = 'partial_criteria';
    }

    return {
      decisionId,
      decision_reference_id: decisionId,
      schemeId: scheme.id,
      schemeCode: scheme.scheme_code || scheme.short_name,
      schemeName: scheme.official_name || scheme.name,
      schemeShortName: scheme.short_name,
      benefit: scheme.benefit || scheme.benefits_summary,
      benefitAmount: scheme.benefit_amount || scheme.benefit,
      type: scheme.type || scheme.scheme_type,
      category: scheme.category,
      officialUrl: scheme.official_url || scheme.official_source?.official_url,
      govLevel: scheme.gov_level || scheme.government_level,
      ministry: scheme.ministry,
      department: scheme.department,
      status,
      alreadyReceiving,
      isAlreadyReceiving: alreadyReceiving,
      ruleCompleteness,
      rule_completeness: ruleCompleteness,
      ruleCoveragePercent,
      rule_coverage: ruleCoveragePercent,
      evaluationMode,
      evaluation_mode: evaluationMode,
      unencodedConditions,
      unencoded_conditions: unencodedConditions,
      matchPercentage,
      missingDataCount,
      missingFields: flatBreakdown.filter(b => b.isMissingData || b.status === 'insufficient_data').map(b => b.field),
      ruleBreakdown: flatBreakdown,
      astResult,
      documents: docEval.docStatus,
      missingDocumentsCount: docEval.missingCount,
      allDocumentsReady: docEval.allAvailable,
      ruleVersion: scheme.rule_version || '1.0.0',
      ruleEffectiveFrom: scheme.rule_effective_from || scheme.effective_date || '2025-01-01',
      lastVerifiedAt: scheme.last_verified_at || '2026-08-28T00:00:00Z',
      officialSource: scheme.official_source || scheme.source_url
    };
  },

  /**
   * Evaluates all schemes for a citizen profile
   */
  evaluateEligibility(citizen, householdMembers = [], schemes = [], citizenDocuments = []) {
    if (!citizen || !schemes || schemes.length === 0) return [];
    return schemes.map(s => this.evaluateScheme(citizen, householdMembers, s, citizenDocuments));
  },

  /**
   * Evaluates entire household and aggregates portfolio entitlements
   */
  evaluateHouseholdPortfolio(citizen, householdMembers = [], schemes = [], citizenDocuments = []) {
    const allMembers = [
      { ...citizen, relation: 'Self', isPrimary: true },
      ...(householdMembers || []).map(m => {
        const shared = {};
        HOUSEHOLD_ATTRIBUTES.forEach(key => {
          if (m[key] === undefined || m[key] === null || m[key] === '') shared[key] = citizen?.[key];
        });
        return { ...m, ...shared, isPrimary: false };
      })
    ];
    const sharedDocuments = (citizenDocuments || []).filter(d =>
      documentFamilies(typeof d === 'string' ? d : d?.name).some(f => HOUSEHOLD_DOCUMENT_FAMILIES.includes(f)));

    const memberEvaluations = allMembers.map(member => {
      const others = allMembers.filter(m => m !== member);
      const results = this.evaluateEligibility(member, others, schemes, member.isPrimary ? citizenDocuments : sharedDocuments);
      const eligible = results.filter(r => r.status === 'eligible');
      const nearlyEligible = results.filter(r => r.status === 'nearly_eligible');

      return {
        memberId: member.id || member.relation,
        isPrimary: member.isPrimary,
        name: member.full_name || member.name || member.relation,
        relation: member.relation || 'Member',
        occupation: member.occupation || 'unspecified',
        age: member.age,
        eligibleCount: eligible.length,
        nearlyCount: nearlyEligible.length,
        eligibleSchemes: eligible,
        nearlySchemes: nearlyEligible
      };
    });

    // Aggregate deduplicated schemes across the household
    const householdSchemeMap = new Map();
    memberEvaluations.forEach(me => {
      me.eligibleSchemes.forEach(s => {
        if (!householdSchemeMap.has(s.schemeId)) {
          householdSchemeMap.set(s.schemeId, {
            ...s,
            beneficiaries: [me.name],
            priorityScore: s.matchPercentage - (s.missingDocumentsCount * 10)
          });
        } else {
          householdSchemeMap.get(s.schemeId).beneficiaries.push(me.name);
        }
      });
    });

    const portfolioSchemes = Array.from(householdSchemeMap.values())
      .sort((a, b) => b.priorityScore - a.priorityScore);

    return {
      totalMembers: allMembers.length,
      memberEvaluations,
      portfolioSchemes,
      totalHouseholdEligible: portfolioSchemes.length
    };
  },

  groupByStatus(results) {
    return {
      eligible: results.filter(r => r.status === 'eligible'),
      nearly_eligible: results.filter(r => r.status === 'nearly_eligible'),
      not_eligible: results.filter(r => r.status === 'not_eligible')
    };
  }
};

export default EligibilityEngine;
