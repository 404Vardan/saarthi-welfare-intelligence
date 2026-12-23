/**
 * Saarthi Welfare Passport Intelligence & Completeness Utility
 *
 * Provides:
 * 1. Adaptive completeness scoring (weighted, non-penalizing toward irrelevant optional fields).
 * 2. Scheme-specific missing attribute analyzer (deduplicating missing parameters across evaluated schemes).
 * 3. Canonical Indian States and Union Territories registry.
 * 4. Progressive disclosure metadata model for the 11 welfare dimensions.
 */

export const INDIAN_STATES_AND_UTS = [
  'All-India',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu & Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry'
];

/**
 * Weighted, Relevance-Aware Profile Completeness Engine
 * Does NOT penalize citizens for irrelevant optional fields.
 */
export function calculatePassportCompleteness(profile = {}) {
  if (!profile) return { percentage: 0, level: 'low', summary: 'Profile not started', suggestions: [] };

  let score = 0;
  const suggestions = [];

  // Tier 1: Core Baseline Identity (Weight: 40 points)
  let corePoints = 0;
  if (profile.full_name && profile.full_name.trim().length > 1) corePoints += 8;
  if (profile.age !== undefined && profile.age !== null && profile.age !== '') corePoints += 8;
  if (profile.gender) corePoints += 8;
  if (profile.state) corePoints += 8;
  if (profile.district) corePoints += 4;
  if (profile.occupation) corePoints += 4;
  score += corePoints;

  // Tier 2: Economic & Social Foundation (Weight: 30 points)
  let econPoints = 0;
  const hasIncome = profile.income_annual !== undefined && profile.income_annual !== null && profile.income_annual !== '';
  if (hasIncome) {
    econPoints += 10;
  } else {
    suggestions.push({
      field: 'income_annual',
      section: 'economic',
      label: 'Your Annual Income',
      impact: 'High Impact (unblocks income-capped schemes)'
    });
  }

  if (profile.category) econPoints += 6;
  if (profile.area_type) econPoints += 5;
  if (profile.bank_account !== undefined && profile.bank_account !== null) econPoints += 5;
  if (profile.bpl_card !== undefined && profile.bpl_card !== null) econPoints += 4;
  score += econPoints;

  // Tier 3: Sector & Circumstance Adaptive Relevance (Weight: 20 points)
  // Non-penalizing: Checks what is relevant to THIS citizen
  let sectorPoints = 0;
  const isFarmer = profile.occupation === 'farmer' || profile.is_farmer || profile.is_farmer_involved === 'yes';
  const isStudent = profile.occupation === 'student' || profile.is_student;
  const isSenior = (Number(profile.age) >= 60) || profile.is_senior;

  if (isFarmer) {
    if (profile.land_ownership && profile.land_ownership !== 'not_sure') sectorPoints += 10;
    else suggestions.push({ field: 'land_ownership', section: 'agriculture', label: 'Land Ownership Details', impact: 'Required for PM-KISAN / PMFBY' });

    if (profile.farmer_type || profile.irrigation_type || profile.crop_category) sectorPoints += 10;
    else suggestions.push({ field: 'farmer_type', section: 'agriculture', label: 'Farmer Category', impact: 'Improves agricultural subsidies' });
  } else if (isStudent) {
    if (profile.education || profile.education_level) sectorPoints += 10;
    else suggestions.push({ field: 'education_level', section: 'education', label: 'Education Level', impact: 'Required for scholarships' });

    if (profile.institution_type || profile.course_type) sectorPoints += 10;
    else suggestions.push({ field: 'institution_type', section: 'education', label: 'Institution / Course', impact: 'Improves education grants' });
  } else if (isSenior) {
    sectorPoints += 10; // Auto-qualifies senior baseline
    if (profile.has_pension_enrolment !== undefined || profile.bpl_card) sectorPoints += 10;
    else suggestions.push({ field: 'has_pension_enrolment', section: 'financial', label: 'Existing Pension Status', impact: 'Required for NSAP Old Age Pension' });
  } else {
    // General Citizen: Housing / Employment / Amenities
    if (profile.house_ownership) sectorPoints += 10;
    else suggestions.push({ field: 'house_ownership', section: 'housing', label: 'Housing Condition', impact: 'Improves PMAY matching' });

    if (profile.employment_sector || profile.has_electricity || profile.has_lpg_connection) sectorPoints += 10;
  }
  score += sectorPoints;

  // The three tiers add up to 90 points
  const finalPercentage = Math.min(100, Math.round((score / 90) * 100));

  let summary = 'Basic Profile Started';
  let level = 'low';

  if (finalPercentage >= 80) {
    summary = 'Your profile has enough information for reliable eligibility checks.';
    level = 'high';
  } else if (finalPercentage >= 55) {
    summary = 'Your profile covers the first checks. The suggested answers will settle more schemes.';
    level = 'medium';
  } else {
    summary = 'Answer the suggested questions so schemes can be checked accurately.';
    level = 'low';
  }

  return {
    percentage: finalPercentage,
    summary,
    level,
    suggestions: suggestions.slice(0, 3)
  };
}

const SECTION_FIELDS = {
  basic: ['full_name', 'age', 'gender', 'state', 'district', 'pincode', 'marital_status', 'taluka_block', 'area_type'],
  social: ['category', 'minority_status', 'disability', 'disability_percentage'],
  household: ['household_size', 'is_woman_head'],
  agriculture: ['land_ownership', 'land_holding_acres', 'farmer_type', 'irrigation_type', 'crop_category', 'is_farmer', 'is_farmer_involved', 'owns_livestock', 'is_fisherfolk'],
  education: ['education', 'education_level', 'is_student', 'institution_type', 'course_type', 'is_first_generation_learner', 'receives_scholarship'],
  employment: ['job_seeker', 'is_entrepreneur', 'has_vocational_training', 'has_labour_card', 'eshram_registered'],
  housing: ['house_ownership', 'housing_type', 'has_electricity', 'has_drinking_water', 'has_toilet', 'has_lpg_connection'],
  health: ['has_health_insurance', 'has_pmjay_or_state_cover', 'is_pregnant_or_lactating'],
  financial: ['bank_account', 'jan_dhan_account', 'has_pension_enrolment'],
  benefits: ['existing_benefits']
};

/** Section of the Welfare Passport where a field is edited */
export const sectionOfField = field =>
  Object.keys(SECTION_FIELDS).find(section => SECTION_FIELDS[section].includes(field)) || 'economic';

/**
 * Analyzes evaluated schemes to find high-yield missing attributes.
 * Deduplicates questions across schemes (e.g. asks Annual Income once for 8 schemes).
 */
export function analyzeMissingSchemeAttributes(evaluations = [], profile = {}) {
  const fieldToSchemes = new Map();

  // An answer only matters where the other rules do not already rule the scheme out
  evaluations.filter(ev => ev.status === 'insufficient_data').forEach(ev => {
    // Check rule breakdown for insufficient_data
    const missingRules = (ev.ruleBreakdown || []).filter(r => r.status === 'insufficient_data' || r.isMissingData);

    missingRules.forEach(r => {
      const fieldKey = r.field;
      if (!fieldKey) return;

      if (!fieldToSchemes.has(fieldKey)) {
        fieldToSchemes.set(fieldKey, {
          field: fieldKey,
          ruleLabel: r.rule || fieldKey,
          requiredValue: r.requiredValue,
          schemes: []
        });
      }

      const entry = fieldToSchemes.get(fieldKey);
      if (!entry.schemes.some(s => s.code === ev.schemeCode)) {
        entry.schemes.push({
          id: ev.schemeId,
          code: ev.schemeCode,
          name: ev.schemeName,
          benefit: ev.benefit
        });
      }
    });
  });

  // Map to friendly profile sections and input types
  const prioritized = Array.from(fieldToSchemes.values()).map(item => {
    const cleanField = item.field.replace(/^(citizen|household)\./, '');
    const section = sectionOfField(cleanField);
    const inputType = ['age', 'income_annual', 'land_holding_acres', 'disability_percentage', 'household_size'].includes(cleanField) ? 'number' : 'select';

    return {
      ...item,
      cleanField,
      section,
      inputType,
      schemesCount: item.schemes.length
    };
  });

  // Sort by highest scheme impact first
  prioritized.sort((a, b) => b.schemesCount - a.schemesCount);

  return prioritized;
}
