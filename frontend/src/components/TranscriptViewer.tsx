import { Pause, Play } from 'lucide-react';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import type { TranscriptSegment } from './AnalysisProgressBar.types';

export interface TranscriptViewerProps {
  transcript: TranscriptSegment[];
  audioUrl: string | null;
  language: string | null;
  duration: number | null;
  dominantEasing: string | null;
}

const twoDigits = new Intl.NumberFormat('fr-FR', { minimumIntegerDigits: 2 });
const decimalSec = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});

function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${twoDigits.format(mins)}:${twoDigits.format(secs)}`;
}

export function TranscriptViewer({
  transcript,
  audioUrl,
  language,
  duration,
  dominantEasing,
}: TranscriptViewerProps) {
  const {
    audioRef,
    isPlaying,
    currentTime,
    duration: audioDuration,
    toggle,
    seekTo,
  } = useAudioPlayer();

  const totalDuration =
    audioDuration > 0 ? audioDuration : duration && duration > 0 ? duration : 0;

  const activeWordIndex = transcript.findIndex(
    (w) => currentTime >= w.start && currentTime <= w.end,
  );

  const handleWordKeyDown = (
    e: React.KeyboardEvent<HTMLSpanElement>,
    startSeconds: number,
  ) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      seekTo(startSeconds);
    }
  };

  return (
    <section
      aria-label="Transcription"
      className="bg-surface-card border border-border rounded-lg p-5 shadow-[var(--shadow-card)] flex flex-col gap-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-lg font-semibold text-ink-primary">
            Transcription
          </h3>
          {language && (
            <span className="px-2 py-0.5 rounded bg-surface-base border border-border-subtle font-mono text-xs uppercase text-ink-secondary">
              {language}
            </span>
          )}
          {transcript.length > 0 && (
            <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/30 font-mono text-xs text-primary tabular-nums">
              {transcript.length} mot{transcript.length > 1 ? 's' : ''}
            </span>
          )}
          {dominantEasing && (
            <span className="px-2 py-0.5 rounded bg-surface-base border border-border-subtle font-mono text-xs text-ink-muted">
              Mouvement : {dominantEasing}
            </span>
          )}
        </div>
      </div>

      {transcript.length === 0 ? (
        <p className="text-sm text-ink-secondary leading-relaxed">
          Aucune parole détectée. Cette vidéo ne contient pas de piste audio
          exploitable.
        </p>
      ) : (
        <>
          {/* Barre de contrôle audio */}
          <div className="flex items-center gap-3 p-2.5 rounded-md bg-surface-base border border-border-subtle">
            <button
              type="button"
              onClick={toggle}
              disabled={!audioUrl}
              aria-label={isPlaying ? 'Mettre en pause' : 'Lire la transcription audio'}
              className={`focus-ring shrink-0 h-9 w-9 rounded-md inline-flex items-center justify-center transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                audioUrl
                  ? 'bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] cursor-pointer'
                  : 'bg-surface-hover text-ink-muted opacity-50 cursor-not-allowed'
              }`}
            >
              {isPlaying ? (
                <Pause size={16} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Play size={16} strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>

            <span className="font-mono text-sm text-ink-primary tabular-nums">
              {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
            </span>

            {audioUrl && (
              <audio
                ref={audioRef}
                src={audioUrl}
                preload="metadata"
                aria-label="Lecteur audio"
              />
            )}
          </div>

          {/* Flux de mots karaoké cliquables */}
          <p className="text-base leading-relaxed text-ink-secondary">
            {transcript.map((segment, index) => {
              const isActive = index === activeWordIndex;
              return (
                <span key={`${segment.start}-${index}`}>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={() => seekTo(segment.start)}
                    onKeyDown={(e) => handleWordKeyDown(e, segment.start)}
                    aria-label={`Aller à ${decimalSec.format(segment.start)} s`}
                    className={`focus-ring inline-block rounded px-1 py-0.5 cursor-pointer transition-[background-color,color] duration-150 ease-out ${
                      isActive
                        ? 'bg-primary/15 text-primary font-medium'
                        : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary transition-colors duration-100'
                    }`}
                  >
                    {segment.word}
                  </span>{' '}
                </span>
              );
            })}
          </p>
        </>
      )}
    </section>
  );
}
