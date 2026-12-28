import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog, ErrorBanner, LoadingRows } from '../components/StateViews';
import { api } from '../lib/api';
import {
  LOOK_STYLE_OPTIONS,
  PRESENTATION_OPTIONS,
  formatEnumLabel,
  type CompanionVoice,
  type LookStyle,
  type Presentation,
} from '../types/api';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function LookEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();

  const [voices, setVoices] = useState<CompanionVoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [presentation, setPresentation] = useState<Presentation>('NEUTRAL');
  const [style, setStyle] = useState<LookStyle>('STYLIZED_3D');
  const [tagsText, setTagsText] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [portraitUrl, setPortraitUrl] = useState('');
  const [animationUrl, setAnimationUrl] = useState('');
  const [accentColor, setAccentColor] = useState('#8B5CF6');
  const [backgroundColor, setBackgroundColor] = useState('#1E1B4B');
  const [defaultVoiceId, setDefaultVoiceId] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const voiceList = await api.voices.list();
      setVoices(voiceList);

      if (!isNew && id) {
        const look = await api.looks.get(id);
        setName(look.name);
        setSlug(look.slug);
        setSlugTouched(true);
        setTagline(look.tagline ?? '');
        setDescription(look.description ?? '');
        setPresentation(look.presentation);
        setStyle(look.style);
        setTagsText(look.tags.join(', '));
        setThumbnailUrl(look.thumbnailUrl ?? '');
        setAvatarUrl(look.avatarUrl ?? '');
        setPortraitUrl(look.portraitUrl ?? '');
        setAnimationUrl(look.animationUrl ?? '');
        setAccentColor(look.accentColor ?? '#8B5CF6');
        setBackgroundColor(look.backgroundColor ?? '#1E1B4B');
        setDefaultVoiceId(look.defaultVoiceId ?? '');
        setSortOrder(look.sortOrder);
        setIsActive(look.isActive);
        setIsDefault(look.isDefault);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load look.');
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim() || !slug.trim()) {
      setError('Name and slug are required.');
      return;
    }

    const tags = tagsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const payload: Record<string, unknown> = {
      name: name.trim(),
      slug: slug.trim(),
      tagline: tagline.trim() || undefined,
      description: description.trim() || undefined,
      presentation,
      style,
      tags,
      thumbnailUrl: thumbnailUrl.trim() || undefined,
      avatarUrl: avatarUrl.trim() || undefined,
      portraitUrl: portraitUrl.trim() || undefined,
      animationUrl: animationUrl.trim() || undefined,
      accentColor: /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : undefined,
      backgroundColor: /^#[0-9a-fA-F]{6}$/.test(backgroundColor) ? backgroundColor : undefined,
      defaultVoiceId: defaultVoiceId || null,
      sortOrder: Number(sortOrder) || 0,
      isActive,
      isDefault,
    };

    setSaving(true);
    try {
      if (isNew) {
        const created = await api.looks.create(payload);
        navigate(`/looks/${created.id}`, { replace: true });
      } else if (id) {
        await api.looks.update(id, payload);
        setSuccess('Look saved.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save look.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id || isNew) return;
    setDeleting(true);
    setError(null);
    try {
      await api.looks.remove(id);
      navigate('/looks', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete look.');
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  const stageStyle = {
    '--preview-bg': backgroundColor || 'var(--color-board)',
    '--preview-accent': accentColor || 'var(--color-accent)',
  } as CSSProperties;

  const previewImage = thumbnailUrl.trim() || avatarUrl.trim() || portraitUrl.trim();
  const matchedVoice = voices.find((v) => v.id === defaultVoiceId);

  return (
    <>
      <div>
        <Link to="/looks" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to looks</span>
        </Link>
        <header className="page-header">
          <div className="page-header-text">
            <h1>{isNew ? 'New look' : name || 'Edit look'}</h1>
            <p className="page-subtitle">
              Configure appearance, assets, UI theme colors, and recommended voice.
            </p>
          </div>
          {!isNew ? (
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>Delete</span>
            </button>
          ) : null}
        </header>
      </div>

      {error ? <ErrorBanner message={error} /> : null}
      {success ? (
        <div className="alert alert--success" role="status">
          <span>{success}</span>
        </div>
      ) : null}

      {loading ? (
        <LoadingRows count={5} />
      ) : (
        <form className="editor-layout" onSubmit={handleSubmit} noValidate>
          <div className="sheet" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
            <div>
              <h2 className="section-heading">Identity</h2>
              <div className="form-grid">
                <div className="field">
                  <label className="field-label" htmlFor="look-name">
                    Name
                  </label>
                  <input
                    id="look-name"
                    className="input"
                    value={name}
                    onChange={(event) => {
                      const next = event.target.value;
                      setName(next);
                      if (!slugTouched) setSlug(slugify(next));
                    }}
                    placeholder="Aura"
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-slug">
                    Slug
                  </label>
                  <input
                    id="look-slug"
                    className="input fig"
                    value={slug}
                    onChange={(event) => {
                      setSlugTouched(true);
                      setSlug(slugify(event.target.value));
                    }}
                    placeholder="aura"
                    required
                  />
                </div>

                <div className="field form-grid--full">
                  <label className="field-label" htmlFor="look-tagline">
                    Tagline
                  </label>
                  <input
                    id="look-tagline"
                    className="input"
                    value={tagline}
                    onChange={(event) => setTagline(event.target.value)}
                    placeholder="Soft, radiant, and approachable."
                  />
                </div>

                <div className="field form-grid--full">
                  <label className="field-label" htmlFor="look-description">
                    Description
                  </label>
                  <textarea
                    id="look-description"
                    className="textarea"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe this companion's visual mood and character."
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-presentation">
                    Presentation
                  </label>
                  <select
                    id="look-presentation"
                    className="select"
                    value={presentation}
                    onChange={(event) => setPresentation(event.target.value as Presentation)}
                  >
                    {PRESENTATION_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {formatEnumLabel(option)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-style">
                    Visual style
                  </label>
                  <select
                    id="look-style"
                    className="select"
                    value={style}
                    onChange={(event) => setStyle(event.target.value as LookStyle)}
                  >
                    {LOOK_STYLE_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {formatEnumLabel(option)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-voice">
                    Default voice
                  </label>
                  <select
                    id="look-voice"
                    className="select"
                    value={defaultVoiceId}
                    onChange={(event) => setDefaultVoiceId(event.target.value)}
                  >
                    <option value="">None</option>
                    {voices.map((voice) => (
                      <option key={voice.id} value={voice.id}>
                        {voice.name} ({voice.geminiVoiceName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-order">
                    Sort order
                  </label>
                  <input
                    id="look-order"
                    className="input fig"
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(event) => setSortOrder(Number(event.target.value))}
                  />
                </div>

                <div className="field form-grid--full">
                  <label className="field-label" htmlFor="look-tags">
                    Tags
                  </label>
                  <input
                    id="look-tags"
                    className="input"
                    value={tagsText}
                    onChange={(event) => setTagsText(event.target.value)}
                    placeholder="warm, modern, 3d"
                  />
                  <span className="field-hint">Comma-separated labels.</span>
                </div>
              </div>
            </div>

            <div>
              <h2 className="section-heading">Visual assets and colors</h2>
              <div className="form-grid">
                <div className="field">
                  <label className="field-label" htmlFor="look-accent">
                    Accent color
                  </label>
                  <div className="color-input-row">
                    <input
                      type="color"
                      aria-label="Pick accent color"
                      className="color-swatch-input"
                      value={accentColor}
                      onChange={(event) => setAccentColor(event.target.value)}
                    />
                    <input
                      id="look-accent"
                      className="input fig"
                      value={accentColor}
                      onChange={(event) => setAccentColor(event.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-bg">
                    Background color
                  </label>
                  <div className="color-input-row">
                    <input
                      type="color"
                      aria-label="Pick background color"
                      className="color-swatch-input"
                      value={backgroundColor}
                      onChange={(event) => setBackgroundColor(event.target.value)}
                    />
                    <input
                      id="look-bg"
                      className="input fig"
                      value={backgroundColor}
                      onChange={(event) => setBackgroundColor(event.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-thumb">
                    Thumbnail URL
                  </label>
                  <input
                    id="look-thumb"
                    className="input"
                    type="url"
                    value={thumbnailUrl}
                    onChange={(event) => setThumbnailUrl(event.target.value)}
                    placeholder="https://example.com/thumb.webp"
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-avatar">
                    Avatar URL
                  </label>
                  <input
                    id="look-avatar"
                    className="input"
                    type="url"
                    value={avatarUrl}
                    onChange={(event) => setAvatarUrl(event.target.value)}
                    placeholder="https://example.com/avatar.webp"
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-portrait">
                    Portrait URL
                  </label>
                  <input
                    id="look-portrait"
                    className="input"
                    type="url"
                    value={portraitUrl}
                    onChange={(event) => setPortraitUrl(event.target.value)}
                    placeholder="https://example.com/portrait.webp"
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="look-animation">
                    Animation URL
                  </label>
                  <input
                    id="look-animation"
                    className="input"
                    type="url"
                    value={animationUrl}
                    onChange={(event) => setAnimationUrl(event.target.value)}
                    placeholder="https://example.com/idle.mp4"
                  />
                </div>
              </div>
            </div>

            <div>
              <h2 className="section-heading">Visibility</h2>
              <div className="form-grid">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(event) => setIsActive(event.target.checked)}
                  />
                  <span>Active (visible to users)</span>
                </label>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(event) => setIsDefault(event.target.checked)}
                  />
                  <span>Default look for new users</span>
                </label>
              </div>
            </div>

            <div className="save-bar">
              <span className="inline-note">Changes apply immediately after saving.</span>
              <div className="page-actions">
                <Link to="/looks" className="btn btn--secondary">
                  Cancel
                </Link>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Saving…' : isNew ? 'Create look' : 'Save changes'}
                </button>
              </div>
            </div>
          </div>

          <aside className="editor-sticky" aria-label="Live look preview">
            <article className="look-card">
              <div className="look-preview-stage" style={stageStyle}>
                <span className="look-order-tag">#{sortOrder}</span>
                {previewImage ? (
                  <img src={previewImage} alt={name || 'Look preview'} />
                ) : (
                  <div className="look-orb" aria-hidden="true">
                    {(name || 'L').slice(0, 1)}
                  </div>
                )}
              </div>
              <div className="look-card-body">
                <div className="look-card-head">
                  <h2 className="look-card-title">{name || 'Look name'}</h2>
                  {isDefault ? <span className="badge badge--settled">Default</span> : null}
                </div>
                <p className="look-card-tagline">
                  {tagline || 'Your short one-line tagline appears here.'}
                </p>
                <div className="look-meta-row">
                  <span className="badge badge--outline">
                    {formatEnumLabel(presentation)}
                  </span>
                  <span className="badge badge--outline">{formatEnumLabel(style)}</span>
                  {matchedVoice ? <span className="badge">{matchedVoice.name}</span> : null}
                </div>
              </div>
            </article>
            <p className="inline-note">
              Preview card reflecting the colors, style, and paired voice users see when choosing a look.
            </p>
          </aside>
        </form>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this look?"
        description="Looks currently assigned to companions or past conversations cannot be deleted until unassigned."
        busy={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
