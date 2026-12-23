import { supabase } from './supabaseClient.js';
import { SchemesData } from './schemesData.js';
import { AuditAPI } from './auditApi.js';
import { DEMO_REGISTRY_KEYS, isDemoSession, readJson, writeJson } from '../utils/session.js';

// Fields of a scheme that a proposal may change
const PUBLISHABLE = ['ast_rules', 'benefit', 'benefit_amount', 'description', 'documents', 'official_url'];

const sameKey = (a, b) => Boolean(a && b) && String(a).toLowerCase() === String(b).toLowerCase();

/** Two illustrative proposals for the demo operator, built from the rules currently in force. */
function demoProposals(schemes) {
  const byCode = code => schemes.find(s => s.scheme_code === code);
  const kisan = byCode('PM-KISAN');
  const vishwakarma = byCode('PM-VISHWAKARMA');
  const raisedCeiling = kisan && {
    ...kisan.ast_rules,
    rules: kisan.ast_rules.rules.map(r => (r.field === 'household.income_annual'
      ? { ...r, value: 300000, label: 'Annual Household Income Ceiling (₹3 Lakh)' }
      : r))
  };
  return [
    kisan && {
      id: 'demo-proposal-1', scheme: kisan, title: 'Raise the PM-KISAN household income ceiling to ₹3 lakh',
      queueType: 'RULE_CHANGE', priority: 'HIGH', status: 'PENDING', source: 'Illustrative demo proposal', url: null,
      changes: { ast_rules: raisedCeiling }
    },
    vishwakarma && {
      id: 'demo-proposal-2', scheme: vishwakarma, title: 'Add an identity photograph to the PM Vishwakarma proofs',
      queueType: 'RULE_CHANGE', priority: 'MEDIUM', status: 'PENDING', source: 'Illustrative demo proposal', url: null,
      changes: { documents: [...new Set([...vishwakarma.documents, 'Passport Photograph'])] }
    }
  ].filter(Boolean);
}

export const SchemeRegistryAPI = {
  async fetchVerificationQueue(statusFilter = null) {
    const schemes = await SchemesData.fetchAllSchemes();
    let items;

    if (isDemoSession()) {
      const reviews = readJson(DEMO_REGISTRY_KEYS.reviews, {}) || {};
      // A reviewed item keeps the "before" values it was reviewed with
      items = demoProposals(schemes).map(p => ({ ...p, ...(reviews[p.id] || {}) }));
    } else {
      const { data, error } = await supabase
        .from('verification_queue')
        .select('*, scheme_registry(scheme_code, official_name)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(`The review queue could not be loaded: ${error.message}`);
      items = (data || []).map(row => {
        const code = row.scheme_registry?.scheme_code;
        const name = row.scheme_registry?.official_name;
        return {
          id: row.id,
          scheme: schemes.find(s => sameKey(s.scheme_code, code) || sameKey(s.official_name, name)) || null,
          schemeLabel: [code, name].filter(Boolean).join(' · '),
          title: row.title,
          queueType: row.queue_type,
          priority: row.priority,
          status: row.status,
          source: row.detection_source,
          url: row.detection_url,
          reviewNotes: row.review_notes,
          changes: row.proposed_changes || {}
        };
      });
    }

    items = items.map(i => ({ ...i, publishable: Boolean(i.scheme) && PUBLISHABLE.some(k => k in i.changes) }));
    return statusFilter ? items.filter(i => i.status === statusFilter) : items;
  },

  async review(item, status, notes, reviewer) {
    let published = null;
    if (status === 'APPROVED' && item.publishable) {
      const patch = Object.fromEntries(Object.entries(item.changes).filter(([k]) => PUBLISHABLE.includes(k)));
      published = await SchemesData.updateSchemeVersion(item.scheme.id, patch, item.title);
    }

    if (isDemoSession()) {
      const reviews = readJson(DEMO_REGISTRY_KEYS.reviews, {}) || {};
      writeJson(DEMO_REGISTRY_KEYS.reviews, { ...reviews, [item.id]: { status, reviewNotes: notes, scheme: item.scheme } });
    } else {
      const { data, error } = await supabase
        .from('verification_queue')
        .update({ status, reviewed_by: reviewer, reviewed_at: new Date().toISOString(), review_notes: notes })
        .eq('id', item.id)
        .select('id');
      if (error) throw new Error(error.message);
      if (!data?.length) throw new Error('The review was not saved. Check that your account is an administrator.');
    }

    await AuditAPI.log(status === 'APPROVED' ? 'APPROVE_PROPOSAL' : 'REJECT_PROPOSAL', 'verification_queue', item.id, {
      title: item.title, notes, ...(published ? { publishedVersion: published.rule_version } : {})
    });
    return { published };
  }
};

export default SchemeRegistryAPI;
