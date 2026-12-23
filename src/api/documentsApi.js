import { supabase } from './supabaseClient.js';
import { documentStatus, findDocument } from '../engine/eligibilityEngine.js';
import { isDemoId, readJson, writeJson } from '../utils/session.js';

const storageKey = profileId => `saarthi_documents_${profileId}`;
const SIGNED_URL_SECONDS = 3600;
const EXPIRING_SOON_DAYS = 60;

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

const formatDate = value => new Date(value || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const formatSize = bytes => {
  if (!bytes) return null;
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const daysUntil = date => (date ? Math.ceil((new Date(date) - new Date()) / 86400000) : null);

/** Status shown to the citizen: expiry is computed, never trusted from storage */
const withExpiry = doc => {
  const daysToExpiry = daysUntil(doc.expiryDate);
  let status = documentStatus(doc);
  if (status === 'verified' && daysToExpiry !== null && daysToExpiry <= EXPIRING_SOON_DAYS) status = 'expiring_soon';
  return { ...doc, status, daysToExpiry };
};

const READINESS = { verified: 1, expiring_soon: 0.8, under_review: 0.5, uploaded: 0.3 };

const signedUrl = async path => {
  if (!path || path === '#') return null;
  // Older rows stored a full URL rather than the path inside the private bucket
  const relative = path.includes('/documents/') ? path.split('/documents/')[1] : path;
  const { data, error } = await supabase.storage.from('documents').createSignedUrl(relative, SIGNED_URL_SECONDS);
  return error ? null : data?.signedUrl || null;
};

export const DocumentsAPI = {
  mapRow(d, fileUrl) {
    return withExpiry({
      id: d.id,
      name: d.name,
      category: d.category || 'identity',
      docNumber: d.document_number || null,
      type: d.file_type || null,
      status: d.status || 'uploaded',
      size: formatSize(d.file_size),
      fileUrl,
      uploadedAt: formatDate(d.uploaded_at),
      expiryDate: d.expiry_date || null,
      issuingAuthority: d.issuing_authority || null
    });
  },

  /** @param seed documents a demo persona starts with */
  async fetchUserDocuments(profileId, seed = []) {
    if (!profileId) return [];
    if (isDemoId(profileId)) return (readJson(storageKey(profileId)) || seed).map(withExpiry);

    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('profile_id', profileId)
      .order('uploaded_at', { ascending: false });

    if (error) throw new Error(`Documents could not be loaded: ${error.message}`);
    return Promise.all((data || []).map(async d => this.mapRow(d, await signedUrl(d.file_url).catch(() => null))));
  },

  /** Returns a reason when a file cannot be accepted, otherwise null */
  validateFile(file) {
    if (!file) return 'Choose a file to upload.';
    if (!ACCEPTED_DOCUMENT_TYPES.includes(file.type)) return 'Upload a PDF, JPG, PNG or WebP file.';
    if (file.size === 0) return 'This file is empty.';
    if (file.size > MAX_DOCUMENT_BYTES) return 'The file is larger than 10 MB.';
    return null;
  },

  async uploadDocument(profileId, file, metadata = {}, seed = []) {
    if (!profileId) throw new Error('Sign in to upload documents.');
    const problem = this.validateFile(file);
    if (problem) throw new Error(problem);

    const record = {
      id: crypto.randomUUID(),
      name: metadata.name || file.name.replace(/\.[^/.]+$/, ''),
      category: metadata.category || 'identity',
      docNumber: metadata.docNumber || null,
      type: file.type,
      status: 'uploaded', // only an official can verify
      size: formatSize(file.size),
      fileUrl: null,
      uploadedAt: formatDate(),
      expiryDate: metadata.expiryDate || null,
      issuingAuthority: metadata.issuingAuthority || null
    };

    if (isDemoId(profileId)) {
      const existing = await this.fetchUserDocuments(profileId, seed);
      writeJson(storageKey(profileId), [record, ...existing]);
      return withExpiry(record);
    }

    const safeName = file.name.replace(/[^\w.-]+/g, '_').slice(-80);
    const path = `${profileId}/${Date.now()}_${safeName}`;
    const { error: storageError } = await supabase.storage.from('documents').upload(path, file, { contentType: file.type });
    if (storageError) throw new Error(`The file could not be stored: ${storageError.message}`);

    const { data, error } = await supabase
      .from('documents')
      .insert({
        id: record.id,
        profile_id: profileId,
        name: record.name,
        category: record.category,
        document_number: record.docNumber,
        file_type: file.type,
        file_size: file.size,
        file_url: path,
        status: 'uploaded',
        expiry_date: record.expiryDate,
        issuing_authority: record.issuingAuthority
      })
      .select()
      .single();

    if (error) {
      await supabase.storage.from('documents').remove([path]); // leave no orphaned file behind
      throw new Error(`The document could not be registered: ${error.message}`);
    }
    return this.mapRow(data, await signedUrl(path).catch(() => null));
  },

  /** Vault completeness across the main proof categories */
  calculateReadinessScore(userDocuments = []) {
    const categories = ['identity', 'income', 'land', 'financial', 'household'];
    const total = categories.reduce((sum, category) => {
      const scores = (userDocuments || []).filter(d => d.category === category).map(d => READINESS[documentStatus(d)] || 0);
      return sum + Math.max(0, ...scores);
    }, 0);
    return Math.min(100, Math.round((total / categories.length) * 100));
  },

  /** Share of a scheme's required proofs that are ready, weighted by verification state */
  calculateSchemeDocumentReadiness(requiredDocs = [], userDocuments = []) {
    if (!requiredDocs || requiredDocs.length === 0) return 100;
    const total = requiredDocs.reduce((sum, name) => {
      const match = findDocument(name, userDocuments);
      return sum + (match ? READINESS[documentStatus(match)] || 0 : 0);
    }, 0);
    return Math.round((total / requiredDocs.length) * 100);
  },

  getDetailedDocumentReadiness(requiredDocs = [], userDocuments = []) {
    const items = (requiredDocs || []).map(requirement => {
      const doc = findDocument(requirement, userDocuments);
      const status = doc ? documentStatus(doc).toUpperCase() : 'NOT_UPLOADED';
      return { requirement, status, doc, isReady: ['VERIFIED', 'EXPIRING_SOON'].includes(status) };
    });
    return { score: this.calculateSchemeDocumentReadiness(requiredDocs, userDocuments), items };
  }
};

export default DocumentsAPI;
