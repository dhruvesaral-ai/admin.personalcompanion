import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Plus, Trash2, X } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PromptPreview } from '../components/PromptPreview';
import { ConfirmDialog, ErrorBanner, LoadingRows } from '../components/StateViews';
import { api } from '../lib/api';
import {
  EMOJI_OPTIONS,
  GEMINI_LIVE_VOICES,
  PRESENTATION_OPTIONS,
  VERBOSITY_OPTIONS,
  formatEnumLabel,
  type EmojiUsage,
  type ExampleDialogue,
  type Presentation,
  type VerbosityLevel,
} from '../types/api';

type EditorTab = 'identity' | 'behavior' | 'model' | 'preview';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function VoiceEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as EditorTab) || 'identity';

  const [loading, setLoading] = useState(!isNew);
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
  const [tagsText, setTagsText] = useState('');
  const [geminiVoiceName, setGeminiVoiceName] = useState('Aoede');
  const [languageCode, setLanguageCode] = useState('en-US');
  const [sampleAudioUrl, setSampleAudioUrl] = useState('');
  const [speakingStyle, setSpeakingStyle] = useState('');

  const [systemPrompt, setSystemPrompt] = useState('');
  const [tone, setTone] = useState('warm');
  const [warmthLevel, setWarmthLevel] = useState(4);
  const [humorLevel, setHumorLevel] = useState(2);
  const [directnessLevel, setDirectnessLevel] = useState(3);
  const [empathyLevel, setEmpathyLevel] = useState(4);
  const [verbosity, setVerbosity] = useState<VerbosityLevel>('BALANCED');
  const [emojiUsage, setEmojiUsage] = useState<EmojiUsage>('MINIMAL');
  const [doRules, setDoRules] = useState<string[]>(['']);
  const [dontRules, setDontRules] = useState<string[]>(['']);
  const [greetingMessage, setGreetingMessage] = useState('');
  const [exampleDialogues, setExampleDialogues] = useState<ExampleDialogue[]>([]);

  const [chatModelName, setChatModelName] = useState('gemini-3.5-flash-lite');
  const [liveModelName, setLiveModelName] = useState('gemini-live-1');
  const [temperature, setTemperature] = useState(0.8);
  const [topP, setTopP] = useState(0.95);
  const [maxOutputTokens, setMaxOutputTokens] = useState(1024);
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);

  const loadVoice = useCallback(async () => {
    if (isNew || !id) return;
    setLoading(true);
    setError(null);
    try {
      const voice = await api.voices.get(id);
      setName(voice.name);
      setSlug(voice.slug);
      setSlugTouched(true);
      setTagline(voice.tagline ?? '');
      setDescription(voice.description ?? '');
      setPresentation(voice.presentation);
      setTagsText(voice.tags.join(', '));
      setGeminiVoiceName(voice.geminiVoiceName);
      setLanguageCode(voice.languageCode ?? '');
      setSampleAudioUrl(voice.sampleAudioUrl ?? '');
      setSpeakingStyle(voice.speakingStyle ?? '');
      setSystemPrompt(voice.systemPrompt);
      setTone(voice.tone);
      setWarmthLevel(voice.warmthLevel);
      setHumorLevel(voice.humorLevel);
      setDirectnessLevel(voice.directnessLevel);
      setEmpathyLevel(voice.empathyLevel);
      setVerbosity(voice.verbosity);
      setEmojiUsage(voice.emojiUsage);
      setDoRules(voice.doRules.length > 0 ? voice.doRules : ['']);
      setDontRules(voice.dontRules.length > 0 ? voice.dontRules : ['']);
      setGreetingMessage(voice.greetingMessage ?? '');
      setExampleDialogues(Array.isArray(voice.exampleDialogues) ? voice.exampleDialogues : []);
      setChatModelName(voice.chatModelName);
      setLiveModelName(voice.liveModelName);
      setTemperature(voice.temperature);
      setTopP(voice.topP ?? 0.95);
      setMaxOutputTokens(voice.maxOutputTokens ?? 1024);
      setSortOrder(voice.sortOrder);
      setIsActive(voice.isActive);
      setIsDefault(voice.isDefault);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load voice.');
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    void loadVoice();
  }, [loadVoice]);

  function selectTab(next: EditorTab) {
    setSearchParams({ tab: next }, { replace: true });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim() || !slug.trim()) {
      setError('Name and slug are required.');
      selectTab('identity');
      return;
    }

    if (systemPrompt.trim().length < 10) {
      setError('System prompt must be at least 10 characters.');
      selectTab('behavior');
      return;
    }

    const payload: Record<string, unknown> = {
      name: name.trim(),
      slug: slug.trim(),
      tagline: tagline.trim() || undefined,
      description: description.trim() || undefined,
      presentation,
      tags: tagsText
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      geminiVoiceName: geminiVoiceName.trim(),
      languageCode: languageCode.trim() || null,
      sampleAudioUrl: sampleAudioUrl.trim() || null,
      speakingStyle: speakingStyle.trim() || null,
      systemPrompt: systemPrompt.trim(),
      tone: tone.trim() || 'warm',
      warmthLevel,
      humorLevel,
      directnessLevel,
      empathyLevel,
      verbosity,
      emojiUsage,
      doRules: doRules.map((item) => item.trim()).filter(Boolean),
      dontRules: dontRules.map((item) => item.trim()).filter(Boolean),
      greetingMessage: greetingMessage.trim() || null,
      exampleDialogues: exampleDialogues.filter(
        (ex) => ex.user.trim().length > 0 && ex.assistant.trim().length > 0,
      ),
      chatModelName: chatModelName.trim(),
      liveModelName: liveModelName.trim(),
      temperature: Number(temperature),
      topP: Number(topP),
      maxOutputTokens: Number(maxOutputTokens),
      sortOrder: Number(sortOrder) || 0,
      isActive,
      isDefault,
    };

    setSaving(true);
    try {
      if (isNew) {
        const created = await api.voices.create(payload);
        navigate(`/voices/${created.id}`, { replace: true });
      } else if (id) {
        await api.voices.update(id, payload);
        setSuccess('Voice saved.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save voice.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id || isNew) return;
    setDeleting(true);
    setError(null);
    try {
      await api.voices.remove(id);
      navigate('/voices', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete voice.');
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  const previewDraft = {
    systemPrompt,
    tone,
    warmthLevel,
    humorLevel,
    directnessLevel,
    empathyLevel,
    speakingStyle,
    verbosity,
    emojiUsage,
    doRules,
    dontRules,
    exampleDialogues,
    geminiVoiceName,
    languageCode,
  };

  return (
    <>
      <div>
        <Link to="/voices" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to voices</span>
        </Link>
        <header className="page-header">
          <div className="page-header-text">
            <h1>{isNew ? 'New voice' : name || 'Edit voice'}</h1>
            <p className="page-subtitle">
              Configure Gemini Live audio voice, speaking traits, rules, and model parameters.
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

      <div className="groove" role="tablist" aria-label="Voice editor sections">
        {(
          [
            ['identity', 'Identity and audio'],
            ['behavior', 'Behavior'],
            ['model', 'Model'],
            ['preview', 'Prompt preview'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            className={`groove-btn${activeTab === key ? ' is-active' : ''}`}
            onClick={() => selectTab(key)}
          >
            {label}
          </button>
        ))}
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
        <form onSubmit={handleSubmit} noValidate>
          <div className="sheet" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
            {activeTab === 'identity' ? (
              <div className="form-grid">
                <div className="field">
                  <label className="field-label" htmlFor="voice-name">
                    Name
                  </label>
                  <input
                    id="voice-name"
                    className="input"
                    value={name}
                    onChange={(event) => {
                      const next = event.target.value;
                      setName(next);
                      if (!slugTouched) setSlug(slugify(next));
                    }}
                    placeholder="Warm Friend"
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voice-slug">
                    Slug
                  </label>
                  <input
                    id="voice-slug"
                    className="input fig"
                    value={slug}
                    onChange={(event) => {
                      setSlugTouched(true);
                      setSlug(slugify(event.target.value));
                    }}
                    placeholder="warm-friend"
                    required
                  />
                </div>

                <div className="field form-grid--full">
                  <label className="field-label" htmlFor="voice-tagline">
                    Tagline
                  </label>
                  <input
                    id="voice-tagline"
                    className="input"
                    value={tagline}
                    onChange={(event) => setTagline(event.target.value)}
                    placeholder="Easygoing, caring, and always in your corner."
                  />
                </div>

                <div className="field form-grid--full">
                  <label className="field-label" htmlFor="voice-description">
                    Description
                  </label>
                  <textarea
                    id="voice-description"
                    className="textarea"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Explain how this voice sounds and when users might pick it."
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voice-gemini-name">
                    Gemini Live voice name
                  </label>
                  <input
                    id="voice-gemini-name"
                    className="input fig"
                    list="gemini-live-voice-list"
                    value={geminiVoiceName}
                    onChange={(event) => setGeminiVoiceName(event.target.value)}
                    placeholder="Aoede"
                    required
                  />
                  <datalist id="gemini-live-voice-list">
                    {GEMINI_LIVE_VOICES.map((voiceName) => (
                      <option key={voiceName} value={voiceName} />
                    ))}
                  </datalist>
                  <span className="field-hint">
                    Prebuilt voice passed in speechConfig.prebuiltVoiceConfig.
                  </span>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voice-lang">
                    Language code (accent)
                  </label>
                  <input
                    id="voice-lang"
                    className="input fig"
                    value={languageCode}
                    onChange={(event) => setLanguageCode(event.target.value)}
                    placeholder="en-US"
                  />
                  <span className="field-hint">BCP-47 locale like en-US, en-IN, en-GB.</span>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voice-presentation">
                    Presentation
                  </label>
                  <select
                    id="voice-presentation"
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
                  <label className="field-label" htmlFor="voice-order">
                    Sort order
                  </label>
                  <input
                    id="voice-order"
                    className="input fig"
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(event) => setSortOrder(Number(event.target.value))}
                  />
                </div>

                <div className="field form-grid--full">
                  <label className="field-label" htmlFor="voice-sample-url">
                    Sample audio URL
                  </label>
                  <input
                    id="voice-sample-url"
                    className="input"
                    type="url"
                    value={sampleAudioUrl}
                    onChange={(event) => setSampleAudioUrl(event.target.value)}
                    placeholder="https://example.com/samples/warm-friend.mp3"
                  />
                </div>

                <div className="field form-grid--full">
                  <label className="field-label" htmlFor="voice-cadence">
                    Speaking cadence (Gemini Live)
                  </label>
                  <input
                    id="voice-cadence"
                    className="input"
                    value={speakingStyle}
                    onChange={(event) => setSpeakingStyle(event.target.value)}
                    placeholder="relaxed, caring, natural conversational rhythm"
                  />
                </div>

                <div className="field form-grid--full">
                  <label className="field-label" htmlFor="voice-tags">
                    Tags
                  </label>
                  <input
                    id="voice-tags"
                    className="input"
                    value={tagsText}
                    onChange={(event) => setTagsText(event.target.value)}
                    placeholder="friendly, warm, supportive"
                  />
                </div>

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
                  <span>Default voice for new companions</span>
                </label>
              </div>
            ) : null}

            {activeTab === 'behavior' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
                <div className="field">
                  <label className="field-label" htmlFor="voice-system-prompt">
                    System prompt
                  </label>
                  <textarea
                    id="voice-system-prompt"
                    className="textarea"
                    style={{ minHeight: '140px' }}
                    value={systemPrompt}
                    onChange={(event) => setSystemPrompt(event.target.value)}
                    placeholder="Define the core personality, attitude, and conversational voice."
                    required
                  />
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label className="field-label" htmlFor="voice-tone">
                      Tone
                    </label>
                    <input
                      id="voice-tone"
                      className="input"
                      value={tone}
                      onChange={(event) => setTone(event.target.value)}
                      placeholder="warm"
                    />
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="voice-verbosity">
                      Verbosity
                    </label>
                    <select
                      id="voice-verbosity"
                      className="select"
                      value={verbosity}
                      onChange={(event) => setVerbosity(event.target.value as VerbosityLevel)}
                    >
                      {VERBOSITY_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {formatEnumLabel(option)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="voice-emoji">
                      Emoji usage (text mode)
                    </label>
                    <select
                      id="voice-emoji"
                      className="select"
                      value={emojiUsage}
                      onChange={(event) => setEmojiUsage(event.target.value as EmojiUsage)}
                    >
                      {EMOJI_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {formatEnumLabel(option)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="voice-greeting">
                      Greeting message
                    </label>
                    <input
                      id="voice-greeting"
                      className="input"
                      value={greetingMessage}
                      onChange={(event) => setGreetingMessage(event.target.value)}
                      placeholder="Hey! How's your day going?"
                    />
                  </div>
                </div>

                <div className="form-grid">
                  {(
                    [
                      ['warmth', 'Warmth', warmthLevel, setWarmthLevel],
                      ['humor', 'Humor', humorLevel, setHumorLevel],
                      ['directness', 'Directness', directnessLevel, setDirectnessLevel],
                      ['empathy', 'Empathy', empathyLevel, setEmpathyLevel],
                    ] as const
                  ).map(([key, label, value, setter]) => (
                    <div key={key} className="slider-row">
                      <div className="slider-head">
                        <label htmlFor={`trait-${key}`}>{label}</label>
                        <span className="slider-value">{value}/5</span>
                      </div>
                      <input
                        id={`trait-${key}`}
                        type="range"
                        className="range-input"
                        min={1}
                        max={5}
                        step={1}
                        value={value}
                        onChange={(event) => setter(Number(event.target.value))}
                      />
                    </div>
                  ))}
                </div>

                <div className="form-grid">
                  <div className="field">
                    <span className="field-label">Always do rules</span>
                    <div className="list-editor">
                      {doRules.map((rule, index) => (
                        <div key={index} className="list-editor-row">
                          <input
                            className="input"
                            aria-label={`Always do rule ${index + 1}`}
                            value={rule}
                            onChange={(event) => {
                              const next = [...doRules];
                              next[index] = event.target.value;
                              setDoRules(next);
                            }}
                            placeholder="Acknowledge feelings before advising"
                          />
                          <button
                            type="button"
                            className="btn btn--ghost btn--icon"
                            aria-label="Remove rule"
                            onClick={() =>
                              setDoRules(doRules.length > 1 ? doRules.filter((_, i) => i !== index) : [''])
                            }
                          >
                            <X size={15} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        style={{ width: 'fit-content' }}
                        onClick={() => setDoRules([...doRules, ''])}
                      >
                        <Plus size={14} aria-hidden="true" />
                        <span>Add rule</span>
                      </button>
                    </div>
                  </div>

                  <div className="field">
                    <span className="field-label">Never do rules</span>
                    <div className="list-editor">
                      {dontRules.map((rule, index) => (
                        <div key={index} className="list-editor-row">
                          <input
                            className="input"
                            aria-label={`Never do rule ${index + 1}`}
                            value={rule}
                            onChange={(event) => {
                              const next = [...dontRules];
                              next[index] = event.target.value;
                              setDontRules(next);
                            }}
                            placeholder="Do not sound overly formal"
                          />
                          <button
                            type="button"
                            className="btn btn--ghost btn--icon"
                            aria-label="Remove rule"
                            onClick={() =>
                              setDontRules(
                                dontRules.length > 1 ? dontRules.filter((_, i) => i !== index) : [''],
                              )
                            }
                          >
                            <X size={15} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        style={{ width: 'fit-content' }}
                        onClick={() => setDontRules([...dontRules, ''])}
                      >
                        <Plus size={14} aria-hidden="true" />
                        <span>Add rule</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">Example dialogues</span>
                  <div className="list-editor">
                    {exampleDialogues.map((example, index) => (
                      <div key={index} className="dialogue-row">
                        <div className="list-editor-row">
                          <input
                            className="input"
                            aria-label={`Example ${index + 1} user line`}
                            value={example.user}
                            onChange={(event) => {
                              const next = [...exampleDialogues];
                              next[index] = { ...next[index], user: event.target.value };
                              setExampleDialogues(next);
                            }}
                            placeholder="User says..."
                          />
                          <button
                            type="button"
                            className="btn btn--ghost btn--icon"
                            aria-label="Remove example"
                            onClick={() =>
                              setExampleDialogues(exampleDialogues.filter((_, i) => i !== index))
                            }
                          >
                            <X size={15} aria-hidden="true" />
                          </button>
                        </div>
                        <textarea
                          className="textarea"
                          style={{ minHeight: '64px' }}
                          aria-label={`Example ${index + 1} assistant reply`}
                          value={example.assistant}
                          onChange={(event) => {
                            const next = [...exampleDialogues];
                            next[index] = { ...next[index], assistant: event.target.value };
                            setExampleDialogues(next);
                          }}
                          placeholder="Companion replies..."
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      style={{ width: 'fit-content' }}
                      onClick={() =>
                        setExampleDialogues([...exampleDialogues, { user: '', assistant: '' }])
                      }
                    >
                      <Plus size={14} aria-hidden="true" />
                      <span>Add example</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab === 'model' ? (
              <div className="form-grid">
                <div className="field">
                  <label className="field-label" htmlFor="voice-chat-model">
                    Text chat model
                  </label>
                  <input
                    id="voice-chat-model"
                    className="input fig"
                    value={chatModelName}
                    onChange={(event) => setChatModelName(event.target.value)}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voice-live-model">
                    Gemini Live model
                  </label>
                  <input
                    id="voice-live-model"
                    className="input fig"
                    value={liveModelName}
                    onChange={(event) => setLiveModelName(event.target.value)}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voice-temperature">
                    Temperature
                  </label>
                  <input
                    id="voice-temperature"
                    className="input fig"
                    type="number"
                    min={0}
                    max={2}
                    step={0.05}
                    value={temperature}
                    onChange={(event) => setTemperature(Number(event.target.value))}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voice-topp">
                    Top P
                  </label>
                  <input
                    id="voice-topp"
                    className="input fig"
                    type="number"
                    min={0}
                    max={1}
                    step={0.05}
                    value={topP}
                    onChange={(event) => setTopP(Number(event.target.value))}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voice-max-tokens">
                    Max output tokens
                  </label>
                  <input
                    id="voice-max-tokens"
                    className="input fig"
                    type="number"
                    min={64}
                    max={8192}
                    step={64}
                    value={maxOutputTokens}
                    onChange={(event) => setMaxOutputTokens(Number(event.target.value))}
                  />
                </div>
              </div>
            ) : null}

            {activeTab === 'preview' ? <PromptPreview draft={previewDraft} /> : null}

            <div className="save-bar">
              <span className="inline-note">
                Keep system prompts concise so Gemini Live audio turns stay responsive.
              </span>
              <div className="page-actions">
                <Link to="/voices" className="btn btn--secondary">
                  Cancel
                </Link>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Saving…' : isNew ? 'Create voice' : 'Save changes'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this voice?"
        description="Voices assigned to active companions or past conversations cannot be deleted until reassigned."
        busy={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
