import { useEffect } from 'react';
import { CloudOff, Download, Pause, Trash2, Wifi } from 'lucide-react';
import { useAudioOfflineState, useOnlineStatus, useServiceWorkerState } from '../hooks/useOffline';
import {
  clearDownloadedAudio,
  downloadAllAudio,
  pauseAudioDownload,
  refreshAudioOfflineStatus,
} from '../offline/audioOffline';

const formatMB = (bytes: number) =>
  `${(bytes / 1_000_000).toLocaleString('es', { maximumFractionDigits: 1, minimumFractionDigits: bytes < 10_000_000 ? 1 : 0 })} MB`;

/** Sección "Uso sin conexión" del menú global. */
export function OfflinePanel() {
  const online = useOnlineStatus();
  const sw = useServiceWorkerState();
  const audio = useAudioOfflineState();

  useEffect(() => {
    void refreshAudioOfflineStatus();
  }, [sw.offlineReady]);

  const pct = audio.totalCount > 0 ? Math.round((audio.cachedCount / audio.totalCount) * 100) : 0;
  const downloading = audio.status === 'downloading';
  const appStatus = !sw.supported
    ? 'Este navegador no permite el modo sin conexión.'
    : sw.offlineReady
      ? 'La app y todo el contenido de texto están guardados en este dispositivo.'
      : import.meta.env.PROD
        ? 'Preparando la app para usarla sin conexión…'
        : 'Disponible en la versión publicada (no en desarrollo).';

  return (
    <section aria-labelledby="offline-panel-title" className="space-y-2">
      <h2
        id="offline-panel-title"
        className="px-1 font-sans text-xs font-semibold uppercase tracking-wide text-[var(--text-subtle)]"
      >
        Uso sin conexión
      </h2>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-3">
        <div className="flex items-start gap-2.5">
          {online ? (
            <Wifi className="w-4 h-4 mt-0.5 shrink-0 text-[var(--accent-teal)]" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <CloudOff className="w-4 h-4 mt-0.5 shrink-0 text-[var(--accent-ochre)]" strokeWidth={1.75} aria-hidden="true" />
          )}
          <div className="min-w-0 text-[13px] leading-snug">
            <p className="font-semibold text-[var(--text-ink)]">{online ? 'En línea' : 'Sin conexión'}</p>
            <p className="text-[var(--text-muted)] mt-0.5">{appStatus}</p>
          </div>
        </div>

        {audio.status !== 'unavailable' && audio.status !== 'checking' && (
          <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2.5">
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="font-semibold text-[var(--text-ink)]">Audio</span>
              <span className="font-mono tabular-nums text-xs text-[var(--text-muted)]" aria-live="polite">
                {audio.cachedCount.toLocaleString('es')} / {audio.totalCount.toLocaleString('es')}
              </span>
            </div>
            <div
              className="h-1.5 w-full rounded-full bg-[var(--bg-inset)] overflow-hidden"
              role="progressbar"
              aria-label="Audio guardado para uso sin conexión"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
            >
              <div
                className="h-full bg-[var(--accent-teal-solid)] transition-[width] duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-snug">
              {audio.status === 'done'
                ? `Todo el audio está guardado (${formatMB(audio.totalBytes)}).`
                : audio.status === 'error'
                  ? `${audio.failedCount} audios no se pudieron guardar. Vuelve a intentarlo con conexión.`
                  : downloading
                    ? `Guardando… ${formatMB(audio.cachedBytes)} de ${formatMB(audio.totalBytes)}`
                    : 'Los audios que escuchas se guardan solos. Puedes guardar el resto de una vez.'}
            </p>

            <div className="flex items-center gap-2">
              {downloading ? (
                <button
                  type="button"
                  onClick={pauseAudioDownload}
                  className="flex-1 min-h-[44px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)] text-sm font-medium text-[var(--text-ink)] inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <Pause className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  Pausar
                </button>
              ) : audio.status !== 'done' ? (
                <button
                  type="button"
                  onClick={() => void downloadAllAudio()}
                  disabled={!online}
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] hover:bg-[var(--btn-ink-hover)] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:bg-[var(--btn-disabled-bg)] disabled:text-[var(--btn-disabled-text)] disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  {audio.cachedCount > 0
                    ? `Guardar el resto (${formatMB(audio.totalBytes - audio.cachedBytes)})`
                    : `Guardar todo (${formatMB(audio.totalBytes)})`}
                </button>
              ) : null}

              {audio.cachedCount > 0 && !downloading && (
                <button
                  type="button"
                  onClick={() => void clearDownloadedAudio()}
                  aria-label="Borrar el audio guardado"
                  title="Borrar el audio guardado"
                  className={`min-h-[44px] ${audio.status === 'done' ? 'flex-1 px-3 gap-2' : 'min-w-[44px]'} rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)] text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent-danger)] inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]`}
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  {audio.status === 'done' && <span>Liberar espacio</span>}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
