import { useSyncExternalStore } from 'react';
import { getPlayingTrackKey, subscribeAudioStore } from '../utils/audio';

/**
 * Devuelve `true` solo mientras suena la pista `trackKey`.
 * Como el snapshot es un booleano, únicamente re-renderizan los componentes
 * cuyo estado cambia (no los ~1.000 botones de audio de la app).
 */
export function useAudioPlaying(trackKey: string): boolean {
  return useSyncExternalStore(
    subscribeAudioStore,
    () => getPlayingTrackKey() === trackKey,
    () => false
  );
}
