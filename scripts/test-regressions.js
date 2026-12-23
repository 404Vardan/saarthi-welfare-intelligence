/**
 * Regression suite for eligibility, documents, profile persistence and demo-mode logic.
 * Runs without a backend:  npm test
 */
import { withKnownConditions } from '../src/engine/schemeConditions.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

process.env.VITE_SUPABASE_URL ||= 'http://localhost:54321';
process.env.VITE_SUPABASE_ANON_KEY ||= 'test-anon-key';

const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

const { EligibilityEngine: Engine, sha256 } = await import('../src/engine/eligibilityEngine.js');
const { canonicalSeedSchemes, mergeCatalogue } = await import('../src/api/schemesData.js');

const rule = (field, op, value, extra = {}) => ({ field, op, value, impact: 'critical', ...extra });
const scheme = (rules, extra = {}) => ({
  id: 's', scheme_code: 'S', name: 'S', documents: [],
  ast_rules: { combinator: 'AND', rules }, ...extra
});
const status = (citizen, s, hh = [], docs = []) => Engine.evaluateScheme(citizen, hh, s, docs).status;

/* ── Status resolution ── */
test('a failed branch inside a satisfied OR group is not a failure', () => {
  const s = scheme([{ combinator: 'OR', rules: [rule('citizen.category', 'EQ', 'sc'), rule('citizen.gender', 'EQ', 'female')] }]);
  const res = Engine.evaluateScheme({ gender: 'female', category: 'general' }, [], s, []);
  assert.equal(res.status, 'eligible');
  assert.equal(res.matchPercentage, 100);
  assert.ok(res.ruleBreakdown.every(r => r.status === 'passed'));
});

test('a satisfied OR group ignores unknown alternatives', () => {
  const s = scheme([{ combinator: 'OR', rules: [rule('citizen.category', 'EQ', 'sc'), rule('citizen.gender', 'EQ', 'female')] }]);
  assert.equal(status({ gender: 'female' }, s), 'eligible');
});

test('a hard failure is never softened by an unrelated near miss', () => {
  const s = scheme([rule('citizen.gender', 'EQ', 'female'), rule('household.income_annual', 'LTE', 100000)]);
  assert.equal(status({ gender: 'male', income_annual: 105000 }, s), 'not_eligible');
});

test('income slightly over the ceiling is a near miss', () => {
  const s = scheme([rule('household.income_annual', 'LTE', 100000)]);
  assert.equal(status({ income_annual: 105000 }, s), 'nearly_eligible');
});

test('being over a maximum age is not a near miss', () => {
  assert.equal(status({ age: 38 }, scheme([rule('citizen.age', 'LTE', 35)])), 'not_eligible');
});

test('near-miss wording uses the unit of the field', () => {
  const res = Engine.evaluateScheme({ age: 17 }, [], scheme([rule('citizen.age', 'GTE', 18)]), []);
  assert.match(res.ruleBreakdown[0].delta, /1 year/);
  assert.doesNotMatch(res.ruleBreakdown[0].delta, /₹|units/);
});

test('a partially verified scheme with a failing rule is not reported as a pass', () => {
  const s = scheme([rule('citizen.gender', 'EQ', 'female', { impact: 'moderate' })], { rule_completeness: 'PARTIALLY_VERIFIED' });
  assert.notEqual(status({ gender: 'male' }, s), 'partially_verified');
});

test('a scheme without any rules is informational, never "eligible"', () => {
  assert.equal(status({ age: 30 }, scheme([])), 'informational_only');
});

test('legacy flat rules are used when the AST is present but empty', () => {
  const s = scheme([], { rules: { gender: 'female' } });
  assert.equal(status({ gender: 'male' }, s), 'not_eligible');
});

/* ── State residency ── */
test('state schemes require residency even when no explicit state rule is encoded', () => {
  const s = scheme([rule('citizen.age', 'GTE', 18)], { government_level: 'state', state: 'Tamil Nadu' });
  assert.equal(status({ age: 40, state: 'Gujarat' }, s), 'not_eligible');
  assert.equal(status({ age: 40, state: 'Tamil Nadu' }, s), 'eligible');
  assert.equal(status({ age: 40 }, s), 'insufficient_data');
});

test('no catalogue scheme of another state is ever offered', () => {
  const citizen = { age: 42, gender: 'male', occupation: 'farmer', income_annual: 90000, land_ownership: 'below_2_acres', area_type: 'rural', state: 'Gujarat', category: 'obc', bpl_card: true, bank_account: true, house_ownership: 'kuccha', disability: 'none', education: 'primary' };
  const wrong = canonicalSeedSchemes
    .filter(s => s.government_level === 'state' && !['Gujarat', 'All-India'].includes(s.state))
    .filter(s => ['eligible', 'nearly_eligible', 'partially_verified'].includes(status(citizen, s)));
  assert.deepEqual(wrong.map(s => s.scheme_code), []);
});

/* ── Attribute normalisation ── */
test('stored disability values drive both disability fields', () => {
  for (const field of ['citizen.disability', 'citizen.disability_status']) {
    const s = scheme([rule(field, 'EQ', true)]);
    assert.equal(status({ disability: 'visual' }, s), 'eligible', field);
    assert.equal(status({ disability: 'none' }, s), 'not_eligible', field);
    assert.equal(status({}, s), 'insufficient_data', field);
  }
  const typed = scheme([rule('citizen.disability', 'IN', ['physical', 'visual'])]);
  assert.equal(status({ disability: 'visual' }, typed), 'eligible');
  assert.equal(status({ disability: 'none' }, typed), 'not_eligible');
});

test('minority status satisfies category rules that list "minority"', () => {
  const s = scheme([rule('citizen.category', 'IN', ['minority', 'sc'])]);
  assert.equal(status({ category: 'general', minority_status: 'yes' }, s), 'eligible');
  assert.equal(status({ category: 'general', minority_status: 'no' }, s), 'not_eligible');
});

test('text booleans from the database are understood', () => {
  const s = scheme([rule('citizen.is_pregnant_or_lactating', 'EQ', true)]);
  assert.equal(status({ is_pregnant_or_lactating: 'true' }, s), 'eligible');
  assert.equal(status({ is_pregnant_or_lactating: 'no' }, s), 'not_eligible');
});

/* ── Documents ── */
const docEval = (docs, req) => Engine.evaluateDocuments(docs, req).docStatus.map(d => d.available);

test('a nameless document does not satisfy every requirement', () => {
  assert.deepEqual(docEval([{ status: 'verified' }], ['Aadhaar Card', 'Income Certificate']), [false, false]);
});

test('an income certificate does not satisfy a caste certificate', () => {
  assert.deepEqual(docEval([{ name: 'Income Certificate', status: 'verified' }], ['Caste Certificate']), [false]);
});

test('differently worded names of the same proof match', () => {
  const docs = [
    { name: 'Land Record (7/12 RoR)', status: 'verified' },
    { name: 'Bank Passbook (DBT Linked)', status: 'verified' },
    { name: 'OBC Non-Creamy Layer Certificate', status: 'verified' }
  ];
  assert.deepEqual(docEval(docs, ['Khasra / 7/12 Land Survey Number', 'Bank Account Details', 'Caste Certificate']), [true, true, true]);
});

test('a bank passbook is not a bank sanction letter', () => {
  assert.deepEqual(docEval([{ name: 'Bank Passbook', status: 'verified' }], ['Bank Sanction Letter']), [false]);
});

test('rejected and expired proofs are not available', () => {
  const docs = [{ name: 'Aadhaar Card', status: 'rejected' }, { name: 'Income Certificate', status: 'verified', expiryDate: '2020-01-01' }];
  const res = Engine.evaluateDocuments(docs, ['Aadhaar Card', 'Income Certificate']);
  assert.equal(res.missingCount, 2);
  assert.deepEqual(res.docStatus.map(d => d.status), ['rejected', 'expired']);
});

/* ── Household ── */
test('members inherit household attributes and income is not double counted', () => {
  const head = { id: 'h', full_name: 'Head', age: 45, state: 'Bihar', income_annual: 100000, category: 'sc' };
  const members = [{ id: 'm', name: 'Daughter', relation: 'child', age: 20, occupation: 'student', income_annual: 20000 }];
  const s = scheme([
    rule('citizen.occupation', 'EQ', 'student'), rule('citizen.state', 'EQ', 'Bihar'),
    rule('citizen.category', 'EQ', 'sc'), rule('household.income_annual', 'EQ', 120000)
  ]);
  const p = Engine.evaluateHouseholdPortfolio(head, members, [s], []);
  assert.deepEqual(p.portfolioSchemes.map(x => x.beneficiaries), [['Daughter']]);
  assert.equal(p.memberEvaluations[0].name, 'Head');
});

/* ── Decision references ── */
test('decision references change with any attribute a rule reads', () => {
  const s = scheme([rule('citizen.minority_status', 'EQ', true)]);
  const id = c => Engine.evaluateScheme(c, [], s, []).decisionId;
  assert.notEqual(id({ minority_status: 'yes' }), id({ minority_status: 'no' }));
  assert.equal(id({ minority_status: 'yes' }), id({ minority_status: 'yes' }));
});

test('sha256 matches the reference implementation, including non-ASCII', async () => {
  const { createHash } = await import('node:crypto');
  for (const v of ['', 'abc', 'સુરત ₹', 'x'.repeat(200)]) {
    assert.equal(sha256(v), createHash('sha256').update(v, 'utf8').digest('hex'));
  }
});

/* ── Catalogue ── */
test('partial database rows never replace the verified bundled rules', () => {
  const merged = mergeCatalogue([{ id: 'uuid-1', name: 'Pradhan Mantri Kisan Samman Nidhi', short_name: 'PM-KISAN', benefit: 'x', rules: { occupation: ['farmer'] } }]);
  assert.equal(merged.length, canonicalSeedSchemes.length);
  assert.ok(merged.find(s => s.id === 'pm-kisan-001').ast_rules.rules.length > 0);
});

/* ── Edge function parity ── */
test('the edge function bundles the same engine', () => {
  const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
  for (const file of ['eligibilityEngine.js', 'schemeConditions.js']) {
    assert.equal(read(`../supabase/functions/_shared/${file}`), read(`../src/engine/${file}`), 'run: npm run sync:engine');
  }
});

/* ── Conditions the short rule sets leave out ── */
const statusOf = (persona, id, changes = {}) => {
  const p = STATUTORY_TEST_PERSONAS[persona];
  const scheme = canonicalSeedSchemes.find(s => s.id === id);
  return Engine.evaluateScheme({ ...p.profile, ...changes }, p.household, scheme, p.documents).status;
};
test('maternity and widow schemes test pregnancy and widowhood, not only gender', () => {
  assert.equal(statusOf('senior', 'jsy-013'), 'not_eligible');
  assert.equal(statusOf('woman_head', 'jsy-013'), 'eligible');
  assert.equal(statusOf('woman_head', 'jsy-013', { is_pregnant_or_lactating: undefined }), 'insufficient_data');
  assert.equal(statusOf('woman_head', 'jsy-013', { is_pregnant_or_lactating: 'prefer_not_to_say' }), 'insufficient_data');
  assert.equal(statusOf('senior', 'nsap-ignwps-140'), 'eligible');
  assert.equal(statusOf('senior', 'nsap-ignwps-140', { marital_status: 'married' }), 'not_eligible');
});
test('a scheme with a condition the passport cannot check is never reported as fully eligible', () => {
  assert.equal(statusOf('senior', 'nikshay-015'), 'partially_verified');
  assert.equal(statusOf('farmer', 'pmmsy-006'), 'partially_verified');
  assert.equal(statusOf('farmer', 'pm-kisan-001'), 'eligible');
});
test('cash totals leave out tax deductions, discounts and repeated listings', () => {
  assert.equal(cashBenefit({ benefitAmount: 'Tax Deduction up to ₹2,00,000 & Monthly Annuity' }).annual, 0);
  assert.equal(cashBenefit({ benefitAmount: '₹1,50,000 price discount subsidy' }).oneTime, 0);
  assert.equal(cashBenefit({ schemeId: 'housing-sbm-toilet-grant-170', benefitAmount: '₹12,000 cash grant' }).oneTime, 0);
  assert.equal(cashBenefit({ benefitAmount: '₹1,000 / month' }).annual, 12000);
});
test('known conditions apply to database rows and are safe to apply twice', () => {
  const bundled = canonicalSeedSchemes.find(s => s.id === 'pm-ujjwala-018');
  assert.deepEqual(withKnownConditions(bundled), bundled);
  const row = { id: 'a-uuid', scheme_code: bundled.scheme_code, ast_rules: { combinator: 'AND', rules: [{ field: 'citizen.gender', op: 'EQ', value: 'female' }] } };
  assert.equal(Engine.evaluateScheme({ gender: 'female', has_lpg_connection: 'yes' }, [], row, []).status, 'not_eligible');
});

/* ── Profile persistence ── */
const { toProfileRow, fromProfileRow, mergeExtras, cashBenefit, toHouseholdMember } = await import('../src/utils/profileUtils.js');

test('answers the columns cannot hold are kept without breaking the save', () => {
  const { row, extras } = toProfileRow({ house_ownership: 'semi_pucca', bpl_card: 'not_sure', disability: false, age: '', income_annual: 0, has_aadhaar: true });
  assert.deepEqual(row, { house_ownership: null, bpl_card: null, disability: 'none', age: null, income_annual: 0 });
  const stored = { ...row, passport_metadata: mergeExtras(null, extras) };
  const restored = fromProfileRow(stored);
  assert.equal(restored.house_ownership, 'semi_pucca');
  assert.equal(restored.bpl_card, 'not_sure');
  const next = toProfileRow({ house_ownership: 'pucca' });
  assert.equal(fromProfileRow({ ...stored, ...next.row, passport_metadata: mergeExtras(stored.passport_metadata, next.extras) }).house_ownership, 'pucca');
});

test('an unknown member income stays unknown', () => {
  assert.equal(toHouseholdMember({ name: 'A', relation: 'dependent', income_annual: '' }, 'p').income_annual, null);
  assert.equal(toHouseholdMember({ name: 'A', relation: 'dependent' }, 'p').relation, 'other');
});

test('cash benefits are not built from concatenated digits', () => {
  assert.deepEqual(cashBenefit({ type: 'direct_benefit', benefit_amount: '₹6,000', benefit: '₹6,000 / year in 3 installments' }), { annual: 6000, oneTime: 0 });
  assert.deepEqual(cashBenefit({ type: 'social_pension', benefit_amount: '₹1,000 / month' }), { annual: 12000, oneTime: 0 });
  assert.deepEqual(cashBenefit({ type: 'direct_benefit', benefit_amount: '₹1,000 / year + ₹25,000 Lump Sum' }), { annual: 1000, oneTime: 0 });
  assert.deepEqual(cashBenefit({ type: 'cashless_health_cover', benefit_amount: '₹5,00,000' }), { annual: 0, oneTime: 0 });
});

/* ── Demo mode ── */
const { STATUTORY_TEST_PERSONAS } = await import('../src/data/personas.js');
const { ApplicationsAPI } = await import('../src/api/applicationsApi.js');
const { DocumentsAPI } = await import('../src/api/documentsApi.js');

test('every persona qualifies for the schemes its card advertises', () => {
  const targets = { farmer: /Kisan Samman/, student: /Post.?Matric/, woman_head: /Matru Vandana/, artisan: /Vishwakarma/, senior: /Old Age Pension/ };
  for (const [key, pattern] of Object.entries(targets)) {
    const p = STATUTORY_TEST_PERSONAS[key];
    const res = Engine.evaluateEligibility(p.profile, p.household, canonicalSeedSchemes, p.documents);
    const hit = res.find(r => pattern.test(r.schemeName) && ['eligible', 'partially_verified'].includes(r.status));
    assert.ok(hit, `${key}: ${JSON.stringify(res.filter(r => pattern.test(r.schemeName)).map(r => [r.schemeName, r.status, r.ruleBreakdown.filter(b => b.status !== 'passed').map(b => b.rule)]))}`);
  }
});

test('demo personas can apply once and upload documents', async () => {
  const id = 'demo-student-02';
  const app = await ApplicationsAPI.createApplication(id, 's1', 'Scheme');
  assert.equal((await ApplicationsAPI.fetchUserApplications(id))[0].refNumber, app.refNumber);
  await assert.rejects(ApplicationsAPI.createApplication(id, 's1', 'Scheme'), { code: 'DUPLICATE_APPLICATION' });
  assert.deepEqual(await ApplicationsAPI.fetchUserApplications('demo-senior-05'), []);
  const seed = STATUTORY_TEST_PERSONAS.student.documents;
  const doc = await DocumentsAPI.uploadDocument(id, { name: 'income.pdf', type: 'application/pdf', size: 2048 }, { name: 'Income Certificate', category: 'income' }, seed);
  assert.equal(doc.status, 'uploaded');
  assert.equal(doc.expiryDate, null);
  assert.equal((await DocumentsAPI.fetchUserDocuments(id, seed)).length, seed.length + 1);
  await assert.rejects(DocumentsAPI.uploadDocument(id, { name: 'x.exe', type: 'application/x-msdownload', size: 10 }), /PDF/);
});

test('every landing page example has at least one scheme that fits', async () => {
  const { EXAMPLES, toProfile } = await import('../src/landing/startingAnswers.js');
  for (const { label, answers } of EXAMPLES) {
    const fits = canonicalSeedSchemes.filter(s => Engine.evaluateScheme(toProfile(answers), [], s, []).status === 'eligible');
    assert.ok(fits.length > 0, label);
  }
  assert.equal(toProfile({ ...EXAMPLES[0].answers, age: '' }).age, null, 'an empty age is unknown, not zero');
});
