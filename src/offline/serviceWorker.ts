/**
 * Registro del service worker y estado observable para la UI:
 *  - offlineReady: la app completa ya está guardada en el dispositivo.
 *  - updateReady: hay una versión nueva esperando; `applyUpdate()` la activa.
 */

export interface ServiceWorkerState {
  supported: boolean;
  offlineReady: boolean;
  /** `true` solo la primera vez que la app queda lista sin conexión (para avisar una vez). */
  justBecameReady: boolean;
  updateReady: boolean;
}

let state: ServiceWorkerState = {
  supported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
  offlineReady: false,
  justBecameReady: false,
  updateReady: false,
};

const listeners = new Set<() => void>();
let waitingWorker: ServiceWorker | null = null;

function setState(patch: Partial<ServiceWorkerState>): void {
  state = { ...state, ...patch };
  listeners.forEach((cb) => cb());
}

export function subscribeServiceWorker(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getServiceWorkerState(): ServiceWorkerState {
  return state;
}

export function dismissReadyNotice(): void {
  setState({ justBecameReady: false });
}

export function applyUpdate(): void {
  if (!waitingWorker) {
    window.location.reload();
    return;
  }
  waitingWorker.postMessage({ type: 'SKIP_WAITING' });
}

function trackInstalling(worker: ServiceWorker, hadController: boolean): void {
  worker.addEventListener('statechange', () => {
    if (worker.state !== 'installed') return;
    if (hadController) {
      // Ya había una versión controlando la página: esta es una actualización.
      waitingWorker = worker;
      setState({ updateReady: true });
    } else {
      setState({ offlineReady: true, justBecameReady: true });
    }
  });
}

export function registerServiceWorker(): void {
  if (!state.supported || !import.meta.env.PROD) return;

  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register(
        `${import.meta.env.BASE_URL}sw.js`,
        { scope: import.meta.env.BASE_URL, updateViaCache: 'none' }
      );
      const hadController = Boolean(navigator.serviceWorker.controller);

      if (registration.active && hadController) setState({ offlineReady: true });
      if (registration.waiting && hadController) {
        waitingWorker = registration.waiting;
        setState({ updateReady: true });
      }
      if (registration.installing) trackInstalling(registration.installing, hadController);

      registration.addEventListener('updatefound', () => {
        if (registration.installing) {
          trackInstalling(registration.installing, Boolean(navigator.serviceWorker.controller));
        }
      });

      // Al cambiar de versión, recarga una sola vez para usar los archivos nuevos.
      let reloading = false;
      let controlled = hadController;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!controlled) {
          // Primera instalación: el worker toma control sin recargar.
          controlled = true;
          setState({ offlineReady: true });
          return;
        }
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });

      // Busca versiones nuevas al volver a la app (útil en la app instalada).
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    } catch {
      // Navegador sin soporte o modo privado restrictivo: la app sigue funcionando en línea.
    }
  };

  if (document.readyState === 'complete') void register();
  else window.addEventListener('load', () => void register(), { once: true });
}
