import { AUDIO_CACHE_NAME, OFFLINE_AUDIO_MANIFEST } from './config';

/**
 * Descarga opcional de todo el audio para estudiar sin conexión.
 * Los audios que el usuario reproduce se guardan solos (service worker);
 * esto permite guardar el resto de una vez, con progreso y pausa.
 */

interface AudioManifest {
  cacheName: string;
  totalBytes: number;
  files: Array<{ url: string; bytes: number }>;
}

export type AudioOfflineStatus = 'checking' | 'unavailable' | 'idle' | 'downloading' | 'done' | 'error';

export interface AudioOfflineState {
  status: AudioOfflineStatus;
  cachedCount: number;
  totalCount: number;
  cachedBytes: number;
  totalBytes: number;
  failedCount: number;
}

const CONCURRENCY = 6;

let state: AudioOfflineState = {
  status: 'checking',
  cachedCount: 0,
  totalCount: 0,
  cachedBytes: 0,
  totalBytes: 0,
  failedCount: 0,
};
const listeners = new Set<() => void>();
let manifestPromise: Promise<AudioManifest | null> | null = null;
let abortController: AbortController | null = null;

function setState(patch: Partial<AudioOfflineState>): void {
  state = { ...state, ...patch };
  listeners.forEach((cb) => cb());
}

export function subscribeAudioOffline(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getAudioOfflineState(): AudioOfflineState {
  return state;
}

function cacheKey(url: string): string {
  const u = new URL(url, window.location.origin);
  return u.origin + u.pathname;
}

function loadManifest(): Promise<AudioManifest | null> {
  if (!manifestPromise) {
    manifestPromise = fetch(`${import.meta.env.BASE_URL}${OFFLINE_AUDIO_MANIFEST}`)
      .then((res) => (res.ok ? (res.json() as Promise<AudioManifest>) : null))
      .then((data) => (data && Array.isArray(data.files) ? data : null))
      .catch(() => null);
    // Si falla (p. ej. en desarrollo), se reintentará en la próxima consulta.
    manifestPromise.then((m) => {
      if (!m) manifestPromise = null;
    });
  }
  return manifestPromise;
}

async function getCachedSet(): Promise<Set<string>> {
  const cache = await caches.open(AUDIO_CACHE_NAME);
  const keys = await cache.keys();
  return new Set(keys.map((req) => cacheKey(req.url)));
}

export async function refreshAudioOfflineStatus(): Promise<void> {
  if (state.status === 'downloading') return;
  if (typeof window === 'undefined' || !('caches' in window)) {
    setState({ status: 'unavailable' });
    return;
  }
  const manifest = await loadManifest();
  if (!manifest) {
    setState({ status: 'unavailable' });
    return;
  }
  try {
    const cached = await getCachedSet();
    let cachedCount = 0;
    let cachedBytes = 0;
    for (const f of manifest.files) {
      if (cached.has(cacheKey(f.url))) {
        cachedCount++;
        cachedBytes += f.bytes;
      }
    }
    setState({
      status: cachedCount >= manifest.files.length ? 'done' : 'idle',
      cachedCount,
      cachedBytes,
      totalCount: manifest.files.length,
      totalBytes: manifest.totalBytes,
    });
  } catch {
    setState({ status: 'unavailable' });
  }
}

export async function downloadAllAudio(): Promise<void> {
  if (state.status === 'downloading') return;
  const manifest = await loadManifest();
  if (!manifest || !('caches' in window)) return;

  // Pide al navegador que no borre estos datos cuando falte espacio.
  try {
    await navigator.storage?.persist?.();
  } catch {
    // Opcional: algunos navegadores no lo permiten.
  }

  const controller = new AbortController();
  abortController = controller;
  const cache = await caches.open(AUDIO_CACHE_NAME);
  const cached = await getCachedSet();
  const pending = manifest.files.filter((f) => !cached.has(cacheKey(f.url)));

  let cachedCount = manifest.files.length - pending.length;
  let cachedBytes = manifest.files
    .filter((f) => cached.has(cacheKey(f.url)))
    .reduce((sum, f) => sum + f.bytes, 0);
  let failedCount = 0;
  setState({ status: 'downloading', cachedCount, cachedBytes, failedCount: 0 });

  let cursor = 0;
  const worker = async () => {
    while (cursor < pending.length && !controller.signal.aborted) {
      const file = pending[cursor++];
      try {
        const res = await fetch(file.url, { signal: controller.signal });
        if (!res.ok) throw new Error(String(res.status));
        await cache.put(cacheKey(file.url), res);
        cachedCount++;
        cachedBytes += file.bytes;
      } catch {
        if (controller.signal.aborted) return;
        failedCount++;
      }
      setState({ cachedCount, cachedBytes, failedCount });
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  abortController = null;

  if (controller.signal.aborted) {
    setState({ status: 'idle' });
  } else if (failedCount > 0) {
    setState({ status: 'error' });
  } else {
    setState({ status: 'done' });
  }
}

export function pauseAudioDownload(): void {
  abortController?.abort();
}

export async function clearDownloadedAudio(): Promise<void> {
  pauseAudioDownload();
  try {
    await caches.delete(AUDIO_CACHE_NAME);
  } finally {
    setState({ status: 'idle', cachedCount: 0, cachedBytes: 0, failedCount: 0 });
    await refreshAudioOfflineStatus();
  }
}
