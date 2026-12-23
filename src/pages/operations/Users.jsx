import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../api/supabaseClient';
import { AuditAPI } from '../../api/auditApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/ToastNotification';
import { EmptyState, ErrorNote, SampleDataNote } from '../../components/common/PageStates';

const ROLES = [
  { value: 'citizen', label: 'Citizen' },
  { value: 'government', label: 'Government' },
  { value: 'admin', label: 'Administrator' },
  { value: 'none', label: 'No access' }
];

const SAMPLE_USERS = [
  { id: 'sample-1', name: 'Ramesh Patel', email: 'ramesh@example.com', role: 'citizen', location: 'Surat, Gujarat' },
  { id: 'sample-2', name: 'Priya Sharma', email: 'priya@example.com', role: 'government', location: 'Gujarat' },
  { id: 'sample-3', name: 'Anand Verma', email: 'anand@example.com', role: 'admin', location: 'Delhi' },
  { id: 'sample-4', name: 'Sunita Devi', email: 'sunita@example.com', role: 'citizen', location: 'Patna, Bihar' },
  { id: 'sample-5', name: 'Meera Iyer', email: 'meera@example.com', role: 'none', location: 'Kollam, Kerala' }
];

const toUser = row => ({
  id: row.id,
  name: row.full_name || 'Name not provided',
  email: row.email || '',
  role: row.role || 'none',
  location: [row.district, row.state].filter(Boolean).join(', '),
  lastSignIn: row.last_sign_in_at
});

export default function OpsUsers() {
  const { user: me, isDemo } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(null);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    if (isDemo) return setUsers(SAMPLE_USERS);
    const { data, error: failure } = await supabase.rpc('list_platform_users');
    if (failure) {
      setUsers([]);
      return setError(`Users could not be loaded: ${failure.message}`);
    }
    return setUsers((data || []).map(toUser));
  }, [isDemo]);

  useEffect(() => { load(); }, [load]);

  const changeRole = async (target, role) => {
    const label = ROLES.find(r => r.value === role).label;
    if (['admin', 'none'].includes(role) && !window.confirm(
      role === 'none' ? `Remove all access for ${target.name}?` : `Make ${target.name} an administrator?`
    )) return;

    setBusyId(target.id);
    if (isDemo) {
      await AuditAPI.log('CHANGE_USER_ROLE', 'user_roles', target.name, { previousRole: target.role, newRole: role });
    } else {
      // The function replaces the role and writes the audit entry in one transaction
      const { error: failure } = await supabase.rpc('set_user_role', { p_user_id: target.id, p_role: role === 'none' ? null : role });
      if (failure) {
        setBusyId(null);
        return showToast(`The role was not changed: ${failure.message}`, 'error');
      }
    }
    setUsers(prev => prev.map(u => (u.id === target.id ? { ...u, role } : u)));
    setBusyId(null);
    return showToast(`${target.name}: ${label}${isDemo ? ' (demo, not saved)' : ''}`, 'success');
  };

  const q = search.toLowerCase().trim();
  const visible = (users || []).filter(u =>
    (roleFilter === 'ALL' || u.role === roleFilter) &&
    (!q || `${u.name} ${u.email} ${u.location}`.toLowerCase().includes(q)));
  const count = role => (users || []).filter(u => role === 'ALL' || u.role === role).length;

  return (
    <div>
      <header className="ops-page-header">
        <h1 className="ops-page-title">Users and Roles</h1>
        <p className="ops-page-subtitle">The role decides which portal an account can open. “No access” locks it out of all of them.</p>
      </header>

      {isDemo && <SampleDataNote>Sample accounts. Changes last until you leave this page.</SampleDataNote>}
      <ErrorNote message={error} onRetry={load} />

      <div className="ops-filters">
        <input type="search" className="form-input" aria-label="Search users" placeholder="Search by name, email or place" value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div className="chip-row">
        {[{ value: 'ALL', label: 'All' }, ...ROLES].map(r => (
          <button key={r.value} type="button" onClick={() => setRoleFilter(r.value)} aria-pressed={roleFilter === r.value} className={`filter-chip ${roleFilter === r.value ? 'active' : ''}`}>
            {r.label} ({count(r.value)})
          </button>
        ))}
      </div>

      {users === null && <p className="ops-page-subtitle">Loading users…</p>}
      {users !== null && !error && visible.length === 0 && <EmptyState title="No users match">Clear the search or choose another role.</EmptyState>}

      {visible.length > 0 && (
        <div className="card table-responsive" style={{ padding: 0 }}>
          <table className="table">
            <thead>
              <tr><th>User</th><th>Role</th><th>Place</th><th>Last sign-in</th></tr>
            </thead>
            <tbody>
              {visible.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.name}{u.id === me?.id && ' (you)'}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>{u.email}</div>
                  </td>
                  <td>
                    <select
                      className="form-select"
                      style={{ width: '150px', padding: '4px 8px' }}
                      aria-label={`Role of ${u.name}`}
                      value={u.role}
                      disabled={busyId === u.id || u.id === me?.id}
                      title={u.id === me?.id ? 'You cannot change your own role' : undefined}
                      onChange={e => changeRole(u, e.target.value)}
                    >
                      {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </td>
                  <td>{u.location || '—'}</td>
                  <td>{u.lastSignIn ? new Date(u.lastSignIn).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
