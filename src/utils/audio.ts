import { VerbEntry } from '../data/types';
import { cleanSpeechForm } from '../data/units';
import { AUDIO_CACHE_VERSION } from '../offline/config';

const activeListeners = new Set<(trackKey: string | null) => void>();
let currentlyPlayingKey: string | null = null;
let sharedAudio: HTMLAudioElement | null = null;
let playbackGeneration = 0;

function notify(trackKey: string | null): void {
  currentlyPlayingKey = trackKey;
  activeListeners.forEach((cb) => cb(trackKey));
}

/** Suscripción sin llamada inicial, compatible con `useSyncExternalStore`. */
export function subscribeAudioStore(onChange: () => void): () => void {
  const listener = () => onChange();
  activeListeners.add(listener);
  return () => {
    activeListeners.delete(listener);
  };
}

export function getPlayingTrackKey(): string | null {
  return currentlyPlayingKey;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isAudioSupported(): boolean {
  return typeof window !== 'undefined' && (typeof Audio !== 'undefined' || isSpeechSupported());
}

function fnv1a32(input: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(input);
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function slugifyAudioText(text: string): string {
  const normalized = text
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  let slug = normalized.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!slug) slug = 'audio';

  if (slug.length > 80) {
    const prefix = slug.slice(0, 64).replace(/-+$/g, '');
    return `${prefix}-${fnv1a32(slug)}`;
  }

  return slug;
}

function selectEnglishUSVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredUS = voices.find(
    (v) =>
      v.lang.toLowerCase() === 'en-us' &&
      /natural|neural|google us english|ava|aria|jenny|samantha|alex/i.test(v.name)
  );
  if (preferredUS) return preferredUS;

  const anyUS = voices.find((v) => v.lang.toLowerCase() === 'en-us');
  if (anyUS) return anyUS;

  const anyEn = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  return anyEn ?? null;
}

function speakWithBrowserTTS(text: string, trackKey: string, gen: number, rate = 0.92): void {
  if (!isSpeechSupported() || !text.trim() || gen !== playbackGeneration) {
    if (gen === playbackGeneration) notify(null);
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text.trim());
  utterance.lang = 'en-US';
  utterance.rate = rate;
  utterance.pitch = 1;

  const voice = selectEnglishUSVoice();
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => {
    if (gen === playbackGeneration) notify(trackKey);
  };
  utterance.onend = () => {
    if (gen === playbackGeneration && currentlyPlayingKey === trackKey) notify(null);
  };
  utterance.onerror = () => {
    if (gen === playbackGeneration && currentlyPlayingKey === trackKey) notify(null);
  };

  notify(trackKey);
  window.speechSynthesis.speak(utterance);
}

function getSharedAudioElement(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

export function stopAudio(): void {
  playbackGeneration++;
  if (sharedAudio) {
    sharedAudio.onended = null;
    sharedAudio.onerror = null;
    sharedAudio.pause();
    try {
      sharedAudio.currentTime = 0;
    } catch {
      // Ignore seek errors when no media is loaded
    }
  }
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
  notify(null);
}

export interface PlayAudioOptions {
  slug?: string;
  fallbackText?: string;
  rate?: number;
  id?: string;
}

export function playAudio(text: string, options?: PlayAudioOptions): void {
  const clean = text.trim();
  if (!clean || !isAudioSupported()) return;

  stopAudio();
  const gen = playbackGeneration;
  const trackKey = options?.id ?? clean;
  const slug = options?.slug ?? slugifyAudioText(clean);
  const fallbackText = options?.fallbackText ?? clean;
  const baseUrl = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  const audioSrc = `${baseUrl}audio/${slug}.mp3?v=${AUDIO_CACHE_VERSION}`;

  const audio = getSharedAudioElement();
  if (!audio) {
    speakWithBrowserTTS(fallbackText, trackKey, gen, options?.rate);
    return;
  }

  let fellBack = false;
  const triggerFallback = () => {
    if (fellBack || gen !== playbackGeneration) return;
    fellBack = true;
    audio.onended = null;
    audio.onerror = null;
    speakWithBrowserTTS(fallbackText, trackKey, gen, options?.rate);
  };

  audio.onended = () => {
    if (gen === playbackGeneration && currentlyPlayingKey === trackKey) {
      notify(null);
    }
  };

  audio.onerror = () => {
    triggerFallback();
  };

  notify(trackKey);
  audio.src = audioSrc;
  audio.load();

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch((err: unknown) => {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      triggerFallback();
    });
  }
}

/**
 * Reproduce la pista o, si esa misma pista ya está sonando, la detiene.
 * Evita voces superpuestas: siempre hay una sola instancia de `Audio` activa.
 */
export function toggleAudio(text: string, options?: PlayAudioOptions): void {
  const trackKey = options?.id ?? text.trim();
  if (currentlyPlayingKey !== null && currentlyPlayingKey === trackKey) {
    stopAudio();
    return;
  }
  playAudio(text, options);
}

export function getVerbFormAudio(
  verb: VerbEntry,
  form: 'base' | 'past' | 'participle' | 'all'
): { text: string; slug?: string; fallbackText?: string } {
  const lowerBase = verb.base.trim().toLowerCase();
  const isRead = lowerBase === 'read';
  const isTear = lowerBase === 'tear';

  if (form === 'base') {
    const clean = cleanSpeechForm(verb.base);
    if (isRead) return { text: 'Read', slug: 'read', fallbackText: 'read' };
    if (isTear) return { text: 'Tear', slug: 'tear', fallbackText: 'tare' };
    return { text: clean };
  }

  if (form === 'past') {
    const clean = cleanSpeechForm(verb.past);
    return isRead ? { text: 'Read', slug: 'read-past', fallbackText: 'red' } : { text: clean };
  }

  if (form === 'participle') {
    const clean = cleanSpeechForm(verb.participle);
    return isRead ? { text: 'Read', slug: 'read-past', fallbackText: 'red' } : { text: clean };
  }

  if (isRead) {
    return {
      text: 'Read, Read, Read',
      slug: 'read-read-read',
      fallbackText: 'read, red, red',
    };
  }

  const base = cleanSpeechForm(verb.base);
  const past = cleanSpeechForm(verb.past);
  const part = cleanSpeechForm(verb.participle);

  if (isTear) {
    return {
      text: `${base}, ${past}, ${part}`,
      slug: 'tear-tore-torn',
      fallbackText: `tare, ${past}, ${part}`,
    };
  }

  return {
    text: verb.type === 'regular' ? `${base}, ${past}` : `${base}, ${past}, ${part}`,
  };
}
