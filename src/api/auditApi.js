import { supabase } from './supabaseClient.js';
import { DEMO_REGISTRY_KEYS, isDemoSession, readJson, writeJson } from '../utils/session.js';

const MAX_DEMO_EVENTS = 200;

export const AuditAPI = {
  /** Records a privileged action. Returns false when the trail could not be written. */
  async log(action, entityType, entityId, details = {}) {
    if (isDemoSession()) {
      const events = readJson(DEMO_REGISTRY_KEYS.audit, []) || [];
      const event = { id: `demo-${Date.now()}-${events.length}`, action, entityType, entityId, details, createdAt: new Date().toISOString(), actor: 'Demo Operator' };
      return writeJson(DEMO_REGISTRY_KEYS.audit, [event, ...events].slice(0, MAX_DEMO_EVENTS));
    }
    const { error } = await supabase.rpc('log_audit_event', {
      p_action: action, p_entity_type: entityType, p_entity_id: String(entityId), p_details: details
    });
    if (error) console.error('[Saarthi] Audit event was not recorded:', error.message);
    return !error;
  },

  async fetch(limit = 200) {
    if (isDemoSession()) return (readJson(DEMO_REGISTRY_KEYS.audit, []) || []).slice(0, limit);
    const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(limit);
    if (error) throw new Error(`Audit events could not be loaded: ${error.message}`);
    return (data || []).map(e => ({
      id: e.id, action: e.action, entityType: e.entity_type, entityId: e.entity_id,
      details: e.details || {}, createdAt: e.created_at, actor: e.user_id
    }));
  }
};

export default AuditAPI;
