import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingRows } from '../components/StateViews';
import { api } from '../lib/api';
import { formatEnumLabel, type User } from '../types/api';

function formatDate(iso: string | null): string {
  if (!iso) return 'Never';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function UsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const query = searchParams.get('q') ?? '';
  const roleFilter = searchParams.get('role') ?? 'ALL';
  const statusFilter = searchParams.get('status') ?? 'ALL';

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await api.users.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  function updateParam(key: string, value: string, defaultValue: string) {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== 'ALL' && user.role !== roleFilter) return false;
      if (statusFilter === 'ACTIVE' && !user.isActive) return false;
      if (statusFilter === 'INACTIVE' && user.isActive) return false;
      if (!q) return true;
      const hay = [user.name, user.preferredName, user.email, user.phone]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [users, query, roleFilter, statusFilter]);

  return (
    <>
      <header className="page-header">
        <div className="page-header-text">
          <h1>Users</h1>
          <p className="page-subtitle">
            Accounts verified via email (Resend) or mobile OTP.
          </p>
        </div>
        <span className="badge badge--outline fig">{filteredUsers.length} shown</span>
      </header>

      <div className="filter-bar">
        <div className="filter-search">
          <Search size={15} className="filter-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="input"
            aria-label="Search users"
            placeholder="Search name, email, or phone"
            value={query}
            onChange={(event) => updateParam('q', event.target.value, '')}
          />
        </div>

        <select
          className="select filter-select"
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(event) => updateParam('role', event.target.value, 'ALL')}
        >
          <option value="ALL">All roles</option>
          <option value="USER">User</option>
          <option value="ADMIN">Admin</option>
        </select>

        <select
          className="select filter-select"
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => updateParam('status', event.target.value, 'ALL')}
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {error ? <ErrorBanner message={error} onRetry={() => void loadUsers()} /> : null}

      {loading ? (
        <LoadingRows count={5} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          title="No matching users"
          description={
            users.length === 0
              ? 'No accounts have signed in yet. Users are created automatically on OTP verification.'
              : 'Try clearing your search or changing the role and status filters.'
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Verification</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last login</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td>
                    <Link to={`/users/${user.id}`} className="table-primary">
                      {user.name || user.preferredName || 'Unnamed user'}
                    </Link>
                    <div className="table-secondary">
                      {user.email || user.phone || 'No contact'}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 'var(--space-2xs)', flexWrap: 'wrap' }}>
                      {user.email ? (
                        <span
                          className={`badge ${user.emailVerifiedAt ? 'badge--success' : 'badge--outline'}`}
                        >
                          {user.emailVerifiedAt ? 'Email verified' : 'Email unverified'}
                        </span>
                      ) : null}
                      {user.phone ? (
                        <span
                          className={`badge ${user.phoneVerifiedAt ? 'badge--success' : 'badge--outline'}`}
                        >
                          {user.phoneVerifiedAt ? 'Phone verified' : 'Phone unverified'}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${user.role === 'ADMIN' ? 'badge--settled' : 'badge--outline'}`}
                    >
                      {formatEnumLabel(user.role)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${user.isActive ? 'badge--success' : 'badge--error'}`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="fig">{formatDate(user.lastLoginAt)}</td>
                  <td>
                    <div className="table-actions">
                      <Link to={`/users/${user.id}`} className="btn btn--secondary btn--sm">
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
