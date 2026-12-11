import { memo } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useAudioPlaying } from '../hooks/useAudioPlaying';
import { isAudioSupported, toggleAudio } from '../utils/audio';

interface AudioButtonProps {
  text: string;
  slug?: string;
  fallbackText?: string;
  label?: string;
  trackId?: string;
  rate?: number;
  size?: 'sm' | 'md';
  variant?: 'subtle' | 'solid';
  className?: string;
}

/**
 * Botón de audio con estado "sonando" visible (icono de detener + indicador)
 * y comportamiento de alternancia: tocar de nuevo detiene la pista.
 */
export const AudioButton = memo(function AudioButton({
  text,
  slug,
  fallbackText,
  label,
  trackId,
  rate,
  size = 'sm',
  variant = 'subtle',
  className = '',
}: AudioButtonProps) {
  const key = trackId ?? text;
  const isSpeaking = useAudioPlaying(key);

  if (!isAudioSupported()) return null;

  const baseStyles =
    variant === 'solid'
      ? isSpeaking
        ? 'bg-[var(--accent-teal-solid)] text-white border-[var(--accent-teal-solid)]'
        : 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] border-[var(--btn-ink-bg)] hover:bg-[var(--btn-ink-hover)]'
      : isSpeaking
        ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] border-[var(--accent-teal)]'
        : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)]';

  const sizeStyles =
    size === 'md'
      ? 'min-h-[44px] min-w-[44px] px-4 py-2 text-base gap-2'
      : label
        ? 'min-h-[44px] px-3 py-1.5 text-sm gap-1.5'
        : 'min-h-[44px] min-w-[44px] p-1.5';

  const Icon = isSpeaking ? Square : Volume2;
  const iconSize = isSpeaking ? 'w-3 h-3' : 'w-4 h-4';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggleAudio(text, { id: key, slug, fallbackText, rate });
      }}
      aria-pressed={isSpeaking}
      aria-label={
        isSpeaking
          ? 'Detener audio'
          : label
            ? `Escuchar: ${label}`
            : `Escuchar pronunciación de ${text}`
      }
      title={isSpeaking ? 'Detener audio' : `Escuchar pronunciación en inglés: ${text}`}
      className={`relative inline-flex items-center justify-center rounded-lg border font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] active:scale-[0.98] whitespace-nowrap shrink-0 ${baseStyles} ${sizeStyles} ${className}`}
    >
      <Icon
        className={`${iconSize} shrink-0 ${isSpeaking ? 'fill-current' : ''}`}
        strokeWidth={isSpeaking ? 2 : 1.65}
        aria-hidden="true"
      />
      {label && <span>{isSpeaking ? 'Detener' : label}</span>}
      {isSpeaking && <span className="audio-live-dot" aria-hidden="true" />}
    </button>
  );
});
