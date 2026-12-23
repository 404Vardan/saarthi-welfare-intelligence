import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { SchemesData, nextRuleVersion, parseRules } from '../../api/schemesData';
import { AuditAPI } from '../../api/auditApi';
import { useSchemes } from '../../context/SchemeContext';
import { useToast } from '../../components/common/ToastNotification';
import { formatLabel } from '../../utils/profileUtils';
import { EmptyState } from '../../components/common/PageStates';

export default function OpsSchemeDetail() {
  const { id } = useParams();
  const { schemes, loading, refreshSchemes } = useSchemes();
  const { showToast } = useToast();
  const scheme = schemes.find(s => s.id === id || s.scheme_code?.toLowerCase() === id?.toLowerCase());
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'rules' | 'propose'
  const [changeSummary, setChangeSummary] = useState('');
  const [sourceRef, setSourceRef] = useState('');
  const [rulesJson, setRulesJson] = useState('');
  const [saving, setSaving] = useState(false);

  // Start editing from the rules in force, and again after each publish
  useEffect(() => {
    if (scheme) setRulesJson(JSON.stringify(scheme.ast_rules || {}, null, 2));
  }, [scheme?.id, scheme?.rule_version]);

  const parsed = parseRules(rulesJson);
  const unchanged = Boolean(parsed.ast) && JSON.stringify(parsed.ast) === JSON.stringify(scheme?.ast_rules);

  const handlePublish = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await SchemesData.updateSchemeVersion(scheme.id, { ast_rules: parsed.ast }, changeSummary.trim());
      await AuditAPI.log('PUBLISH_RULE_VERSION', 'schemes', updated.scheme_code, {
        from: scheme.rule_version, to: updated.rule_version, summary: changeSummary.trim(), source: sourceRef.trim()
      });
      await refreshSchemes();
      showToast(`${updated.scheme_code} is now on rule ${updated.rule_version}.`, 'success');
      setChangeSummary('');
      setSourceRef('');
      setActiveTab('rules');
    } catch (err) {
      showToast(`The revision was not published: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!scheme) {
    return loading
      ? <p className="ops-page-subtitle">Loading scheme…</p>
      : <EmptyState title="Scheme not found" action={<Link to="/operations/registry" className="btn btn-primary btn-sm">Back to the registry</Link>}>No scheme has the id “{id}”.</EmptyState>;
  }

  return (
    <div>
      <header className="ops-page-header" style={{ marginBottom: '1.5rem' }}>
        <Link to="/operations/registry" style={{ color: 'rgba(255,255,255,0.65)', fontSize: '13px', textDecoration: 'none', display: 'inline-block', marginBottom: '8px' }}>
          ← Scheme registry
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--brass-gold)', fontWeight: 700 }}>
                {scheme.scheme_code}
              </span>
              <span className="badge" style={{ background: 'var(--paper)', color: 'var(--slate)' }}>
                Rule {scheme.rule_version || 'v1.0'}
              </span>
              <span className="badge badge-eligible">PUBLISHED</span>
            </div>

            <h1 className="ops-page-title" style={{ margin: '4px 0 8px 0' }}>{scheme.official_name || scheme.name}</h1>
            <p className="ops-page-subtitle">
              {scheme.ministry} · {scheme.state === 'All-India' ? 'All India' : scheme.state}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              onClick={() => setActiveTab('propose')}
              className="btn btn-primary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <Plus size={14} /> Revise rules
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          className={`filter-chip ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`filter-chip ${activeTab === 'rules' ? 'active' : ''}`}
          onClick={() => setActiveTab('rules')}
        >
          Rules in force
        </button>
        <button
          className={`filter-chip ${activeTab === 'propose' ? 'active' : ''}`}
          onClick={() => setActiveTab('propose')}
        >
          Revise rules
        </button>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="ops-grid-2">
          <div className="card" style={{ padding: '1.75rem' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--ink-navy)', marginBottom: '1rem' }}>
              About this scheme
            </h3>
            <p style={{ color: 'var(--slate)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              {scheme.description || 'No description recorded.'}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', background: 'var(--paper)', padding: '1.25rem', borderRadius: '6px', border: '1px solid var(--border)' }}>
              <div><strong>Benefit:</strong> {scheme.benefit}</div>
              <div><strong>Category:</strong> {formatLabel(scheme.category)}</div>
              <div><strong>Government Level:</strong> {formatLabel(scheme.government_level)}</div>
              <div><strong>Target Beneficiary:</strong> {scheme.beneficiary_types?.map(formatLabel).join(', ') || 'Not recorded'}</div>
            </div>
          </div>

          <div className="card" style={{ padding: '1.75rem' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--ink-navy)', marginBottom: '1rem' }}>
              Source
            </h3>
            <div style={{ fontSize: '0.85rem', color: 'var(--slate)', lineHeight: 1.6 }}>
              <div><strong>Authority:</strong> {scheme.ministry}</div>
              <div><strong>Rule coverage:</strong> {formatLabel((scheme.rule_completeness || 'VERIFIED').toLowerCase())}</div>
              {scheme.change_note && <div><strong>Last change:</strong> {scheme.change_note}</div>}
              <div style={{ overflowWrap: 'anywhere' }}><strong>Official portal:</strong> {scheme.official_url ? <a href={scheme.official_url} target="_blank" rel="noreferrer" style={{ color: 'var(--seal-vermillion)' }}>{scheme.official_url}</a> : 'Not recorded'}</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Rules AST */}
      {activeTab === 'rules' && (
        <div className="card" style={{ padding: '1.75rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--ink-navy)', marginBottom: '8px' }}>
            Rule {scheme.rule_version || 'v1.0'}
          </h3>
          <pre style={{ background: 'var(--paper)', padding: '1.25rem', borderRadius: '6px', border: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', overflowX: 'auto' }}>
            {JSON.stringify(scheme.ast_rules || {}, null, 2)}
          </pre>
        </div>
      )}

      {/* Tab 3: Propose Revision */}
      {activeTab === 'propose' && (
        <div className="card" style={{ padding: '2rem' }}>
          <h3 style={{ marginBottom: '8px' }}>Publish rule {nextRuleVersion(scheme.rule_version)}</h3>
          <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            Citizens are checked against the new rules as soon as you publish.
          </p>

          <form onSubmit={handlePublish}>
            <div className="form-group">
              <label className="form-label" htmlFor="change-summary">What changes and why</label>
              <input id="change-summary" type="text" className="form-input" value={changeSummary} onChange={e => setChangeSummary(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="source-ref">Official source</label>
              <input id="source-ref" type="text" className="form-input" placeholder="Notification number or link" value={sourceRef} onChange={e => setSourceRef(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rules-json">Rules (JSON)</label>
              <textarea id="rules-json" className="form-input" spellCheck={false} style={{ minHeight: '320px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }} value={rulesJson} onChange={e => setRulesJson(e.target.value)} />
              <p role="status" style={{ fontSize: '0.8rem', marginTop: '6px', color: parsed.error ? 'var(--seal-vermillion)' : 'var(--slate)' }}>
                {parsed.error || (unchanged ? 'Same as the rules in force. Edit them to publish a revision.' : 'Rules are valid.')}
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={saving || Boolean(parsed.error) || unchanged}
              >
                {saving ? 'Publishing…' : 'Publish revision'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
