import { supabase } from './supabaseClient.js';
import { ApplicationsAPI } from './applicationsApi.js';
import { STATUTORY_TEST_PERSONAS } from '../data/personas.js';
import { isDemoSession, readJson } from '../utils/session.js';

const PERSONAS = Object.values(STATUTORY_TEST_PERSONAS);

async function demoApplications() {
  const lists = await Promise.all(PERSONAS.map(async p =>
    (await ApplicationsAPI.fetchUserApplications(p.id)).map(app => ({ ...app, persona: p }))));
  return lists.flat();
}

/** Counts are separate queries, so the totals stay right however many applications there are. */
async function countApplications(statuses) {
  let query = supabase.from('applications').select('id', { count: 'exact', head: true });
  if (statuses) query = query.in('status', statuses);
  const { count, error } = await query;
  if (error) throw new Error(`Applications could not be counted: ${error.message}`);
  return count || 0;
}

export const GovAnalyticsAPI = {
  async fetchApplicationSummary() {
    if (isDemoSession()) {
      const apps = await demoApplications();
      return {
        total: apps.length,
        open: apps.filter(a => ['submitted', 'under_review', 'documents_requested'].includes(a.status)).length,
        approved: apps.filter(a => ['approved', 'disbursed'].includes(a.status)).length,
        recent: apps.slice(0, 5)
      };
    }
    const [total, open, approved, recent] = await Promise.all([
      countApplications(),
      countApplications(['submitted', 'under_review', 'documents_requested']),
      countApplications(['approved', 'disbursed']),
      supabase.from('applications').select('*').order('applied_at', { ascending: false }).limit(5)
    ]);
    if (recent.error) throw new Error(`Applications could not be loaded: ${recent.error.message}`);
    return { total, open, approved, recent: recent.data.map(row => ApplicationsAPI.mapRow(row)) };
  },

  /**
   * Finds one application by its reference number. Officials may read applications and documents,
   * but not citizens' profiles, so a live result carries no personal details.
   */
  async findApplication(reference) {
    const ref = reference.trim().toUpperCase();
    if (isDemoSession()) {
      const app = (await demoApplications()).find(a => a.refNumber === ref);
      if (!app) return null;
      const saved = readJson(`saarthi_documents_${app.persona.id}`);
      return { application: app, applicant: app.persona.name, documents: Array.isArray(saved) ? saved : app.persona.documents };
    }
    const { data, error } = await supabase.from('applications').select('*').eq('reference_number', ref).maybeSingle();
    if (error) throw new Error(`The search failed: ${error.message}`);
    if (!data) return null;
    const docs = await supabase.from('documents').select('id, name, status').eq('profile_id', data.profile_id);
    if (docs.error) throw new Error(`Documents could not be loaded: ${docs.error.message}`);
    return { application: ApplicationsAPI.mapRow(data), applicant: null, documents: docs.data };
  }
};

export default GovAnalyticsAPI;
