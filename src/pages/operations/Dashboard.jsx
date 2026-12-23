import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, BarChart3, ClipboardList, PlusCircle, Users } from 'lucide-react';
import { supabase } from '../../api/supabaseClient';
import { AuditAPI } from '../../api/auditApi';
import { SchemeRegistryAPI } from '../../api/registryApi';
import { useAuth } from '../../context/AuthContext';
import { useSchemes } from '../../context/SchemeContext';
import { EmptyState, ErrorNote } from '../../components/common/PageStates';
import { formatAuditDetails } from './AuditLogs';

const HUBS = [
  { to: '/operations/users', label: 'Users and roles', hint: 'Who can access which portal', icon: Users },
  { to: '/operations/registry', label: 'Scheme registry', hint: 'Browse and revise schemes', icon: ClipboardList },
  { to: '/operations/analytics', label: 'Usage analytics', hint: 'From sign-up to application', icon: BarChart3 },
  { to: '/operations/system-health', label: 'System health', hint: 'Database and engine checks', icon: Activity }
];

export default function OpsDashboard() {
  const { isDemo } = useAuth();
  const { schemes } = useSchemes();
  const [data, setData] = useState({ pending: null, stats: null, events: null });
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const stats = isDemo ? Promise.resolve(null) : supabase.rpc('platform_stats').then(({ data: d, error: e }) => {
      if (e) throw new Error(e.message);
      return d;
    });
    Promise.allSettled([SchemeRegistryAPI.fetchVerificationQueue('PENDING'), stats, AuditAPI.fetch(5)]).then(([queue, platform, events]) => {
      if (!active) return;
      setData({ pending: queue.value?.length ?? null, stats: platform.value ?? null, events: events.value ?? [] });
      setError([queue, platform, events].find(r => r.status === 'rejected')?.reason?.message || null);
    });
    return () => { active = false; };
  }, [isDemo]);

  const live = value => (isDemo ? 'Live only' : value === undefined || value === null ? '—' : value.toLocaleString('en-IN'));
  const kpis = [
    { label: 'Schemes in the registry', value: schemes.length, hint: `${schemes.filter(s => s.government_level === 'state').length} state, ${schemes.filter(s => s.government_level !== 'state').length} central`, color: 'text-green' },
    { label: 'Proposals to review', value: data.pending ?? '—', hint: isDemo ? 'Illustrative proposals' : 'Awaiting a decision', color: 'text-amber' },
    { label: 'Accounts', value: live(data.stats?.accounts), hint: 'Registered users', color: 'text-blue', small: isDemo },
    { label: 'Applications', value: live(data.stats?.applications), hint: 'Submitted through Saarthi', color: 'text-gold', small: isDemo }
  ];

  return (
    <div>
      <header className="ops-page-header ops-row">
        <div>
          <h1 className="ops-page-title">Operations</h1>
          <p className="ops-page-subtitle">Registry, access and platform status at a glance.</p>
        </div>
        <Link to="/operations/add-scheme" className="btn btn-primary btn-sm"><PlusCircle size={14} /> Add scheme</Link>
      </header>

      <ErrorNote message={error} />

      <div className="ops-kpi-strip">
        {kpis.map(k => (
          <div key={k.label} className="ops-kpi-card">
            <div className="ops-kpi-label">{k.label}</div>
            <div className={`ops-kpi-value ${k.color}`} style={k.small ? { fontSize: '18px', lineHeight: '42px', opacity: 0.7 } : undefined}>{k.value}</div>
            <div className="ops-page-subtitle" style={{ fontSize: '12px' }}>{k.hint}</div>
          </div>
        ))}
      </div>

      <div className="ops-grid-2">
        <section className="ops-card">
          <div className="ops-row" style={{ marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, padding: 0, border: 0 }}>Recent actions</h3>
            <Link to="/operations/audit-logs" style={{ color: '#e8c547', fontSize: '0.8rem' }}>Audit log →</Link>
          </div>
          {data.events?.length === 0 && <EmptyState title="No actions yet">Publishing, reviews and role changes appear here.</EmptyState>}
          <div style={{ display: 'grid', gap: '10px' }}>
            {(data.events || []).map(e => (
              <div key={e.id} className="ops-field">
                <div className="ops-row">
                  <strong style={{ color: '#e8c547', fontSize: '0.82rem' }}>{e.action.replace(/_/g, ' ')}</strong>
                  <span className="ops-page-subtitle" style={{ fontSize: '11px' }}>{new Date(e.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                </div>
                <div className="ops-field-value" style={{ fontSize: '0.8rem', overflowWrap: 'anywhere' }}>{formatAuditDetails(e.details) || e.entityId}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="ops-card">
          <h3>Go to</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
            {HUBS.map(({ to, label, hint, icon: Icon }) => (
              <Link key={to} to={to} className="ops-hub">
                <Icon size={16} color="#e8c547" />
                <span><strong>{label}</strong><small>{hint}</small></span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
