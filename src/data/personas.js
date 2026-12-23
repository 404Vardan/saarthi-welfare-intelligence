/**
 * Fictional demo citizens. `income_annual` is the person's own income; the engine adds
 * the income of household members to it.
 */
export const STATUTORY_TEST_PERSONAS = {
  farmer: {
    key: 'farmer',
    id: 'demo-farmer-01',
    name: 'Ramesh Patel',
    role: 'citizen',
    badge: 'Marginal Farmer',
    tagline: 'Land < 2 Acres · Surat, Gujarat · Target: PM-KISAN & PMFBY',
    profile: {
      marital_status: 'married', has_lpg_connection: 'yes', has_electricity: 'yes', has_toilet: 'no', is_farmer_involved: 'yes', irrigation_type: 'partially_irrigated', eshram_registered: 'no', has_labour_card: 'no',
      id: 'demo-farmer-01',
      education: 'secondary',
      ration_card_type: 'phh',
      farmer_type: 'marginal',
      household_size: 3,
      existing_benefits: [],
      bank_account: true,
      minority_status: 'no',
      full_name: 'Ramesh Patel',
      age: 42,
      gender: 'male',
      occupation: 'farmer',
      income_annual: 120000,
      land_ownership: 'below_2_acres',
      land_holding_acres: 1.8,
      house_ownership: 'kuccha',
      area_type: 'rural',
      state: 'Gujarat',
      district: 'Surat',
      pincode: '395007',
      category: 'obc',
      bpl_card: true,
      disability: 'none',
      is_farmer: true,
      is_student: false
    },
    household: [
      { id: 'hh-01', name: 'Kamla Patel', gender: 'female', relation: 'spouse', age: 39, occupation: 'homemaker', income_annual: 0 },
      { id: 'hh-02', name: 'Suresh Patel', gender: 'male', relation: 'child', age: 14, occupation: 'student', income_annual: 0 }
    ],
    documents: [
      { id: 'doc-f1', name: 'Aadhaar Card', category: 'identity', status: 'verified', docNumber: 'XXXX-XXXX-9812', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-f2', name: 'Land Record (7/12 RoR)', category: 'land', status: 'verified', docNumber: 'ROR-GJ-7712', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-f3', name: 'Bank Passbook (DBT Linked)', category: 'financial', status: 'verified', docNumber: 'SBI-991823', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' }
    ]
  },
  student: {
    key: 'student',
    id: 'demo-student-02',
    name: 'Pooja Meghwal',
    role: 'citizen',
    badge: 'SC College Student',
    tagline: 'Undergraduate · Jaipur, Rajasthan · Target: Post-Matric SC Scholarship',
    profile: {
      marital_status: 'unmarried', has_lpg_connection: 'yes', has_electricity: 'yes', has_toilet: 'yes', has_labour_card: 'no',
      id: 'demo-student-02',
      education: 'higher_secondary',
      area_type: 'urban',
      house_ownership: 'rented',
      land_ownership: 'none',
      ration_card_type: 'phh',
      institution_type: 'government',
      is_pregnant_or_lactating: 'no',
      household_size: 2,
      existing_benefits: [],
      bank_account: true,
      minority_status: 'no',
      full_name: 'Pooja Meghwal',
      age: 20,
      gender: 'female',
      occupation: 'student',
      income_annual: 0,
      state: 'Rajasthan',
      district: 'Jaipur',
      pincode: '302001',
      category: 'sc',
      bpl_card: true,
      disability: 'none',
      is_student: true,
      is_farmer: false
    },
    household: [
      { id: 'hh-s1', name: 'Ramkaran Meghwal', gender: 'male', relation: 'parent', age: 48, occupation: 'daily_wage', income_annual: 140000 }
    ],
    documents: [
      { id: 'doc-s1', name: 'Aadhaar Card', category: 'identity', status: 'verified', docNumber: 'XXXX-XXXX-4532', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-s2', name: 'Caste Certificate (SC)', category: 'category', status: 'verified', docNumber: 'SC-RJ-2024-910', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-s3', name: 'College Enrollment & Fee Receipt', category: 'financial', status: 'verified', docNumber: 'COL-2026-881', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' }
    ]
  },
  woman_head: {
    key: 'woman_head',
    id: 'demo-woman-03',
    name: 'Anjali Devi',
    role: 'citizen',
    badge: 'Woman Beneficiary / Mother',
    tagline: 'BPL Mother · Patna, Bihar · Target: PMMVY & PM Ujjwala',
    profile: {
      marital_status: 'married', has_lpg_connection: 'no', has_electricity: 'yes', has_toilet: 'yes', has_labour_card: 'no',
      id: 'demo-woman-03',
      education: 'primary',
      area_type: 'semi_urban',
      house_ownership: 'kuccha',
      land_ownership: 'none',
      ration_card_type: 'phh',
      disability: 'none',
      household_size: 3,
      existing_benefits: [],
      bank_account: true,
      minority_status: 'no',
      full_name: 'Anjali Devi',
      age: 24,
      gender: 'female',
      occupation: 'homemaker',
      income_annual: 0,
      state: 'Bihar',
      district: 'Patna',
      pincode: '800001',
      category: 'obc',
      bpl_card: true,
      is_pregnant_or_lactating: 'yes',
      is_woman_head: true,
      is_student: false,
      is_farmer: false
    },
    household: [
      { id: 'hh-w1', name: 'Manoj Kumar', gender: 'male', relation: 'spouse', age: 27, occupation: 'artisan', income_annual: 90000 },
      { id: 'hh-w2', name: 'Aarav', gender: 'male', relation: 'child', age: 1, occupation: 'none', income_annual: 0 }
    ],
    documents: [
      { id: 'doc-w1', name: 'Aadhaar Card', category: 'identity', status: 'verified', docNumber: 'XXXX-XXXX-6129', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-w2', name: 'Mother Child Protection (MCP) Card', category: 'household', status: 'verified', docNumber: 'MCP-BR-2025', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-w3', name: 'BPL Ration Card', category: 'household', status: 'verified', docNumber: 'BPL-882910', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' }
    ]
  },
  artisan: {
    key: 'artisan',
    id: 'demo-artisan-04',
    name: 'Kallu Mistri',
    role: 'citizen',
    badge: 'Traditional Artisan',
    tagline: 'Carpenter / Woodcraft · Bhopal, MP · Target: PM Vishwakarma',
    profile: {
      marital_status: 'married', has_lpg_connection: 'yes', has_electricity: 'yes', has_toilet: 'yes', eshram_registered: 'no', has_labour_card: 'no',
      id: 'demo-artisan-04',
      education: 'primary',
      area_type: 'urban',
      house_ownership: 'rented',
      land_ownership: 'none',
      ration_card_type: 'nphh',
      disability: 'none',
      household_size: 2,
      existing_benefits: [],
      bank_account: true,
      minority_status: 'no',
      full_name: 'Kallu Mistri',
      age: 34,
      gender: 'male',
      occupation: 'artisan',
      trade: 'carpenter',
      income_annual: 140000,
      state: 'Madhya Pradesh',
      district: 'Bhopal',
      pincode: '462001',
      category: 'obc',
      bpl_card: false,
      is_farmer: false,
      is_student: false
    },
    household: [
      { id: 'hh-a1', name: 'Radha Mistri', gender: 'female', relation: 'spouse', age: 31, occupation: 'homemaker', income_annual: 0 }
    ],
    documents: [
      { id: 'doc-a1', name: 'Aadhaar Card', category: 'identity', status: 'verified', docNumber: 'XXXX-XXXX-3341', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-a2', name: 'Artisan Trade Verification', category: 'identity', status: 'verified', docNumber: 'VISH-MP-9012', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' }
    ]
  },
  senior: {
    key: 'senior',
    id: 'demo-senior-05',
    name: 'Devaki Amma',
    role: 'citizen',
    badge: 'Senior Citizen (68 yrs)',
    tagline: 'BPL Senior · Kollam, Kerala · Target: IGNOAPS Pension',
    profile: {
      marital_status: 'widowed', has_lpg_connection: 'yes', has_electricity: 'yes', has_toilet: 'yes', has_labour_card: 'no',
      id: 'demo-senior-05',
      education: 'none',
      area_type: 'rural',
      house_ownership: 'pucca',
      land_ownership: 'none',
      ration_card_type: 'aay',
      disability: 'none',
      is_pregnant_or_lactating: 'no',
      household_size: 1,
      existing_benefits: [],
      bank_account: true,
      minority_status: 'no',
      full_name: 'Devaki Amma',
      age: 68,
      gender: 'female',
      occupation: 'homemaker',
      income_annual: 36000,
      state: 'Kerala',
      district: 'Kollam',
      pincode: '691001',
      category: 'general',
      bpl_card: true,
      is_senior: true,
      is_farmer: false,
      is_student: false
    },
    household: [],
    documents: [
      { id: 'doc-sn1', name: 'Aadhaar Card (Age Proof 68)', category: 'identity', status: 'verified', docNumber: 'XXXX-XXXX-1102', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-sn2', name: 'BPL Ration Card', category: 'household', status: 'verified', docNumber: 'BPL-KL-7728', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' },
      { id: 'doc-sn3', name: 'Bank Passbook (DBT)', category: 'financial', status: 'verified', docNumber: 'CANARA-88192', uploadedAt: '10 Jan 2026', issuingAuthority: 'Sample record' }
    ]
  }
};
