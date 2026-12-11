import { ReactNode, memo, useDeferredValue, useMemo, useState } from 'react';
import { Search, Square, Volume2, X } from 'lucide-react';
import { EdSound, VerbEntry } from '../data/types';
import { ED_SOUND_RULES } from '../data/units';
import { useAudioPlaying } from '../hooks/useAudioPlaying';
import { TABLET_UP_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import { getVerbFormAudio, toggleAudio } from '../utils/audio';
import { AudioButton } from './AudioButton';

type VerbFilterMode = 'all' | 'irregular' | 'regular' | EdSound;
type VerbForm = 'base' | 'past' | 'participle' | 'all';

interface VerbLookupProps {
  verbs: VerbEntry[];
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function getEdBadgeStyle(sound: EdSound): string {
  if (sound === '/id/') {
    return 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] border-[var(--accent-teal-border)]';
  }
  if (sound === '/t/') {
    return 'bg-[var(--accent-ochre-soft)] text-[var(--accent-ochre)] border-[var(--accent-ochre-border)]';
  }
  return 'bg-[var(--bg-inset)] text-[var(--text-ink)] border-[var(--border-hairline)]';
}

function speakForm(verb: VerbEntry, form: VerbForm, trackId: string) {
  const payload = getVerbFormAudio(verb, form);
  toggleAudio(payload.text, { id: trackId, slug: payload.slug, fallbackText: payload.fallbackText });
}

/** Botón de forma verbal con su propio estado "sonando" (no re-renderiza la lista). */
const VerbFormButton = memo(function VerbFormButton({
  verb,
  form,
  trackId,
  className,
  activeClassName,
  idleClassName,
  title,
  children,
}: {
  verb: VerbEntry;
  form: VerbForm;
  trackId: string;
  className: string;
  activeClassName: string;
  idleClassName: string;
  title?: string;
  children: ReactNode;
}) {
  const isPlaying = useAudioPlaying(trackId);
  return (
    <button
      type="button"
      onClick={() => speakForm(verb, form, trackId)}
      aria-pressed={isPlaying}
      title={title}
      className={`${className} ${isPlaying ? activeClassName : idleClassName}`}
    >
      {children}
    </button>
  );
});

const VerbTableRow = memo(function VerbTableRow({ verb, index }: { verb: VerbEntry; index: number }) {
  const rowAudio = getVerbFormAudio(verb, 'all');
  const cellBtn =
    'px-2 py-1 -ml-2 min-h-[36px] inline-flex items-center rounded-lg transition-colors text-left focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]';
  return (
    <tr className="hover:bg-[var(--bg-paper)] transition-colors">
      <td className="py-2.5 pl-4 pr-2 align-middle font-mono text-xs tabular-nums text-[var(--text-subtle)]">
        {String(index + 1).padStart(3, '0')}
      </td>
      <td className="py-2 px-3 align-middle">
        <VerbFormButton
          verb={verb}
          form="base"
          trackId={`base-${verb.id}`}
          title="Escuchar infinitivo"
          className={`${cellBtn} font-semibold`}
          activeClassName="bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]"
          idleClassName="text-[var(--text-ink)] hover:text-[var(--accent-teal)]"
        >
          {verb.base}
        </VerbFormButton>
      </td>
      <td className="py-2 px-3 align-middle">
        <VerbFormButton
          verb={verb}
          form="past"
          trackId={`past-${verb.id}`}
          title="Escuchar Past Simple"
          className={`${cellBtn} font-semibold text-[var(--accent-teal)]`}
          activeClassName="bg-[var(--accent-teal-soft)] underline"
          idleClassName="hover:underline"
        >
          {verb.past}
        </VerbFormButton>
      </td>
      <td className="py-2 px-3 align-middle">
        <VerbFormButton
          verb={verb}
          form="participle"
          trackId={`part-${verb.id}`}
          title="Escuchar Past Participle"
          className={cellBtn}
          activeClassName="bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] font-medium"
          idleClassName="text-[var(--text-muted)] hover:text-[var(--text-ink)]"
        >
          {verb.participle}
        </VerbFormButton>
      </td>
      <td className="py-2.5 px-3 align-middle text-xs">
        {verb.type === 'irregular' || !verb.edSound ? (
          <span className="text-[var(--text-muted)]">Irregular</span>
        ) : (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md border font-mono font-medium ${getEdBadgeStyle(
              verb.edSound
            )}`}
          >
            {verb.edSound}
          </span>
        )}
      </td>
      <td className="py-2.5 px-3 align-middle text-[var(--text-muted)]">
        <span className="text-[var(--text-ink)]">{verb.spanish}</span>
        {verb.note && (
          <span className="block text-xs text-[var(--text-subtle)] mt-0.5 leading-snug">{verb.note}</span>
        )}
      </td>
      <td className="py-1.5 pl-2 pr-4 align-middle text-right">
        <AudioButton
          text={rowAudio.text}
          slug={rowAudio.slug}
          fallbackText={rowAudio.fallbackText}
          trackId={`row-${verb.id}`}
          size="sm"
        />
      </td>
    </tr>
  );
});

const VerbMobileCard = memo(function VerbMobileCard({ verb }: { verb: VerbEntry }) {
  const rowTrack = `m-row-${verb.id}`;
  const isRowPlaying = useAudioPlaying(rowTrack);
  const tile =
    'min-h-[60px] min-w-0 text-left p-2.5 rounded-xl border transition-colors flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]';
  const RowIcon = isRowPlaying ? Square : Volume2;
  return (
    <article className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[13px]">
            <span className="text-[var(--text-muted)]">
              {verb.type === 'irregular' ? 'Irregular' : 'Regular'}
            </span>
            {verb.edSound && (
              <span
                className={`inline-flex items-center px-1.5 py-0.5 rounded-md border font-mono text-xs font-medium ${getEdBadgeStyle(
                  verb.edSound
                )}`}
              >
                {verb.edSound}
              </span>
            )}
          </div>
          <h3 className="font-serif text-lg font-semibold text-[var(--text-ink)] mt-1 leading-snug">
            {verb.spanish}
          </h3>
          {verb.note && (
            <p className="text-[13px] text-[var(--text-subtle)] mt-0.5 leading-snug">{verb.note}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => speakForm(verb, 'all', rowTrack)}
          aria-pressed={isRowPlaying}
          aria-label={isRowPlaying ? 'Detener audio' : `Escuchar formas de ${verb.base}`}
          className={`relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors active:scale-[0.97] shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
            isRowPlaying
              ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-ink)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)]'
          }`}
        >
          <RowIcon
            className={isRowPlaying ? 'w-3 h-3 fill-current' : 'w-4 h-4'}
            strokeWidth={isRowPlaying ? 2 : 1.65}
            aria-hidden="true"
          />
          {isRowPlaying && <span className="audio-live-dot" aria-hidden="true" />}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-hairline)]">
        <VerbFormButton
          verb={verb}
          form="base"
          trackId={`m-base-${verb.id}`}
          className={tile}
          activeClassName="bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]"
          idleClassName="bg-[var(--bg-paper)] border-[var(--border-hairline)] active:bg-[var(--bg-inset)]"
        >
          <span className="block text-[13px] text-[var(--text-subtle)]">Base</span>
          <span className="block text-[17px] leading-tight break-words font-semibold text-[var(--text-ink)] mt-0.5">
            {verb.base}
          </span>
        </VerbFormButton>
        <VerbFormButton
          verb={verb}
          form="past"
          trackId={`m-past-${verb.id}`}
          className={`${tile} bg-[var(--accent-teal-soft)]`}
          activeClassName="border-[var(--accent-teal)] ring-1 ring-[var(--accent-teal)]"
          idleClassName="border-[var(--accent-teal-border)]"
        >
          <span className="block text-[13px] text-[var(--accent-teal)]">Past Simple</span>
          <span className="block text-[17px] leading-tight break-words font-semibold text-[var(--accent-teal)] mt-0.5">
            {verb.past}
          </span>
        </VerbFormButton>
        <VerbFormButton
          verb={verb}
          form="participle"
          trackId={`m-part-${verb.id}`}
          className={tile}
          activeClassName="bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]"
          idleClassName="bg-[var(--bg-paper)] border-[var(--border-hairline)] active:bg-[var(--bg-inset)]"
        >
          <span className="block text-[13px] text-[var(--text-subtle)]">Participio</span>
          <span className="block text-[17px] leading-tight break-words font-semibold text-[var(--text-muted)] mt-0.5">
            {verb.participle}
          </span>
        </VerbFormButton>
      </div>
    </article>
  );
});

export function VerbLookup({ verbs }: VerbLookupProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<VerbFilterMode>('all');
  // La lista se filtra con prioridad baja: escribir nunca se bloquea.
  const deferredQuery = useDeferredValue(query);
  const isTabletUp = useMediaQuery(TABLET_UP_QUERY);

  // Índice de búsqueda precalculado una sola vez por conjunto de verbos.
  const searchIndex = useMemo(
    () =>
      verbs.map((v) => ({
        verb: v,
        haystack: normalizeText(`${v.base} | ${v.past} | ${v.participle} | ${v.spanish}`),
      })),
    [verbs]
  );

  const filterOptions = useMemo(() => {
    const count = (pred: (v: VerbEntry) => boolean) => verbs.filter(pred).length;
    return [
      { id: 'all' as const, label: 'Todos', count: verbs.length },
      { id: 'irregular' as const, label: 'Irregulares', count: count((v) => v.type === 'irregular') },
      { id: 'regular' as const, label: 'Regulares', count: count((v) => v.type === 'regular') },
      { id: '/id/' as const, label: '/id/', count: count((v) => v.edSound === '/id/') },
      { id: '/t/' as const, label: '/t/', count: count((v) => v.edSound === '/t/') },
      { id: '/d/' as const, label: '/d/', count: count((v) => v.edSound === '/d/') },
    ];
  }, [verbs]);

  const filteredVerbs = useMemo(() => {
    const q = normalizeText(deferredQuery.trim());
    const out: VerbEntry[] = [];
    for (const { verb, haystack } of searchIndex) {
      if (filter === 'irregular' && verb.type !== 'irregular') continue;
      if (filter === 'regular' && verb.type !== 'regular') continue;
      if ((filter === '/id/' || filter === '/t/' || filter === '/d/') && verb.edSound !== filter) continue;
      if (q && !haystack.includes(q)) continue;
      out.push(verb);
    }
    return out;
  }, [searchIndex, deferredQuery, filter]);

  const activeEdRule =
    filter === '/id/' || filter === '/t/' || filter === '/d/' ? ED_SOUND_RULES[filter] : null;
  const isStale = query !== deferredQuery;

  return (
    <section aria-label="Buscador de verbos" className="space-y-3 sm:space-y-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-2.5 sm:p-4 space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.65}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en inglés o español"
              aria-label="Buscar verbos en inglés o español"
              enterKeyHint="search"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="w-full min-h-[44px] pl-10 pr-11 py-2 bg-[var(--bg-paper)] border border-[var(--border-hairline)] focus:border-[var(--accent-teal)] focus:bg-[var(--bg-surface)] rounded-xl text-base text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-ink)] rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
              >
                <X className="w-4 h-4" strokeWidth={1.65} aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            className={`${
              query || filter !== 'all' ? 'block' : 'hidden sm:block'
            } text-sm font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap shrink-0 px-1`}
            aria-live="polite"
          >
            <strong className="text-[var(--text-ink)]">{filteredVerbs.length}</strong> de {verbs.length} verbos
          </div>
        </div>

        {/* Filtros: 3 columnas fijas en móvil (sin recortes), fila libre en escritorio */}
        <div
          className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center"
          role="group"
          aria-label="Filtrar verbos por categoría o sonido"
        >
          {filterOptions.map((opt) => {
            const active = filter === opt.id;
            const isPhonetic = opt.id.startsWith('/');
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(opt.id)}
                className={`min-h-[52px] sm:min-h-[40px] px-1.5 sm:px-3 py-1 rounded-xl text-sm font-medium leading-tight transition-colors whitespace-nowrap inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                  active
                    ? 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)]'
                    : 'bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                <span className={isPhonetic ? 'font-mono' : ''}>{opt.label}</span>
                <span className={`font-mono tabular-nums text-xs ${active ? 'opacity-80' : 'text-[var(--text-subtle)]'}`}>
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>

        {activeEdRule && (
          <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-[var(--text-muted)]">
            <div>
              <span className="font-mono font-semibold text-[var(--accent-teal)] mr-2">{activeEdRule.label}</span>
              <span className="font-medium text-[var(--text-ink)]">{activeEdRule.trigger}:</span>{' '}
              <span>{activeEdRule.description}</span>
            </div>
            <span className="font-mono text-xs text-[var(--text-subtle)] sm:shrink-0">{activeEdRule.examples}</span>
          </div>
        )}
      </div>

      {filteredVerbs.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center space-y-2.5">
          <p className="font-serif text-lg font-semibold text-[var(--text-ink)]">
            {deferredQuery.trim() ? <>Sin resultados para &ldquo;{deferredQuery.trim()}&rdquo;</> : 'Sin verbos en este filtro'}
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            Prueba buscando en infinitivo, pasado simple, participio o español, o limpia el filtro activo.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="mt-1 min-h-[44px] px-4 py-2 text-sm font-medium bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] rounded-xl hover:bg-[var(--btn-ink-hover)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
          >
            Mostrar todos los verbos
          </button>
        </div>
      ) : isTabletUp ? (
        <div
          className={`bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden transition-opacity ${
            isStale ? 'opacity-70' : ''
          }`}
        >
          <div className="overflow-x-auto max-h-[620px] overflow-y-auto overscroll-contain">
            <table className="w-full min-w-[720px] table-fixed text-left border-collapse">
              <colgroup>
                <col className="w-14" />
                <col className="w-[17%]" />
                <col className="w-[16%]" />
                <col className="w-[17%]" />
                <col className="w-28" />
                <col />
                <col className="w-[76px]" />
              </colgroup>
              <thead className="sticky top-0 z-10 bg-[var(--bg-paper)] border-b border-[var(--border-hairline)] text-xs font-medium text-[var(--text-muted)]">
                <tr>
                  <th scope="col" className="py-3 pl-4 pr-2 font-mono">#</th>
                  <th scope="col" className="py-3 px-3">Infinitivo / Base</th>
                  <th scope="col" className="py-3 px-3">Past Simple</th>
                  <th scope="col" className="py-3 px-3">Past Participle</th>
                  <th scope="col" className="py-3 px-3">Tipo / Sonido</th>
                  <th scope="col" className="py-3 px-3">Español</th>
                  <th scope="col" className="py-3 pl-2 pr-4 text-right">Audio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-sm">
                {filteredVerbs.map((verb, idx) => (
                  <VerbTableRow key={verb.id} verb={verb} index={idx} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={`space-y-2.5 transition-opacity ${isStale ? 'opacity-70' : ''}`}>
          {filteredVerbs.map((verb) => (
            <VerbMobileCard key={verb.id} verb={verb} />
          ))}
        </div>
      )}
    </section>
  );
}
