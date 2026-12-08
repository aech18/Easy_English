import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { isAudioSupported, playAudio, subscribeAudio } from '../utils/audio';

interface AudioButtonProps {
  text: string;
  slug?: string;
  fallbackText?: string;
  label?: string;
  trackId?: string;
  size?: 'sm' | 'md';
  variant?: 'subtle' | 'solid';
  className?: string;
}

export function AudioButton({
  text,
  slug,
  fallbackText,
  label,
  trackId,
  size = 'sm',
  variant = 'subtle',
  className = '',
}: AudioButtonProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const key = trackId ?? text;
  const isSpeaking = activeKey === key;
  const supported = isAudioSupported();

  useEffect(() => {
    return subscribeAudio(setActiveKey);
  }, []);

  if (!supported) return null;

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
        ? 'min-h-[36px] px-2.5 py-1.5 text-xs gap-1.5'
        : 'min-h-[36px] min-w-[36px] p-1.5';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        playAudio(text, { id: key, slug, fallbackText });
      }}
      aria-label={label ? `Escuchar: ${label}` : `Escuchar pronunciación de ${text}`}
      title={`Escuchar pronunciación en inglés: ${text}`}
      className={`inline-flex items-center justify-center rounded-lg border font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] active:scale-[0.98] whitespace-nowrap shrink-0 ${baseStyles} ${sizeStyles} ${className}`}
    >
      <Volume2
        className={size === 'md' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
        strokeWidth={1.65}
      />
      {label && <span>{label}</span>}
    </button>
  );
}
