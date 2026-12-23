import { supabase } from './supabaseClient.js';
import { isDemoId, readJson, writeJson } from '../utils/session.js';

const storageKey = profileId => `saarthi_applications_${profileId}`;

const formatDate = value => new Date(value || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

// The farmer persona starts with one application so the tracker has something to show
const DEMO_SEED = {
  'demo-farmer-01': [
    {
      id: 'app-seed-001',
      schemeId: 'pm-kisan-001',
      schemeName: 'Pradhan Mantri Kisan Samman Nidhi',
      refNumber: 'SAARTHI-2026-004891',
      status: 'under_review',
      appliedAt: '12 Aug 2026',
      timeline: [
        { label: 'Application Submitted via Saarthi', date: '12 Aug 2026', done: true },
        { label: 'Aadhaar & e-KYC Verified', date: '14 Aug 2026', done: true },
        { label: 'State Land Record Verification', date: 'In Progress', active: true },
        { label: 'DBT Bank Account Disbursement', date: 'Pending' }
      ]
    }
  ]
};

const STAGES = ['Application Submitted via Saarthi', 'Aadhaar & Document Audit', 'Departmental Verification', 'Benefit Direct Disbursement (DBT)'];

export const ApplicationsAPI = {
  // Generate reference number format: SAARTHI-2026-XXXXXX
  generateReferenceNumber() {
    const [random] = crypto.getRandomValues(new Uint32Array(1));
    return `SAARTHI-2026-${100000 + (random % 900000)}`;
  },

  mapRow(app) {
    return {
      id: app.id,
      schemeId: app.scheme_id,
      schemeName: app.scheme_name || 'Government Scheme',
      refNumber: app.reference_number,
      status: app.status || 'submitted',
      appliedAt: formatDate(app.applied_at),
      notes: app.notes,
      timeline: Array.isArray(app.timeline) && app.timeline.length > 0 && app.status === 'submitted'
        ? app.timeline
        : this.getDefaultTimeline(app.applied_at, app.status)
    };
  },

  async fetchUserApplications(profileId) {
    if (!profileId) return [];
    if (isDemoId(profileId)) return readJson(storageKey(profileId)) || DEMO_SEED[profileId] || [];

    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('profile_id', profileId)
      .order('applied_at', { ascending: false });

    if (error) throw new Error(`Applications could not be loaded: ${error.message}`);
    return (data || []).map(app => this.mapRow(app));
  },

  async createApplication(profileId, schemeId, schemeName, notes = '') {
    const existingApps = await this.fetchUserApplications(profileId);
    const existingMatch = existingApps.find(a => String(a.schemeId) === String(schemeId));
    if (existingMatch) {
      const err = new Error(`An application for this scheme already exists under Reference ${existingMatch.refNumber}.`);
      err.code = 'DUPLICATE_APPLICATION';
      err.existingApplication = existingMatch;
      throw err;
    }

    const record = {
      id: `app-${Date.now()}`,
      schemeId,
      schemeName,
      refNumber: this.generateReferenceNumber(),
      status: 'submitted',
      appliedAt: formatDate(),
      timeline: this.getDefaultTimeline(),
      notes
    };

    if (isDemoId(profileId)) {
      writeJson(storageKey(profileId), [record, ...existingApps]);
      return record;
    }

    const { data, error } = await supabase
      .from('applications')
      .insert({
        profile_id: profileId,
        scheme_id: schemeId,
        scheme_name: schemeName,
        reference_number: record.refNumber,
        status: 'submitted',
        notes,
        timeline: record.timeline
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') throw new Error('You have already applied for this scheme.');
      throw new Error(`Application submission failed: ${error.message}`);
    }
    return this.mapRow(data);
  },

  /** Stages reached for a given status; officials change the status, not the stored timeline */
  getDefaultTimeline(dateStr, status = 'submitted') {
    const reached = { submitted: 1, documents_requested: 1, under_review: 2, approved: 3, rejected: 2, disbursed: 4 }[status] ?? 1;
    return STAGES.map((label, i) => {
      if (i === 0) return { label, date: formatDate(dateStr), done: true };
      if (i < reached) return { label, date: 'Completed', done: true };
      if (i === reached) {
        if (status === 'rejected') return { label: 'Not approved by the department', date: 'Closed', active: true };
        return { label, date: status === 'documents_requested' ? 'Documents requested' : 'In Review', active: true };
      }
      return { label, date: status === 'rejected' ? 'Not reached' : 'Pending' };
    });
  }
};

export default ApplicationsAPI;
