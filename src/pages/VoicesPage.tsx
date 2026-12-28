import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingRows } from '../components/StateViews';
import { api } from '../lib/api';
import { formatEnumLabel, type CompanionVoice } from '../types/api';

export function VoicesPage() {
  const [voices, setVoices] = useState<CompanionVoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadVoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setVoices(await api.voices.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load voices.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVoices();
    return () => {
      audioRef.current?.pause();
    };
  }, [loadVoices]);

  async function toggleActive(voice: CompanionVoice) {
    setTogglingId(voice.id);
    setError(null);
    try {
      const updated = await api.voices.update(voice.id, { isActive: !voice.isActive });
      setVoices((prev) => prev.map((item) => (item.id === voice.id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update voice status.');
    } finally {
      setTogglingId(null);
    }
  }

  function toggleAudio(voice: CompanionVoice) {
    if (!voice.sampleAudioUrl) return;
    if (playingId === voice.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(voice.sampleAudioUrl);
    audio.onended = () => setPlayingId(null);
    audio.onerror = () => {
      setPlayingId(null);
      setError(`Could not play sample audio for ${voice.name}.`);
    };
    audioRef.current = audio;
    setPlayingId(voice.id);
    void audio.play();
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-text">
          <h1>Voices</h1>
          <p className="page-subtitle">
            Gemini Live speech profiles and conversational behavior rules.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/voices/new" className="btn btn--primary">
            <Plus size={15} aria-hidden="true" />
            <span>New voice</span>
          </Link>
        </div>
      </header>

      {error ? <ErrorBanner message={error} onRetry={() => void loadVoices()} /> : null}

      {loading ? (
        <LoadingRows count={5} />
      ) : voices.length === 0 ? (
        <EmptyState
          title="No companion voices yet"
          description="Create a Gemini Live voice profile with its tone, rules, and prompt settings."
          action={
            <Link to="/voices/new" className="btn btn--primary">
              Add first voice
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Voice</th>
                <th>Gemini voice</th>
                <th>Language</th>
                <th>Tone</th>
                <th>Models</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {voices.map((voice) => (
                <tr key={voice.id}>
                  <td>
                    <Link to={`/voices/${voice.id}`} className="table-primary">
                      {voice.name}
                    </Link>
                    <div className="table-secondary">
                      {voice.tagline || formatEnumLabel(voice.presentation)}
                    </div>
                  </td>
                  <td className="fig">{voice.geminiVoiceName}</td>
                  <td className="fig">{voice.languageCode || 'Auto'}</td>
                  <td>{voice.tone}</td>
                  <td>
                    <div className="table-secondary fig">{voice.liveModelName}</div>
                    <div className="table-secondary fig">{voice.chatModelName}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 'var(--space-2xs)', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`badge ${voice.isActive ? 'badge--success' : 'badge--outline'}`}
                        style={{ border: 0, cursor: 'pointer' }}
                        disabled={togglingId === voice.id}
                        onClick={() => void toggleActive(voice)}
                      >
                        {voice.isActive ? 'Active' : 'Hidden'}
                      </button>
                      {voice.isDefault ? (
                        <span className="badge badge--settled">Default</span>
                      ) : null}
                    </div>
                  </td>
                  <td>
                    <div className="table-actions">
                      {voice.sampleAudioUrl ? (
                        <button
                          type="button"
                          className="btn btn--ghost btn--icon"
                          aria-label={
                            playingId === voice.id
                              ? `Pause sample for ${voice.name}`
                              : `Play sample for ${voice.name}`
                          }
                          onClick={() => toggleAudio(voice)}
                        >
                          {playingId === voice.id ? (
                            <Pause size={15} aria-hidden="true" />
                          ) : (
                            <Play size={15} aria-hidden="true" />
                          )}
                        </button>
                      ) : null}
                      <Link to={`/voices/${voice.id}`} className="btn btn--secondary btn--sm">
                        Edit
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
