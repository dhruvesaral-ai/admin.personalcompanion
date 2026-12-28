import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingRows } from '../components/StateViews';
import { api } from '../lib/api';
import { formatEnumLabel, type Companion, type User } from '../types/api';

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Not yet';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function UserDetailPage() {
  const { id } = useParams();
  const [user, setUser] = useState<User | null>(null);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [timezone, setTimezone] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [profile, userCompanions] = await Promise.all([
        api.users.get(id),
        api.companions.listByUser(id),
      ]);
      setUser(profile);
      setCompanions(userCompanions);
      setName(profile.name ?? '');
      setPreferredName(profile.preferredName ?? '');
      setTimezone(profile.timezone ?? '');
      setPreferredLanguage(profile.preferredLanguage ?? '');
      setCustomInstructions(profile.customInstructions ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!id) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await api.users.update(id, {
        name: name.trim() || undefined,
        preferredName: preferredName.trim() || undefined,
        timezone: timezone.trim() || undefined,
        preferredLanguage: preferredLanguage.trim() || undefined,
        customInstructions: customInstructions.trim() || undefined,
      });
      setUser(updated);
      setSuccess('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div>
        <Link to="/users" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to users</span>
        </Link>
        <header className="page-header">
          <div className="page-header-text">
            <h1>{user?.name || user?.preferredName || user?.email || user?.phone || 'User'}</h1>
            <p className="page-subtitle">
              Account details, contact verification, and selected companions.
            </p>
          </div>
          {user ? (
            <div className="page-actions">
              <span
                className={`badge ${user.role === 'ADMIN' ? 'badge--settled' : 'badge--outline'}`}
              >
                {formatEnumLabel(user.role)}
              </span>
              <span className={`badge ${user.isActive ? 'badge--success' : 'badge--error'}`}>
                {user.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          ) : null}
        </header>
      </div>

      {error ? <ErrorBanner message={error} onRetry={() => void loadData()} /> : null}
      {success ? (
        <div className="alert alert--success" role="status">
          <span>{success}</span>
        </div>
      ) : null}

      {loading ? (
        <LoadingRows count={4} />
      ) : user ? (
        <div className="dashboard-split">
          <form
            className="sheet"
            style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}
            onSubmit={handleSave}
          >
            <h2>Profile preferences</h2>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="user-name">
                  Full name
                </label>
                <input
                  id="user-name"
                  className="input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="user-preferred">
                  Preferred name
                </label>
                <input
                  id="user-preferred"
                  className="input"
                  value={preferredName}
                  onChange={(event) => setPreferredName(event.target.value)}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="user-timezone">
                  Timezone
                </label>
                <input
                  id="user-timezone"
                  className="input fig"
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                  placeholder="Asia/Kolkata"
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="user-lang">
                  Preferred language
                </label>
                <input
                  id="user-lang"
                  className="input fig"
                  value={preferredLanguage}
                  onChange={(event) => setPreferredLanguage(event.target.value)}
                  placeholder="en-IN"
                />
              </div>

              <div className="field form-grid--full">
                <label className="field-label" htmlFor="user-instructions">
                  Custom companion instructions
                </label>
                <textarea
                  id="user-instructions"
                  className="textarea"
                  value={customInstructions}
                  onChange={(event) => setCustomInstructions(event.target.value)}
                />
              </div>
            </div>

            <div className="save-bar">
              <span className="inline-note">
                Applied to this user&apos;s Gemini systemInstruction.
              </span>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
            <section className="well">
              <div className="panel-header">
                <h2>Account details</h2>
              </div>
              <dl className="kv-list">
                <dt>User ID</dt>
                <dd className="fig">{user.id}</dd>
                <dt>Email</dt>
                <dd>{user.email || 'Not set'}</dd>
                <dt>Email verified</dt>
                <dd className="fig">{formatDateTime(user.emailVerifiedAt)}</dd>
                <dt>Mobile</dt>
                <dd className="fig">{user.phone || 'Not set'}</dd>
                <dt>Phone verified</dt>
                <dd className="fig">{formatDateTime(user.phoneVerifiedAt)}</dd>
                <dt>Last login</dt>
                <dd className="fig">{formatDateTime(user.lastLoginAt)}</dd>
                <dt>Joined</dt>
                <dd className="fig">{formatDateTime(user.createdAt)}</dd>
              </dl>
            </section>

            <section>
              <div className="panel-header">
                <h2>Companions</h2>
              </div>
              {companions.length === 0 ? (
                <EmptyState
                  title="No companion selected"
                  description="This user has not paired a look and voice yet."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Look</th>
                        <th>Voice</th>
                      </tr>
                    </thead>
                    <tbody>
                      {companions.map((companion) => (
                        <tr key={companion.id}>
                          <td>{companion.name || 'Unnamed'}</td>
                          <td>
                            <Link to={`/looks/${companion.lookId}`} className="table-primary">
                              {companion.look.name}
                            </Link>
                          </td>
                          <td>
                            <Link to={`/voices/${companion.voiceId}`} className="table-primary">
                              {companion.voice.name}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </>
  );
}
