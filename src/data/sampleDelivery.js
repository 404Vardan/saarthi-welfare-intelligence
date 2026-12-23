/** Invented figures for the government console. Nothing here describes real delivery. */
const DISTRICTS = [
  { name: 'Anand', state: 'Gujarat', eligible: 54100, reach: 0.858, blockers: [30, 32, 24, 14], action: 'Shorten the e-KYC steps where most applicants give up.' },
  { name: 'Surat', state: 'Gujarat', eligible: 68420, reach: 0.749, blockers: [42, 26, 19, 13], action: 'Run document help camps in textile and artisan clusters.' },
  { name: 'Varanasi', state: 'Uttar Pradesh', eligible: 84200, reach: 0.627, blockers: [48, 25, 15, 12], action: 'Let village offices attest land records electronically.' },
  { name: 'Jodhpur', state: 'Rajasthan', eligible: 61400, reach: 0.682, blockers: [27, 41, 20, 12], action: 'Announce new schemes through panchayats and local radio.' },
  { name: 'Gwalior', state: 'Madhya Pradesh', eligible: 48900, reach: 0.716, blockers: [29, 24, 33, 14], action: 'Add assisted filing desks at Common Service Centres.' },
  { name: 'Kozhikode', state: 'Kerala', eligible: 39200, reach: 0.921, blockers: [22, 21, 25, 32], action: 'Clear the backlog of approved payments.' }
];
export const BLOCKER_LABELS = ['Missing documents', 'Not aware of the scheme', 'Gave up while applying', 'Office or payment delays'];

export const sampleDistricts = DISTRICTS.map(d => {
  const reached = Math.round(d.eligible * d.reach);
  const unreached = d.eligible - reached;
  return {
    ...d,
    id: d.name.toLowerCase(),
    reached,
    unreached,
    gap: Math.round((unreached / d.eligible) * 1000) / 10,
    mainBlocker: BLOCKER_LABELS[d.blockers.indexOf(Math.max(...d.blockers))]
  };
});

export const districtTotals = (districts = sampleDistricts) => {
  const sum = key => districts.reduce((total, d) => total + d[key], 0);
  const eligible = sum('eligible');
  const reached = sum('reached');
  return { eligible, reached, unreached: eligible - reached, coverage: eligible ? Math.round((reached / eligible) * 1000) / 10 : 0 };
};

/** Budget and paid are in ₹ crore; days are the time taken to process an application. */
export const samplePerformance = [
  { code: 'PM-KISAN', name: 'Pradhan Mantri Kisan Samman Nidhi', ministry: 'Agriculture', category: 'agriculture', budget: 60000, paid: 58400, coverage: 94.2, days: 14, target: 21, rating: 94 },
  { code: 'PM-JAY', name: 'Ayushman Bharat PM-JAY', ministry: 'Health and Family Welfare', category: 'health', budget: 7500, paid: 6980, coverage: 88.6, days: 6, target: 10, rating: 96 },
  { code: 'PMAY-G', name: 'Pradhan Mantri Awas Yojana (Gramin)', ministry: 'Rural Development', category: 'housing', budget: 54000, paid: 41200, coverage: 76.3, days: 49, target: 45, rating: 82 },
  { code: 'PM-VISHWAKARMA', name: 'PM Vishwakarma', ministry: 'MSME', category: 'credit', budget: 13000, paid: 8900, coverage: 68.5, days: 16, target: 21, rating: 90 },
  { code: 'PM-SVANIDHI', name: 'PM SVANidhi (street vendors)', ministry: 'Housing and Urban Affairs', category: 'credit', budget: 4500, paid: 4120, coverage: 91.5, days: 7, target: 14, rating: 93 },
  { code: 'PMS-SC', name: 'Post-Matric Scholarship for SC Students', ministry: 'Social Justice', category: 'education', budget: 6200, paid: 5100, coverage: 82.3, days: 34, target: 30, rating: 86 },
  { code: 'APY', name: 'Atal Pension Yojana', ministry: 'Finance', category: 'social_security', budget: 3800, paid: 3650, coverage: 96, days: 3, target: 7, rating: 92 }
];
