import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { RotateCcw, Send } from 'lucide-react';
import { EmptyState, ErrorBanner, LoadingRows } from '../components/StateViews';
import { api } from '../lib/api';
import type { CompanionLook, CompanionVoice, PlaygroundHistoryItem } from '../types/api';

interface ChatTurn {
  role: 'user' | 'model';
  content: string;
  modelName?: string;
  latencyMs?: number;
  totalTokens?: number | null;
}

export function PlaygroundPage() {
  const [looks, setLooks] = useState<CompanionLook[]>([]);
  const [voices, setVoices] = useState<CompanionVoice[]>([]);
  const [lookId, setLookId] = useState('');
  const [voiceId, setVoiceId] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [systemInstruction, setSystemInstruction] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const loadOptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [lookList, voiceList] = await Promise.all([api.looks.list(), api.voices.list()]);
      setLooks(lookList);
      setVoices(voiceList);

      const defaultLook = lookList.find((l) => l.isDefault) ?? lookList[0];
      const defaultVoice =
        (defaultLook?.defaultVoiceId
          ? voiceList.find((v) => v.id === defaultLook.defaultVoiceId)
          : undefined) ??
        voiceList.find((v) => v.isDefault) ??
        voiceList[0];

      if (defaultLook) setLookId(defaultLook.id);
      if (defaultVoice) {
        setVoiceId(defaultVoice.id);
        if (defaultVoice.greetingMessage) {
          setTurns([
            {
              role: 'model',
              content: defaultVoice.greetingMessage,
              modelName: defaultVoice.chatModelName,
            },
          ]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load looks and voices.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, sending]);

  const selectedLook = looks.find((l) => l.id === lookId) ?? null;
  const selectedVoice = voices.find((v) => v.id === voiceId) ?? null;

  function resetChatForVoice(nextVoiceId: string) {
    setVoiceId(nextVoiceId);
    setError(null);
    setSystemInstruction('');
    const nextVoice = voices.find((v) => v.id === nextVoiceId);
    setTurns(
      nextVoice?.greetingMessage
        ? [
            {
              role: 'model',
              content: nextVoice.greetingMessage,
              modelName: nextVoice.chatModelName,
            },
          ]
        : [],
    );
  }

  function handleLookChange(nextLookId: string) {
    setLookId(nextLookId);
    const nextLook = looks.find((l) => l.id === nextLookId);
    if (nextLook?.defaultVoiceId && voices.some((v) => v.id === nextLook.defaultVoiceId)) {
      resetChatForVoice(nextLook.defaultVoiceId);
    }
  }

  async function submitMessage() {
    const trimmed = input.trim();
    if (!trimmed || !voiceId || sending) return;

    const history: PlaygroundHistoryItem[] = turns.map((t) => ({
      role: t.role,
      content: t.content,
    }));

    setError(null);
    setInput('');
    setTurns((prev) => [...prev, { role: 'user', content: trimmed }]);
    setSending(true);

    try {
      const response = await api.playground.chat({
        voiceId,
        lookId: lookId || undefined,
        message: trimmed,
        history,
      });

      setSystemInstruction(response.systemInstruction);
      setTurns((prev) => [
        ...prev,
        {
          role: 'model',
          content: response.reply,
          modelName: response.modelName,
          latencyMs: response.latencyMs,
          totalTokens: response.usage.totalTokens,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gemini request failed.');
      setInput(trimmed);
      setTurns((prev) => prev.slice(0, -1));
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submitMessage();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitMessage();
    }
  }

  const orbStyle = {
    '--preview-bg': selectedLook?.backgroundColor || 'var(--color-board)',
    '--preview-accent': selectedLook?.accentColor || 'var(--color-accent)',
  } as CSSProperties;

  return (
    <>
      <header className="page-header">
        <div className="page-header-text">
          <h1>Playground</h1>
          <p className="page-subtitle">
            Test any look and voice combination live against Gemini before publishing changes.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn--secondary"
            disabled={sending || !voiceId}
            onClick={() => resetChatForVoice(voiceId)}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Reset chat</span>
          </button>
        </div>
      </header>

      {error ? <ErrorBanner message={error} onRetry={voices.length === 0 ? () => void loadOptions() : undefined} /> : null}

      {loading ? (
        <LoadingRows count={4} />
      ) : voices.length === 0 ? (
        <EmptyState
          title="No voices available"
          description="Create or seed at least one companion voice before testing in the playground."
        />
      ) : (
        <div className="editor-layout">
          <section className="playground-panel" aria-label="Live conversation">
            <div className="chat-thread" role="log" aria-live="polite">
              {turns.length === 0 ? (
                <p className="inline-note">
                  Send a message below to test {selectedVoice?.name || 'this voice'}.
                </p>
              ) : (
                turns.map((turn, index) => (
                  <div
                    key={index}
                    className={`chat-turn ${turn.role === 'user' ? 'chat-turn--user' : 'chat-turn--model'}`}
                  >
                    <span className="chat-turn-author">
                      {turn.role === 'user'
                        ? 'You'
                        : selectedLook?.name || selectedVoice?.name || 'Companion'}
                    </span>
                    <p className="chat-turn-text">{turn.content}</p>
                    {turn.role === 'model' && (turn.latencyMs !== undefined || turn.totalTokens) ? (
                      <div className="chat-turn-meta fig">
                        {turn.modelName ? <span>{turn.modelName}</span> : null}
                        {turn.latencyMs !== undefined ? <span>{turn.latencyMs} ms</span> : null}
                        {turn.totalTokens ? <span>{turn.totalTokens} tokens</span> : null}
                      </div>
                    ) : null}
                  </div>
                ))
              )}

              {sending ? (
                <div className="chat-turn chat-turn--model" role="status">
                  <span className="chat-turn-author">
                    {selectedLook?.name || selectedVoice?.name || 'Companion'}
                  </span>
                  <p className="inline-note">Thinking…</p>
                </div>
              ) : null}
              <div ref={threadEndRef} />
            </div>

            <form className="chat-composer" onSubmit={handleSubmit}>
              <label htmlFor="playground-input" className="visually-hidden">
                Test message
              </label>
              <textarea
                id="playground-input"
                className="textarea chat-composer-input"
                placeholder="Type a message to test this voice… (Enter to send, Shift+Enter for newline)"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sending || !voiceId}
              />
              <button
                type="submit"
                className="btn btn--primary"
                disabled={sending || !input.trim() || !voiceId}
              >
                <Send size={15} aria-hidden="true" />
                <span>{sending ? 'Sending…' : 'Send'}</span>
              </button>
            </form>
          </section>

          <aside className="editor-sticky" aria-label="Playground configuration">
            <div className="sheet" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              <div className="playground-preview-head" style={orbStyle}>
                <div className="playground-mini-orb" aria-hidden="true">
                  {(selectedLook?.name || 'C').slice(0, 1)}
                </div>
                <div>
                  <h2>{selectedLook?.name || 'No look'}</h2>
                  <p className="inline-note">{selectedVoice?.name || 'No voice'}</p>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="pg-look">
                  Look
                </label>
                <select
                  id="pg-look"
                  className="select"
                  value={lookId}
                  onChange={(event) => handleLookChange(event.target.value)}
                >
                  <option value="">No look selected</option>
                  {looks.map((look) => (
                    <option key={look.id} value={look.id}>
                      {look.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="pg-voice">
                  Voice
                </label>
                <select
                  id="pg-voice"
                  className="select"
                  value={voiceId}
                  onChange={(event) => resetChatForVoice(event.target.value)}
                >
                  {voices.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.name} ({voice.geminiVoiceName})
                    </option>
                  ))}
                </select>
              </div>

              {selectedVoice ? (
                <dl className="kv-list">
                  <dt>Live voice</dt>
                  <dd className="fig">{selectedVoice.geminiVoiceName}</dd>
                  <dt>Locale</dt>
                  <dd className="fig">{selectedVoice.languageCode || 'Auto'}</dd>
                  <dt>Chat model</dt>
                  <dd className="fig">{selectedVoice.chatModelName}</dd>
                  <dt>Live model</dt>
                  <dd className="fig">{selectedVoice.liveModelName}</dd>
                  <dt>Tone</dt>
                  <dd>{selectedVoice.tone}</dd>
                </dl>
              ) : null}
            </div>

            {systemInstruction ? (
              <div className="well">
                <h3 style={{ marginBottom: 'var(--space-xs)' }}>Last compiled prompt</h3>
                <pre className="code-sheet">{systemInstruction}</pre>
              </div>
            ) : null}
          </aside>
        </div>
      )}
    </>
  );
}
