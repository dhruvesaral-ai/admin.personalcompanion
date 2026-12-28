import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingRows } from '../components/StateViews';
import { api } from '../lib/api';
import { formatEnumLabel, type CompanionLook } from '../types/api';

export function LooksPage() {
  const [looks, setLooks] = useState<CompanionLook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadLooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setLooks(await api.looks.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load companion looks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLooks();
  }, [loadLooks]);

  async function toggleActive(look: CompanionLook) {
    setTogglingId(look.id);
    setError(null);
    try {
      const updated = await api.looks.update(look.id, { isActive: !look.isActive });
      setLooks((prev) => prev.map((item) => (item.id === look.id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update look status.');
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-text">
          <h1>Looks</h1>
          <p className="page-subtitle">
            Visual presets that define how your companion appears in the app.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/looks/new" className="btn btn--primary">
            <Plus size={15} aria-hidden="true" />
            <span>New look</span>
          </Link>
        </div>
      </header>

      {error ? <ErrorBanner message={error} onRetry={() => void loadLooks()} /> : null}

      {loading ? (
        <LoadingRows count={3} />
      ) : looks.length === 0 ? (
        <EmptyState
          title="No companion looks yet"
          description="Add your 6 visual looks or run the database seed script to populate starter looks."
          action={
            <Link to="/looks/new" className="btn btn--primary">
              Add first look
            </Link>
          }
        />
      ) : (
        <section className="looks-grid" aria-label="Companion looks">
          {looks.map((look) => {
            const stageStyle = {
              '--preview-bg': look.backgroundColor || 'var(--color-board)',
              '--preview-accent': look.accentColor || 'var(--color-accent)',
            } as CSSProperties;

            const previewSrc = look.thumbnailUrl || look.avatarUrl || look.portraitUrl;

            return (
              <article key={look.id} className="look-card">
                <div className="look-preview-stage" style={stageStyle}>
                  <span className="look-order-tag">#{look.sortOrder}</span>
                  {previewSrc ? (
                    <img src={previewSrc} alt={look.name} />
                  ) : (
                    <div className="look-orb" aria-hidden="true">
                      {look.name.slice(0, 1)}
                    </div>
                  )}
                </div>

                <div className="look-card-body">
                  <div className="look-card-head">
                    <h2 className="look-card-title">{look.name}</h2>
                    {look.isDefault ? (
                      <span className="badge badge--settled">Default</span>
                    ) : null}
                  </div>
                  <p className="look-card-tagline">
                    {look.tagline || 'No tagline added yet.'}
                  </p>
                  <div className="look-meta-row">
                    <span className="badge badge--outline">
                      {formatEnumLabel(look.presentation)}
                    </span>
                    <span className="badge badge--outline">
                      {formatEnumLabel(look.style)}
                    </span>
                    {look.defaultVoice ? (
                      <span className="badge">{look.defaultVoice.name}</span>
                    ) : null}
                  </div>
                </div>

                <div className="look-card-footer">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={togglingId === look.id}
                    onClick={() => void toggleActive(look)}
                  >
                    {look.isActive ? 'Active' : 'Hidden'}
                  </button>
                  <Link to={`/looks/${look.id}`} className="btn btn--secondary btn--sm">
                    Edit
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}
