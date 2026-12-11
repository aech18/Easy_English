import { useEffect, useRef, useState } from 'react';
import { CloudOff, RefreshCw, X } from 'lucide-react';
import { useOnlineStatus, useServiceWorkerState } from '../hooks/useOffline';
import { applyUpdate, dismissReadyNotice } from '../offline/serviceWorker';

type Notice = 'update' | 'offline' | 'ready' | null;

/** Avisos discretos del modo sin conexión, por encima de la barra inferior. */
export function OfflineToast() {
  const online = useOnlineStatus();
  const sw = useServiceWorkerState();
  const [offlineNotice, setOfflineNotice] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const wasOnline = useRef(online);

  useEffect(() => {
    if (wasOnline.current && !online) setOfflineNotice(true);
    if (online) setOfflineNotice(false);
    wasOnline.current = online;
  }, [online]);

  useEffect(() => {
    if (!offlineNotice) return;
    const t = window.setTimeout(() => setOfflineNotice(false), 5000);
    return () => window.clearTimeout(t);
  }, [offlineNotice]);

  useEffect(() => {
    if (!sw.justBecameReady) return;
    const t = window.setTimeout(dismissReadyNotice, 5000);
    return () => window.clearTimeout(t);
  }, [sw.justBecameReady]);

  const notice: Notice =
    sw.updateReady && !updateDismissed
      ? 'update'
      : offlineNotice
        ? 'offline'
        : sw.justBecameReady
          ? 'ready'
          : null;

  if (!notice) return null;

  const close = () => {
    if (notice === 'update') setUpdateDismissed(true);
    else if (notice === 'offline') setOfflineNotice(false);
    else dismissReadyNotice();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-40 left-4 right-4 md:left-auto md:right-6 md:w-[380px] bottom-[calc(56px+env(safe-area-inset-bottom,0px)+12px)] md:bottom-6 toast-enter"
    >
      <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-3.5 pr-1.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
        {notice === 'offline' && (
          <CloudOff className="w-4 h-4 shrink-0 text-[var(--accent-ochre)]" strokeWidth={1.75} aria-hidden="true" />
        )}
        {notice === 'update' && (
          <RefreshCw className="w-4 h-4 shrink-0 text-[var(--accent-teal)]" strokeWidth={1.75} aria-hidden="true" />
        )}
        {notice === 'ready' && (
          <span className="w-2 h-2 shrink-0 rounded-full bg-[var(--accent-teal-solid)]" aria-hidden="true" />
        )}
        <p className="flex-1 min-w-0 py-1.5 text-sm leading-snug text-[var(--text-ink)]">
          {notice === 'update' && 'Hay una versión nueva de EasyEnglish.'}
          {notice === 'offline' && 'Sin conexión. El curso sigue disponible.'}
          {notice === 'ready' && 'Listo: ya puedes usar EasyEnglish sin conexión.'}
        </p>
        {notice === 'update' && (
          <button
            type="button"
            onClick={applyUpdate}
            className="min-h-[40px] px-3 rounded-lg bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
          >
            Actualizar
          </button>
        )}
        <button
          type="button"
          onClick={close}
          aria-label="Cerrar aviso"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
        >
          <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
