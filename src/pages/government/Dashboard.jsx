import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GovAnalyticsAPI } from '../../api/govAnalyticsApi';
import { useAuth } from '../../context/AuthContext';
import { useSchemes } from '../../context/SchemeContext';
import { EmptyState, ErrorNote, SampleDataNote } from '../../components/common/PageStates';
import { sampleDistricts, districtTotals } from '../../data/sampleDelivery';
import { applicationStatus } from '../../utils/citizenStatus';

const Stat = ({ label, value, note }) => (
  <div className="gov-stat-card">
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
    <span className="gov-muted">{note}</span>
  </div>
);
const count = n => n.toLocaleString('en-IN');

export default function GovDashboard() {
  const { isDemo } = useAuth();
  const { schemes } = useSchemes();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSummary(await GovAnalyticsAPI.fetchApplicationSummary());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const totals = districtTotals();
  const widest = [...sampleDistricts].sort((a, b) => b.gap - a.gap).slice(0, 5);
  const figure = key => (summary ? count(summary[key]) : loading ? '…' : '–');
  const source = isDemo ? 'Demo accounts' : 'Filed through Saarthi';

  return (
    <div>
      <div className="gov-head">
        <div>
          <h1 className="gov-page-title">Overview</h1>
          <p className="gov-page-subtitle">Applications filed through Saarthi, and where delivery falls short.</p>
        </div>
        <button type="button" className="ops-btn ops-btn-ghost ops-btn-sm" onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
      </div>
      <ErrorNote message={error} onRetry={load} />

      <div className="gov-kpi-strip">
        <Stat label="Schemes in the registry" value={count(schemes.length)} note="Central and state" />
        <Stat label="Applications" value={figure('total')} note={source} />
        <Stat label="Waiting for a decision" value={figure('open')} note={source} />
        <Stat label="Approved" value={figure('approved')} note={source} />
      </div>

      <div className="gov-grid-2">
        <section className="gov-card">
          <h2 className="gov-card-title">Latest applications</h2>
          {summary?.recent.length === 0 && <EmptyState title="No applications yet">They appear here as citizens apply.</EmptyState>}
          <div className="stack" style={{ gap: '10px' }}>
            {summary?.recent.map(app => (
              <div key={app.id} className="gov-row">
                <div>
                  <strong>{app.schemeName}</strong>
                  <div className="gov-muted"><Link to={`/government/audit?ref=${app.refNumber}`}>{app.refNumber}</Link>, {app.appliedAt}</div>
                </div>
                <span>{applicationStatus(app.status).label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="gov-card">
          <h2 className="gov-card-title">Widest delivery gaps</h2>
          <SampleDataNote>Sample figures for {sampleDistricts.length} districts: {count(totals.eligible)} eligible, {totals.coverage}% reached.</SampleDataNote>
          <div className="gov-table-wrap">
            <table className="gov-table">
              <thead><tr><th>District</th><th>Eligible</th><th>Not reached</th><th>Gap</th></tr></thead>
              <tbody>
                {widest.map(d => (
                  <tr key={d.id}>
                    <td><strong>{d.name}</strong><div className="gov-muted">{d.state}</div></td>
                    <td>{count(d.eligible)}</td>
                    <td>{count(d.unreached)}</td>
                    <td>{d.gap}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ marginTop: '1rem' }}><Link to="/government/districts">See all districts</Link></p>
        </section>
      </div>
    </div>
  );
}
