import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingRows } from '../components/StateViews';
import { api } from '../lib/api';
import {
  formatEnumLabel,
  type CompanionLook,
  type CompanionVoice,
  type HealthStatus,
  type User,
} from '../types/api';

function formatDate(iso: string | null): string {
  if (!iso) return 'Never';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DashboardPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [looks, setLooks] = useState<CompanionLook[]>([]);
  const [voices, setVoices] = useState<CompanionVoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, usersRes, looksRes, voicesRes] = await Promise.allSettled([
        api.health(),
        api.users.list(),
        api.looks.list(),
        api.voices.list(),
      ]);

      setHealth(healthRes.status === 'fulfilled' ? healthRes.value : { status: 'error', database: 'disconnected' });

      if (usersRes.status === 'rejected' || looksRes.status === 'rejected' || voicesRes.status === 'rejected') {
        const firstError = [usersRes, looksRes, voicesRes].find(
          (res): res is PromiseRejectedResult => res.status === 'rejected',
        );
        setError(firstError?.reason instanceof Error ? firstError.reason.message : 'Failed to load dashboard data.');
      }

      if (usersRes.status === 'fulfilled') setUsers(usersRes.value);
      if (looksRes.status === 'fulfilled') setLooks(looksRes.value);
      if (voicesRes.status === 'fulfilled') setVoices(voicesRes.value);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeLooks = looks.filter((look) => look.isActive).length;
  const activeVoices = voices.filter((voice) => voice.isActive).length;
  const adminUsers = users.filter((user) => user.role === 'ADMIN').length;
  const recentUsers = users.slice(0, 5);

  return (
    <>
      <header className="page-header">
        <div className="page-header-text">
          <h1>Overview</h1>
          <p className="page-subtitle">
            Manage companion looks, Gemini Live voices, and registered accounts.
          </p>
        </div>
        <div className="page-actions">
          {health ? (
            <span
              className={`badge ${health.database === 'connected' ? 'badge--success' : 'badge--error'}`}
              role="status"
            >
              Database {health.database}
            </span>
          ) : null}
          <Link to="/looks/new" className="btn btn--secondary">
            <Plus size={15} aria-hidden="true" />
            <span>New look</span>
          </Link>
          <Link to="/voices/new" className="btn btn--primary">
            <Plus size={15} aria-hidden="true" />
            <span>New voice</span>
          </Link>
        </div>
      </header>

      {error ? <ErrorBanner message={error} onRetry={() => void loadData()} /> : null}

      {loading ? (
        <LoadingRows count={4} />
      ) : (
        <>
          <section className="stat-strip" aria-label="Workspace counts">
            <div className="stat-item">
              <span className="stat-label">Total users</span>
              <span className="stat-value">{users.length}</span>
              <span className="stat-note">{adminUsers} admin</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Active looks</span>
              <span className="stat-value">{activeLooks}</span>
              <span className="stat-note">{looks.length} total configured</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Active voices</span>
              <span className="stat-value">{activeVoices}</span>
              <span className="stat-note">{voices.length} total configured</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">API status</span>
              <span className="stat-value">
                {health?.status === 'ok' ? 'Ready' : 'Offline'}
              </span>
              <span className="stat-note">
                {health?.database === 'connected' ? 'Postgres connected' : 'Check DATABASE_URL'}
              </span>
            </div>
          </section>

          <div className="dashboard-split">
            <section>
              <div className="panel-header">
                <h2>Recent users</h2>
                <Link to="/users" className="btn btn--ghost btn--sm">
                  View all
                </Link>
              </div>

              {recentUsers.length === 0 ? (
                <EmptyState
                  title="No users yet"
                  description="Users appear here as soon as they verify an email or mobile OTP."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Account</th>
                        <th>Role</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentUsers.map((user) => (
                        <tr key={user.id}>
                          <td>
                            <Link to={`/users/${user.id}`} className="table-primary">
                              {user.name || user.preferredName || user.email || user.phone}
                            </Link>
                            <div className="table-secondary">
                              {user.email || user.phone}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`badge ${user.role === 'ADMIN' ? 'badge--settled' : 'badge--outline'}`}
                            >
                              {formatEnumLabel(user.role)}
                            </span>
                          </td>
                          <td className="fig">{formatDate(user.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <div className="panel-header">
                <h2>Configured voices</h2>
                <Link to="/voices" className="btn btn--ghost btn--sm">
                  Manage
                </Link>
              </div>

              {voices.length === 0 ? (
                <EmptyState
                  title="No voices configured"
                  description="Create your first Gemini Live voice or run the database seed script."
                  action={
                    <Link to="/voices/new" className="btn btn--primary btn--sm">
                      Create voice
                    </Link>
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Voice</th>
                        <th>Gemini name</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {voices.slice(0, 6).map((voice) => (
                        <tr key={voice.id}>
                          <td>
                            <Link to={`/voices/${voice.id}`} className="table-primary">
                              {voice.name}
                            </Link>
                            <div className="table-secondary">{voice.tone}</div>
                          </td>
                          <td className="fig">{voice.geminiVoiceName}</td>
                          <td>
                            <span
                              className={`badge ${voice.isActive ? 'badge--success' : 'badge--outline'}`}
                            >
                              {voice.isActive ? 'Active' : 'Hidden'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
