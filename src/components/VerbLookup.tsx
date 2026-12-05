import { useEffect, useMemo, useState } from 'react';
import { Search, Volume2, X } from 'lucide-react';
import { EdSound, VerbEntry } from '../data/types';
import { ED_SOUND_RULES } from '../data/units';
import { getVerbFormAudio, playAudio, subscribeAudio } from '../utils/audio';
import { AudioButton } from './AudioButton';

type VerbFilterMode = 'all' | 'irregular' | 'regular' | EdSound;

interface VerbLookupProps {
  verbs: VerbEntry[];
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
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

export function VerbLookup({ verbs }: VerbLookupProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<VerbFilterMode>('all');
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);

  useEffect(() => {
    return subscribeAudio(setActiveAudioKey);
  }, []);

  const irregularCount = useMemo(
    () => verbs.filter((v) => v.type === 'irregular').length,
    [verbs]
  );
  const regularCount = useMemo(
    () => verbs.filter((v) => v.type === 'regular').length,
    [verbs]
  );

  const filterOptions: Array<{ id: VerbFilterMode; label: string; count: number }> = useMemo(
    () => [
      { id: 'all', label: 'Todos', count: verbs.length },
      { id: 'irregular', label: 'Irregulares', count: irregularCount },
      { id: 'regular', label: 'Regulares', count: regularCount },
      { id: '/id/', label: '/id/', count: verbs.filter((v) => v.edSound === '/id/').length },
      { id: '/t/', label: '/t/', count: verbs.filter((v) => v.edSound === '/t/').length },
      { id: '/d/', label: '/d/', count: verbs.filter((v) => v.edSound === '/d/').length },
    ],
    [verbs, irregularCount, regularCount]
  );

  const filteredVerbs = useMemo(() => {
    const q = normalizeText(query.trim());
    return verbs.filter((v) => {
      if (filter === 'irregular' && v.type !== 'irregular') return false;
      if (filter === 'regular' && v.type !== 'regular') return false;
      if ((filter === '/id/' || filter === '/t/' || filter === '/d/') && v.edSound !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        normalizeText(v.base).includes(q) ||
        normalizeText(v.past).includes(q) ||
        normalizeText(v.participle).includes(q) ||
        normalizeText(v.spanish).includes(q)
      );
    });
  }, [verbs, query, filter]);

  const activeEdRule =
    filter === '/id/' || filter === '/t/' || filter === '/d/' ? ED_SOUND_RULES[filter] : null;

  const speakForm = (verb: VerbEntry, form: 'base' | 'past' | 'participle' | 'all', prefix: string) => {
    const payload = getVerbFormAudio(verb, form);
    playAudio(payload.text, {
      id: `${prefix}-${verb.id}`,
      slug: payload.slug,
      fallbackText: payload.fallbackText,
    });
  };

  return (
    <section aria-label="Buscador de verbos" className="space-y-3 sm:space-y-4">
      {/* Unified Search + Filter Card */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-2.5 sm:p-4 space-y-2 sm:space-y-3">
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
              placeholder="Buscar verbo (inglés o español)..."
              aria-label="Buscar verbos regulares e irregulares"
              className="w-full min-h-[42px] sm:min-h-[44px] pl-10 pr-10 py-2 bg-[var(--bg-paper)] border border-[var(--border-hairline)] focus:border-[var(--accent-teal)] focus:bg-[var(--bg-surface)] rounded-xl text-base text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-ink)] rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
              >
                <X className="w-4 h-4" strokeWidth={1.65} />
              </button>
            )}
          </div>

          <div
            className={`${
              query || filter !== 'all' ? 'block' : 'hidden sm:block'
            } text-sm font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap shrink-0 px-1`}
          >
            <strong className="text-[var(--text-ink)]">{filteredVerbs.length}</strong> de {verbs.length} verbos
          </div>
        </div>

        {/* Filter Chips */}
        <div className="relative">
          <div
            className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pr-6 sm:pr-0 sm:flex-wrap sm:overflow-visible no-scrollbar"
            role="tablist"
            aria-label="Filtrar verbos por categoría o sonido"
          >
            {filterOptions.map((opt) => {
              const active = filter === opt.id;
              const isPhonetic = opt.id.startsWith('/');
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(opt.id)}
                  className={`min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                    active
                      ? 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)]'
                      : 'bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  <span className={isPhonetic ? 'font-mono' : ''}>{opt.label}</span>
                  <span
                    className={`font-mono tabular-nums text-xs ${
                      active ? 'opacity-75' : 'text-[var(--text-subtle)]'
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none sm:hidden absolute right-0 top-0 bottom-0 w-7 bg-gradient-to-l from-[var(--bg-surface)] to-transparent"
          />
        </div>

        {activeEdRule && (
          <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <div>
              <span className="font-mono font-semibold text-[var(--accent-teal)] mr-2">
                {activeEdRule.label}
              </span>
              <span className="font-medium text-[var(--text-ink)]">{activeEdRule.trigger}:</span>{' '}
              <span>{activeEdRule.description}</span>
            </div>
            <span className="font-mono text-[var(--text-subtle)] shrink-0">{activeEdRule.examples}</span>
          </div>
        )}
      </div>

      {/* Results */}
      {filteredVerbs.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center space-y-2.5">
          <p className="font-serif text-lg font-semibold text-[var(--text-ink)]">
            Sin resultados para &ldquo;{query}&rdquo;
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
            className="mt-1 min-h-[40px] px-4 py-2 text-xs font-medium bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] rounded-xl hover:bg-[var(--btn-ink-hover)] transition-colors"
          >
            Mostrar todos los verbos
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Editorial Table */}
          <div className="hidden md:block bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto max-h-[580px] overflow-y-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <colgroup>
                  <col className="w-14" />
                  <col className="w-[17%]" />
                  <col className="w-[16%]" />
                  <col className="w-[17%]" />
                  <col className="w-28" />
                  <col />
                  <col className="w-[72px]" />
                </colgroup>
                <thead className="sticky top-0 z-10 bg-[var(--bg-paper)] border-b border-[var(--border-hairline)] text-xs font-medium text-[var(--text-muted)]">
                  <tr>
                    <th className="py-3 pl-4 pr-2 font-mono">#</th>
                    <th className="py-3 px-3">Infinitivo / Base</th>
                    <th className="py-3 px-3">Past Simple</th>
                    <th className="py-3 px-3">Past Participle</th>
                    <th className="py-3 px-3">Tipo / Sonido</th>
                    <th className="py-3 px-3">Español</th>
                    <th className="py-3 pl-2 pr-4 text-right">Audio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-sm">
                  {filteredVerbs.map((verb, idx) => {
                    const rowAudio = getVerbFormAudio(verb, 'all');
                    const isBasePlaying = activeAudioKey === `base-${verb.id}`;
                    const isPastPlaying = activeAudioKey === `past-${verb.id}`;
                    const isPartPlaying = activeAudioKey === `part-${verb.id}`;
                    return (
                      <tr key={verb.id} className="hover:bg-[var(--bg-paper)] transition-colors">
                        <td className="py-2.5 pl-4 pr-2 align-middle font-mono text-xs tabular-nums text-[var(--text-subtle)]">
                          {String(idx + 1).padStart(3, '0')}
                        </td>
                        <td className="py-2 px-3 align-middle">
                          <button
                            type="button"
                            onClick={() => speakForm(verb, 'base', 'base')}
                            className={`px-2 py-1 -ml-2 min-h-[34px] inline-flex items-center rounded-lg font-semibold transition-colors text-left focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                              isBasePlaying
                                ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                                : 'text-[var(--text-ink)] hover:text-[var(--accent-teal)]'
                            }`}
                            title="Escuchar infinitivo"
                          >
                            {verb.base}
                          </button>
                        </td>
                        <td className="py-2 px-3 align-middle">
                          <button
                            type="button"
                            onClick={() => speakForm(verb, 'past', 'past')}
                            className={`px-2 py-1 -ml-2 min-h-[34px] inline-flex items-center rounded-lg font-semibold transition-colors text-left focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                              isPastPlaying
                                ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] underline'
                                : 'text-[var(--accent-teal)] hover:underline'
                            }`}
                            title="Escuchar Past Simple"
                          >
                            {verb.past}
                          </button>
                        </td>
                        <td className="py-2 px-3 align-middle">
                          <button
                            type="button"
                            onClick={() => speakForm(verb, 'participle', 'part')}
                            className={`px-2 py-1 -ml-2 min-h-[34px] inline-flex items-center rounded-lg transition-colors text-left focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                              isPartPlaying
                                ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] font-medium'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                            }`}
                            title="Escuchar Past Participle"
                          >
                            {verb.participle}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 align-middle text-xs">
                          {verb.type === 'irregular' ? (
                            <span className="text-[var(--text-muted)]">Irregular</span>
                          ) : (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border font-mono font-medium ${getEdBadgeStyle(
                                verb.edSound!
                              )}`}
                            >
                              {verb.edSound}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 align-middle text-[var(--text-muted)]">
                          <span className="text-[var(--text-ink)]">{verb.spanish}</span>
                          {verb.note && (
                            <span className="block text-[11px] text-[var(--text-subtle)] mt-0.5 leading-snug">
                              {verb.note}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 align-middle text-right">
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
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Tactile Card List */}
          <div className="md:hidden space-y-2.5">
            {filteredVerbs.map((verb) => {
              const isRowPlaying = activeAudioKey === `m-row-${verb.id}`;
              const isBasePlaying = activeAudioKey === `m-base-${verb.id}`;
              const isPastPlaying = activeAudioKey === `m-past-${verb.id}`;
              const isPartPlaying = activeAudioKey === `m-part-${verb.id}`;
              return (
                <article
                  key={verb.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-3.5 space-y-2.5"
                >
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
                      onClick={() => speakForm(verb, 'all', 'm-row')}
                      aria-label={`Escuchar formas de ${verb.base}`}
                      className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors active:scale-[0.97] shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                        isRowPlaying
                          ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-ink)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)]'
                      }`}
                    >
                      <Volume2 className="w-4 h-4" strokeWidth={1.65} />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={() => speakForm(verb, 'base', 'm-base')}
                      className={`min-h-[56px] text-left p-2.5 rounded-xl border transition-colors flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                        isBasePlaying
                          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
                          : 'bg-[var(--bg-paper)] border-[var(--border-hairline)] active:bg-[var(--bg-inset)]'
                      }`}
                    >
                      <span className="block text-[13px] text-[var(--text-subtle)]">Base</span>
                      <span className="block text-[17px] leading-tight break-words font-semibold text-[var(--text-ink)] mt-0.5">
                        {verb.base}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakForm(verb, 'past', 'm-past')}
                      className={`min-h-[56px] text-left p-2.5 rounded-xl border transition-colors flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                        isPastPlaying
                          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
                          : 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal-border)]'
                      }`}
                    >
                      <span className="block text-[13px] text-[var(--accent-teal)]">Past Simple</span>
                      <span className="block text-[17px] leading-tight break-words font-semibold text-[var(--accent-teal)] mt-0.5">
                        {verb.past}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakForm(verb, 'participle', 'm-part')}
                      className={`min-h-[56px] text-left p-2.5 rounded-xl border transition-colors flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                        isPartPlaying
                          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
                          : 'bg-[var(--bg-paper)] border-[var(--border-hairline)] active:bg-[var(--bg-inset)]'
                      }`}
                    >
                      <span className="block text-[13px] text-[var(--text-subtle)]">Participio</span>
                      <span className="block text-[17px] leading-tight break-words font-semibold text-[var(--text-muted)] mt-0.5">
                        {verb.participle}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
