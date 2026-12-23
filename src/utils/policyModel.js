/** A simple made-up model of a farm income transfer of ₹6,000 a year. For illustration only. */
export const POLICY_BASELINE = { incomeLimit: 200000, landCap: 5, includeTenants: false };
const BASE_ELIGIBLE = 84200;
const BENEFIT_PER_YEAR = 6000;

export function simulatePolicy({ incomeLimit, landCap, includeTenants }) {
  const income = (incomeLimit - POLICY_BASELINE.incomeLimit) / POLICY_BASELINE.incomeLimit;
  const eligible = Math.max(0, Math.round(BASE_ELIGIBLE + income * 32000 + (landCap - POLICY_BASELINE.landCap) * 750 + (includeTenants ? 18500 : 0)));
  const change = eligible - BASE_ELIGIBLE;
  return {
    eligible,
    change,
    changePct: Math.round((change / BASE_ELIGIBLE) * 1000) / 10,
    cost: (eligible * BENEFIT_PER_YEAR) / 1e7,
    costChange: (change * BENEFIT_PER_YEAR) / 1e7
  };
}
export const signed = (n, digits = 0) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: digits })}`;
export const signedCrore = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}₹${Math.abs(n).toFixed(1)} Cr`;
