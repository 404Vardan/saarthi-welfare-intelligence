import React, { useState } from 'react';
import { ExternalLink, FileText, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DocumentsAPI } from '../../api/documentsApi';
import { useToast } from '../../components/common/ToastNotification';
import Modal from '../../components/common/Modal';
import { EmptyState } from '../../components/common/PageStates';
import { documentStatusInfo, expiryText, missingDocuments } from '../../utils/citizenStatus';

const CATEGORIES = [
  ['identity', 'Identity'], ['income', 'Income'], ['land', 'Land'], ['financial', 'Bank'],
  ['household', 'Ration and family'], ['category', 'Caste or category'], ['disability', 'Disability'], ['education', 'Education']
];
const guessCategory = name => {
  const n = name.toLowerCase();
  if (/income|salary/.test(n)) return 'income';
  if (/land|7\/12|khasra|ror/.test(n)) return 'land';
  if (/bank|passbook|account/.test(n)) return 'financial';
  if (/ration|bpl|family/.test(n)) return 'household';
  if (/caste|category|ews|tribe/.test(n)) return 'category';
  if (/disab|udid/.test(n)) return 'disability';
  if (/mark|school|college|enrol|admission|bonafide|fee|degree/.test(n)) return 'education';
  return 'identity';
};

function UploadForm({ initial, onClose }) {
  const { uploadDocument } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', category: 'identity', docNumber: '', expiryDate: '', ...initial });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const bind = field => ({ id: `doc-${field}`, value: form[field], onChange: e => setForm({ ...form, [field]: e.target.value }) });

  const submit = async e => {
    e.preventDefault();
    if (saving) return;
    const problem = DocumentsAPI.validateFile(file);
    if (problem) return setError(problem);
    setSaving(true);
    setError('');
    try {
      const doc = await uploadDocument(file, { name: form.name.trim(), category: form.category, docNumber: form.docNumber.trim() || null, expiryDate: form.expiryDate || null });
      showToast(`${doc.name} was uploaded.`, 'success');
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal title="Upload a document" onClose={onClose} maxWidth={520}>
      <form onSubmit={submit}>
        <div className="form-group">
          <label className="form-label" htmlFor="doc-name">Document name</label>
          <input {...bind('name')} className="form-input" required maxLength={150} placeholder="Income Certificate" onBlur={() => !initial && setForm(f => ({ ...f, category: guessCategory(f.name) }))} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="doc-category">Kind of document</label>
          <select {...bind('category')} className="form-select">{CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="doc-docNumber">Certificate number (optional)</label>
          <input {...bind('docNumber')} className="form-input" maxLength={80} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="doc-expiryDate">Expiry date (leave empty if it does not expire)</label>
          <input {...bind('expiryDate')} type="date" className="form-input" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="doc-file">File (PDF, JPG, PNG or WebP, up to 10 MB)</label>
          <input id="doc-file" type="file" className="form-input" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => { setFile(e.target.files?.[0] || null); setError(''); }} />
        </div>
        {error && <div className="error-note" role="alert">{error}</div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Uploading…' : 'Upload'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function CitizenDocuments() {
  const { documents, evaluations, isDemo } = useAuth();
  const [category, setCategory] = useState('all');
  const [upload, setUpload] = useState(null);

  const missing = missingDocuments(evaluations);
  const shown = category === 'all' ? documents : documents.filter(d => d.category === category);
  const verified = documents.filter(d => ['verified', 'expiring_soon'].includes(d.status)).length;

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Document Vault</h1>
          <p className="page-description">Keep your proofs in one place. Saarthi checks them against each scheme's list.</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setUpload({})}><Plus size={16} /> Upload document</button>
      </header>

      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card"><div className="stat-value">{DocumentsAPI.calculateReadinessScore(documents)}%</div><div className="stat-label">Readiness across identity, income, land, bank and ration proofs</div></div>
        <div className="stat-card"><div className="stat-value">{verified} of {documents.length}</div><div className="stat-label">Verified by an official</div></div>
        <div className="stat-card"><div className="stat-value">{missing.length}</div><div className="stat-label">Still needed for your matches</div></div>
      </div>

      {missing.length > 0 && (
        <section className="card" style={{ marginBottom: '1.5rem' }}>
          <h2 className="section-title">Still needed</h2>
          <div className="stack">
            {missing.slice(0, 5).map(d => (
              <div key={d.name} className="list-row">
                <div><strong>{d.name}</strong><div className="muted">{d.schemes.length} matching scheme{d.schemes.length === 1 ? '' : 's'} ask{d.schemes.length === 1 ? 's' : ''} for it</div></div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setUpload({ name: d.name, category: guessCategory(d.name) })}>Upload</button>
              </div>
            ))}
            {missing.length > 5 && <p className="muted">And {missing.length - 5} more, listed on each scheme's page.</p>}
          </div>
        </section>
      )}

      <div className="chip-row">
        {[['all', 'All'], ...CATEGORIES].map(([id, label]) => (
          <button key={id} type="button" className={`filter-chip ${category === id ? 'active' : ''}`} aria-pressed={category === id} onClick={() => setCategory(id)}>{label}</button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(290px, 100%), 1fr))', gap: '1rem' }}>
        {shown.map(doc => {
          const status = documentStatusInfo(doc.status);
          return (
            <article key={doc.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                <FileText size={20} color="var(--seal-vermillion)" style={{ flexShrink: 0, marginTop: '3px' }} />
                <div style={{ minWidth: 0 }}>
                  <h2 style={{ fontSize: '1rem', overflowWrap: 'anywhere' }}>{doc.name}</h2>
                  {doc.docNumber && <div className="muted" style={{ fontFamily: 'var(--font-mono)', overflowWrap: 'anywhere' }}>{doc.docNumber}</div>}
                </div>
              </div>
              <div><span className={`badge ${status.badge}`}>{status.label}</span></div>
              <div className="muted" style={{ flex: 1 }}>
                <div>Added {doc.uploadedAt}{doc.size ? `, ${doc.size}` : ''}</div>
                {doc.issuingAuthority && <div>Issued by {doc.issuingAuthority}</div>}
                {doc.expiryDate && <div>Valid until {doc.expiryDate} ({expiryText(doc)})</div>}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {doc.fileUrl && doc.fileUrl !== '#' && <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"><ExternalLink size={13} /> Open file</a>}
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setUpload({ name: doc.name, category: doc.category || 'identity', docNumber: doc.docNumber || '' })}>Upload new copy</button>
              </div>
            </article>
          );
        })}
      </div>
      {shown.length === 0 && <EmptyState title="No documents here">Upload a PDF or photo of your certificate to add it.</EmptyState>}
      {isDemo && <p className="muted" style={{ marginTop: '1rem' }}>Demo uploads keep the document details in this browser. The file itself is not stored.</p>}

      {upload && <UploadForm initial={upload.name ? upload : undefined} onClose={() => setUpload(null)} />}
    </div>
  );
}
