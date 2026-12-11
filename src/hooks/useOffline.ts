import { useSyncExternalStore } from 'react';
import { getAudioOfflineState, subscribeAudioOffline } from '../offline/audioOffline';
import { getServiceWorkerState, subscribeServiceWorker } from '../offline/serviceWorker';

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('online', onChange);
      window.addEventListener('offline', onChange);
      return () => {
        window.removeEventListener('online', onChange);
        window.removeEventListener('offline', onChange);
      };
    },
    () => navigator.onLine,
    () => true
  );
}

export function useServiceWorkerState() {
  return useSyncExternalStore(subscribeServiceWorker, getServiceWorkerState, getServiceWorkerState);
}

export function useAudioOfflineState() {
  return useSyncExternalStore(subscribeAudioOffline, getAudioOfflineState, getAudioOfflineState);
}
